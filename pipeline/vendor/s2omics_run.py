#!/usr/bin/env python3
# -*- coding: utf-8 -*-

import sys
import os
import cv2
import glob
import pandas as pd
import numpy as np
import tifffile
import shutil

# ================== 基础配置 ==================
s2omics_parent_dir = os.environ.get("HISTOVIRIOMICS_S2OMICS_SRC", "/data3/CZ/raw_data/CZ/S2Omics-main")
sys.path.append(s2omics_parent_dir)

# 输入目录列表（每个目录下可能包含多个 .tif 文件）
input_dirs = [
    "/data3/YXG/one",
    "/data3/YXG/two"
]

# 总输出根目录（最终每个 TIFF 一个子文件夹，内含 csv_results）
output_root = "/data3/CZ/dierpi/S2omics"

# GPU 设备
DEVICE = os.environ.get("HISTOVIRIOMICS_S2OMICS_DEVICE", "cuda:0")

# 模型与参数
FOUNDATION_MODEL = "uni"
CKPT_PATH = os.environ.get("HISTOVIRIOMICS_UNI_CKPT", os.path.join(s2omics_parent_dir, "checkpoints/uni/"))
BATCH_SIZE = 32
DOWN_SAMP_STEP = 10
NUM_WORKERS = 4

N_CLUSTERS = 20                     # 步骤4初始聚类数
TARGET_CLUSTERS = [15, 12, 8, 5]    # 目标聚类数（clusters.csv 中的列顺序）
ROI_SIZE = [1.5, 1.5]               # 毫米
NUM_ROI = 2

# ================== 函数：从 TIFF 提取像素尺寸并转换为 JPG（写入指定目录） ==================
def prepare_tiff_and_get_mpp(tif_path, work_dir):
    """
    处理单个 TIFF 文件：
    1. 将图像保存为 work_dir/he-raw.jpg
    2. 从元数据提取物理像素尺寸 (μm/pixel)
    3. 将 MPP 写入 work_dir/pixel-size-raw.txt
    返回 mpp (float) 或 None
    """
    he_raw_path = os.path.join(work_dir, "he-raw.jpg")
    mpp = None

    try:
        with tifffile.TiffFile(tif_path) as tif:
            image_data = tif.pages[0].asarray()
            print(f"    图像尺寸: {image_data.shape}")

            if image_data.ndim == 2:
                img_bgr = cv2.cvtColor(image_data, cv2.COLOR_GRAY2BGR)
            elif image_data.shape[2] == 3:
                img_bgr = cv2.cvtColor(image_data, cv2.COLOR_RGB2BGR)
            elif image_data.shape[2] == 4:
                img_bgr = cv2.cvtColor(image_data[:, :, :3], cv2.COLOR_RGB2BGR)
            else:
                raise ValueError(f"不支持的图像通道数: {image_data.shape}")

            cv2.imwrite(he_raw_path, img_bgr, [int(cv2.IMWRITE_JPEG_QUALITY), 95])
            print(f"    已生成 he-raw.jpg")

            page = tif.pages[0]
            x_res = page.tags.get('XResolution')
            y_res = page.tags.get('YResolution')
            resolution_unit = page.tags.get('ResolutionUnit')

            if x_res and y_res and resolution_unit:
                x_res_val = x_res.value[0] / x_res.value[1]
                y_res_val = y_res.value[0] / y_res.value[1]

                if resolution_unit.value == 2:          # 英寸
                    mpp_x = 25400 / x_res_val
                    mpp_y = 25400 / y_res_val
                elif resolution_unit.value == 3:        # 厘米
                    mpp_x = 10000 / x_res_val
                    mpp_y = 10000 / y_res_val
                else:
                    mpp_x = mpp_y = None

                if mpp_x is not None:
                    mpp = (mpp_x + mpp_y) / 2.0
                    print(f"    提取像素尺寸: {mpp:.4f} μm/pixel")
                else:
                    print(f"    警告: 分辨率单位未知")
            else:
                print(f"    警告: 缺少分辨率标签")

    except Exception as e:
        print(f"    错误: 处理 TIFF 文件时出错: {e}")
        return None

    if mpp is not None:
        pixel_size_file = os.path.join(work_dir, "pixel-size-raw.txt")
        with open(pixel_size_file, 'w') as f:
            f.write(str(mpp))

    return mpp

# ================== 辅助函数：为每个目标聚类数准备独立的工作目录 ==================
def prepare_target_workspace(base_save_folder, target_k):
    """
    为指定目标聚类数 target_k 创建独立的子文件夹，
    并将 base_save_folder/pickle_files 下的所有 .pickle 文件软链接过去。
    """
    sub_folder = os.path.join(base_save_folder, f"k_{target_k}")
    os.makedirs(sub_folder, exist_ok=True)
    
    src_pickle_dir = os.path.join(base_save_folder, "pickle_files")
    dst_pickle_dir = os.path.join(sub_folder, "pickle_files")
    os.makedirs(dst_pickle_dir, exist_ok=True)
    
    # 链接所有 .pickle 文件（确保 shapes.pickle 等全部输入文件可用）
    if os.path.exists(src_pickle_dir):
        for filename in os.listdir(src_pickle_dir):
            if filename.endswith('.pickle'):
                src = os.path.join(src_pickle_dir, filename)
                dst = os.path.join(dst_pickle_dir, filename)
                if not os.path.exists(dst):
                    os.symlink(src, dst)
    
    return sub_folder

# ================== 处理单个 TIFF 文件 ==================
def process_single_tiff(tif_path, work_dir, output_root, device):
    """
    对一个 TIFF 文件执行完整的 S2Omics 流程。
    work_dir: 临时工作目录（将作为 prefix 传递给 S2Omics）
    最终结果保存在 output_root/{tif_basename}/csv_results/ 下。
    """
    sample_name = os.path.splitext(os.path.basename(tif_path))[0]
    print(f"\n{'='*60}")
    print(f"处理样本: {sample_name}")
    print(f"TIFF 路径: {tif_path}")
    print(f"临时工作目录: {work_dir}")
    print(f"{'='*60}")

    # 确保 work_dir 以路径分隔符结尾（S2Omics 内部拼接需要）
    prefix = os.path.join(work_dir, '')   # 注意以 '/' 结尾

    # 1. 提取 MPP 并生成 he-raw.jpg
    mpp = prepare_tiff_and_get_mpp(tif_path, work_dir)
    if mpp is None:
        print(f"错误：无法获取像素物理尺寸，跳过该样本。")
        return

    base_save_folder = os.path.join(work_dir, "S2Omics_output")
    os.makedirs(base_save_folder, exist_ok=True)

    # ---------- 步骤 1: H&E 图像预处理 ----------
    from s2omics.p1_histology_preprocess import histology_preprocess
    print("  [步骤1] H&E 图像预处理")
    histology_preprocess(prefix, show_image=False)
    print("  步骤1 完成。")

    # ---------- 步骤 2: 超像素质量控制 ----------
    from s2omics.p2_superpixel_quality_control import superpixel_quality_control
    print("  [步骤2] 超像素质量控制")
    superpixel_quality_control(prefix, base_save_folder, show_image=False)
    print("  步骤2 完成。")

    # ---------- 步骤 3: 组织学特征提取（只执行一次）----------
    from s2omics.p3_feature_extraction import histology_feature_extraction
    print("  [步骤3] 组织学特征提取")
    histology_feature_extraction(
        prefix=prefix,
        save_folder=base_save_folder,
        foundation_model=FOUNDATION_MODEL,
        ckpt_path=CKPT_PATH,
        device=device,
        batch_size=BATCH_SIZE,
        down_samp_step=DOWN_SAMP_STEP,
        num_workers=NUM_WORKERS
    )
    print("  步骤3 完成。")

    # ---------- 为每个目标聚类数循环执行步骤4、5、6 ----------
    from s2omics.single_section.p4_get_histology_segmentation import get_histology_segmentation
    from s2omics.single_section.p5_merge_over_clusters import merge_over_clusters
    from s2omics.single_section.p6_roi_selection_rectangle import roi_selection_for_single_section
    from s2omics.s1_utils import load_pickle

    adjusted_cluster_paths = {}
    roi_info = {}

    for target_k in TARGET_CLUSTERS:
        print(f"  [目标聚类数 k={target_k}] 执行步骤4-6")
        current_save_folder = prepare_target_workspace(base_save_folder, target_k)

        # 步骤4
        n_clusters_use = max(N_CLUSTERS, target_k + 5)
        get_histology_segmentation(
            prefix=prefix,
            save_folder=current_save_folder,
            foundation_model=FOUNDATION_MODEL,
            down_samp_step=DOWN_SAMP_STEP,
            clustering_method='kmeans',
            n_clusters=n_clusters_use
        )
        # 步骤5
        merge_over_clusters(
            prefix=prefix,
            save_folder=current_save_folder,
            target_n_clusters=target_k
        )
        # 记录调整聚类图像路径
        adj_pickle_path = os.path.join(current_save_folder, 'pickle_files', 'adjusted_cluster_image.pickle')
        adjusted_cluster_paths[target_k] = adj_pickle_path

        # 步骤6
        roi_selection_for_single_section(
            prefix=prefix,
            save_folder=current_save_folder,
            down_samp_step=DOWN_SAMP_STEP,
            roi_size=ROI_SIZE,
            rotation_seg=6,
            num_roi=NUM_ROI,
            fusion_weights=[0.33, 0.33, 0.33],
            emphasize_clusters=[],
            discard_clusters=[],
            prior_preference=1
        )

        # 读取 ROI 坐标（网格坐标）
        roi_size_str = f"{ROI_SIZE[0]}_{ROI_SIZE[1]}"
        roi_pickle_path = os.path.join(
            current_save_folder,
            f'roi_selection_detailed_output/rectangle_roi_size_{roi_size_str}/prior_preference_1/best_roi.pickle'
        )
        if os.path.exists(roi_pickle_path):
            roi_data = load_pickle(roi_pickle_path)
            final_rois = roi_data[0][-1]
            roi_info[target_k] = final_rois
        else:
            print(f"    警告：未找到 ROI 文件 {roi_pickle_path}")
            roi_info[target_k] = []

    # ---------- 步骤 7: 汇总生成最终 CSV ----------
    print("  [汇总] 生成 CSV 结果")
    csv_output_dir = os.path.join(output_root, sample_name, 'csv_results')
    os.makedirs(csv_output_dir, exist_ok=True)

    conversion_factor = DOWN_SAMP_STEP * (8.0 / mpp)
    print(f"    坐标转换因子: {conversion_factor:.4f}")

    # 使用第一个目标聚类数的网格
    first_k = TARGET_CLUSTERS[0]
    first_adj_path = adjusted_cluster_paths[first_k]
    if not os.path.exists(first_adj_path):
        print(f"    错误：未找到聚类图像 {first_adj_path}")
        return
    first_cluster_img = load_pickle(first_adj_path)
    rows, cols = np.where(first_cluster_img > -1)
    if len(rows) == 0:
        print("    警告：没有有效超像素点。")
        return

    x_original = (cols + 0.5) * conversion_factor
    y_original = (rows + 0.5) * conversion_factor

    df_clusters = pd.DataFrame({
        'spots_id': [f"spot_{int(x)}_{int(y)}" for x, y in zip(x_original, y_original)],
        'x': x_original.astype(int),
        'y': y_original.astype(int)
    })

    for target_k in TARGET_CLUSTERS:
        col_name = f"cluster_{target_k}"
        adj_path = adjusted_cluster_paths[target_k]
        if os.path.exists(adj_path):
            cluster_img = load_pickle(adj_path)
            if cluster_img.shape == first_cluster_img.shape:
                df_clusters[col_name] = cluster_img[rows, cols].astype(int)
            else:
                print(f"    警告：聚类图像尺寸不一致，跳过 {target_k}")
        else:
            print(f"    警告：缺少聚类图像 {adj_path}")

    cluster_csv_path = os.path.join(csv_output_dir, 'clusters.csv')
    df_clusters.to_csv(cluster_csv_path, index=False)
    print(f"    已生成: {cluster_csv_path} (共 {len(df_clusters)} 个点)")

    # 生成 ROI CSV
    for target_k, rois in roi_info.items():
        if not rois:
            continue
        for i, roi_points in enumerate(rois):
            roi_coords_data = []
            for j, point in enumerate(roi_points):
                y_grid, x_grid = point[0], point[1]
                x_pixel = x_grid * conversion_factor
                y_pixel = y_grid * conversion_factor
                roi_coords_data.append({
                    'vertex': j+1,
                    'x': int(round(x_pixel)),
                    'y': int(round(y_pixel)),
                    'grid_x': x_grid,
                    'grid_y': y_grid
                })
            df_roi = pd.DataFrame(roi_coords_data)
            roi_csv_path = os.path.join(csv_output_dir, f'roi{i+1}_k{target_k}_coords.csv')
            df_roi.to_csv(roi_csv_path, index=False)
            print(f"    已生成: {roi_csv_path}")

    print(f"  样本 {sample_name} 处理完成。结果保存在: {csv_output_dir}")

# ================== 主程序 ==================
if __name__ == "__main__":
    # 创建临时工作根目录（所有临时文件将放在这里）
    temp_root = os.path.join(output_root, "temp_processing")
    os.makedirs(temp_root, exist_ok=True)

    for input_dir in input_dirs:
        # 扫描该目录下所有 TIFF 文件
        tif_files = glob.glob(os.path.join(input_dir, "*.tif")) + \
                    glob.glob(os.path.join(input_dir, "*.tiff"))
        if not tif_files:
            print(f"警告：目录 {input_dir} 下未找到 TIFF 文件，跳过。")
            continue

        print(f"\n在目录 {input_dir} 中发现 {len(tif_files)} 个 TIFF 文件。")

        for tif_path in tif_files:
            sample_name = os.path.splitext(os.path.basename(tif_path))[0]
            
            # ---------- 跳过已完成的样本 ----------
            final_output_dir = os.path.join(output_root, sample_name, 'csv_results')
            cluster_csv_path = os.path.join(final_output_dir, 'clusters.csv')
            if os.path.exists(final_output_dir) and os.path.exists(cluster_csv_path):
                print(f"样本 {sample_name} 已有结果文件 {cluster_csv_path}，跳过处理。")
                continue
            # ------------------------------------
            
            # 为每个样本创建独立的临时工作目录
            work_dir = os.path.join(temp_root, sample_name)
            os.makedirs(work_dir, exist_ok=True)

            try:
                process_single_tiff(tif_path, work_dir, output_root, DEVICE)
            except Exception as e:
                print(f"处理 {tif_path} 时发生严重错误: {e}")
                import traceback
                traceback.print_exc()
            finally:
                # 清理临时工作目录
                if os.path.exists(work_dir):
                    shutil.rmtree(work_dir)
                    print(f"已清理临时目录: {work_dir}")

    # 删除空的临时根目录（如果已空）
    try:
        os.rmdir(temp_root)
    except OSError:
        pass

    print("\n所有样本处理结束！")