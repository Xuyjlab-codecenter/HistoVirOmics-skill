import warnings
warnings.filterwarnings('ignore')

import pandas as pd
import numpy as np
import anndata as ad
from scipy.spatial import KDTree
from scipy.interpolate import griddata
import plotly.graph_objects as go
import plotly.io as pio
import os
import glob
import shutil
from scipy.ndimage import gaussian_filter

# ===================== 清空文件夹函数 =====================
def clear_folder(folder_path):
    """清空文件夹内所有内容，避免覆盖混乱"""
    if os.path.exists(folder_path):
        for filename in os.listdir(folder_path):
            file_path = os.path.join(folder_path, filename)
            try:
                if os.path.isfile(file_path) or os.path.islink(file_path):
                    os.unlink(file_path)
                elif os.path.isdir(file_path):
                    shutil.rmtree(file_path)
            except Exception as e:
                print(f'删除失败 {file_path}: {e}')

# ===================== 辅助函数：圆形分割（固定半径50，一字不改） =====================
def circle_polygon(center_x, center_y, radius, num_points=36):
    angles = np.linspace(0, 2*np.pi, num_points, endpoint=False)
    x = center_x + radius * np.cos(angles)
    y = center_y + radius * np.sin(angles)
    return np.column_stack([x, y])

# ===================== 高斯空间平滑函数 =====================
def gaussian_spatial_smooth(spatial_coords, feature_values, sigma=40, max_distance=224):
    kdt = KDTree(spatial_coords)
    smoothed = np.zeros_like(feature_values, dtype=np.float32)
    for i in range(len(spatial_coords)):
        idx_in_range = kdt.query_ball_point(spatial_coords[i], r=max_distance)
        coords_neigh = spatial_coords[idx_in_range]
        vals_neigh = feature_values[idx_in_range]
        dist = np.linalg.norm(coords_neigh - spatial_coords[i], axis=1)
        weights = np.exp(- (dist ** 2) / (2 * sigma ** 2))
        weights = weights / weights.sum()
        smoothed[i] = np.sum(vals_neigh * weights)
    return smoothed

# ===================== 单个样本处理函数 =====================
def process_sample(sample_path):
    print("\n" + "="*60)
    print(f"Processing sample: {os.path.basename(sample_path)}")
    print("="*60)

    # ----- 路径定义 -----
    zarr_gene = os.path.join(sample_path, "gene_daixiepathway", "output_adata.zarr")
    cell_dir = os.path.join(sample_path, "cell")
    protein_csv = os.path.join(sample_path, "MIF", "MIF_expression_dynamic_radius.csv")
    output_dir = os.path.join(sample_path, "lixue")
    os.makedirs(output_dir, exist_ok=True)

    # 清空文件夹
    clear_folder(output_dir)
    print(f"✅ 已清空文件夹：{output_dir}")

    # 输出文件
    csv_out = os.path.join(output_dir, "mechanical_pressure_scores.csv")
    zarr_out = os.path.join(output_dir, "lixue.zarr")
    html_original = os.path.join(output_dir, "mechanical_pressure_3d_original.html")
    html_gaussian = os.path.join(output_dir, "mechanical_pressure_3d_gaussian.html")

    # ----- 文件检查 -----
    if not os.path.exists(zarr_gene):
        print(f"  ❌ 跳过：未找到 {zarr_gene}")
        return
    cell_measure_files = glob.glob(os.path.join(cell_dir, "*_measurements.txt"))
    if not cell_measure_files:
        print(f"  ❌ 跳过：未找到 *_measurements.txt 文件")
        return
    cell_measure = cell_measure_files[0]
    if not os.path.exists(protein_csv):
        print(f"  ❌ 跳过：未找到 {protein_csv}")
        return

    # ===================== 🔥 100% 还原你的原始数据处理代码 =====================
    adata_gene = ad.read_zarr(zarr_gene)
    gene_list_lower = [g.lower().strip() for g in adata_gene.var_names.tolist()]
    target_genes = {"piezo1": None, "yap1": None, "wwtr1": None}
    print("智能基因匹配（不区分大小写）：")
    for g in target_genes.keys():
        if g in gene_list_lower:
            idx = gene_list_lower.index(g)
            real_name = adata_gene.var_names[idx]
            target_genes[g] = real_name
            print(f"  ✅ 找到 {g} → {real_name}")
        else:
            print(f"  ❌ 未找到 {g}")

    spot_coords = adata_gene.obsm["spatial"]
    spot_names = adata_gene.obs_names.tolist()

    usecols = ["Centroid X (pixels)", "Centroid Y (pixels)", "Cell: Area", "Cell: Perimeter", "Cell: Eccentricity"]
    df_cell = pd.read_csv(cell_measure, sep="\t", usecols=usecols)
    df_cell.columns = ["cell_x", "cell_y", "cell_area", "cell_perim", "cell_ecc"]
    df_cell = df_cell.dropna()

    df_prot = pd.read_csv(protein_csv, index_col=0).T
    core_mech_proteins = ["Vimentin", "aSMA", "CollagenIV"]
    df_prot = df_prot[[p for p in core_mech_proteins if p in df_prot.columns]]

    cell_coords = df_cell[["cell_x", "cell_y"]].values
    kdtree_spots = KDTree(spot_coords)
    _, cell_to_spot_idx = kdtree_spots.query(cell_coords, k=1)
    df_cell["spot"] = [spot_names[i] for i in cell_to_spot_idx]

    df_spot = df_cell.groupby("spot").agg(
        cell_count=("cell_area", "count"),
        area_mean=("cell_area", "mean"),
        perim_mean=("cell_perim", "mean"),
        ecc_mean=("cell_ecc", "mean")
    )

    common_spots = adata_gene.obs_names.intersection(df_spot.index).intersection(df_prot.index)
    if len(common_spots) == 0:
        print("  ❌ 跳过：三个数据源无公共 spot")
        return

    adata_gene = adata_gene[common_spots].copy()
    df_spot = df_spot.loc[common_spots].copy()
    df_prot = df_prot.loc[common_spots].copy()
    spatial = adata_gene.obsm["spatial"]

    df_score = pd.DataFrame(index=common_spots)
    df_score["cell_density"] = df_spot["cell_count"] / df_spot["area_mean"]
    df_score["compactness"] = df_spot["area_mean"] / (df_spot["perim_mean"] ** 2)
    df_score["eccentricity"] = df_spot["ecc_mean"]

    for g_key, g_name in target_genes.items():
        col_name = g_key.capitalize()
        if g_name:
            df_score[col_name] = adata_gene[:, g_name].X.ravel()
        else:
            df_score[col_name] = 0

    for p in df_prot.columns:
        df_score[p] = df_prot[p]

    df_score = df_score.fillna(0)
    all_features = ["cell_density", "eccentricity", "compactness", "Piezo1", "Yap1", "Wwtr1"] + list(df_prot.columns)

    # ===================== 🔥 原始k近邻平均算法（一字不改） =====================
    kdtree = KDTree(spatial)
    distances, indices = kdtree.query(spatial, k=9)
    for col in all_features:
        df_score[f"spatial_{col}"] = 0.0

    for i, spot in enumerate(common_spots):
        idx = indices[i]
        for col in all_features:
            df_score.loc[spot, f"spatial_{col}"] = df_score.iloc[idx][col].mean()

    def normalize(s):
        s = np.nan_to_num(s)
        min_val = s.min()
        max_val = s.max()
        if max_val - min_val < 1e-8:
            return np.zeros_like(s)
        return (s - min_val) / (max_val - min_val)

    density = normalize(df_score["spatial_cell_density"])
    ecc = normalize(df_score["spatial_eccentricity"])
    compact = 1 - normalize(df_score["spatial_compactness"])
    piezo1 = normalize(df_score["spatial_Piezo1"])
    yap1 = normalize(df_score["spatial_Yap1"])
    wwtr1 = normalize(df_score["spatial_Wwtr1"])
    vimentin = normalize(df_score["spatial_Vimentin"]) if "Vimentin" in df_prot.columns else 0
    asma = normalize(df_score["spatial_aSMA"]) if "aSMA" in df_prot.columns else 0
    collagen4 = normalize(df_score["spatial_CollagenIV"]) if "CollagenIV" in df_prot.columns else 0

    original_score = (density + ecc + compact + piezo1 + yap1 + wwtr1 + vimentin + asma + collagen4) / 9
    original_score = original_score.reshape(-1, 1)

    # ===================== 高斯平滑分数 =====================
    for col in all_features:
        df_score[f"gauss_spatial_{col}"] = gaussian_spatial_smooth(spatial, df_score[col].values, sigma=40, max_distance=224)
    
    g_density = normalize(df_score["gauss_spatial_cell_density"])
    g_ecc = normalize(df_score["gauss_spatial_eccentricity"])
    g_compact = 1 - normalize(df_score["gauss_spatial_compactness"])
    g_piezo1 = normalize(df_score["gauss_spatial_Piezo1"])
    g_yap1 = normalize(df_score["gauss_spatial_Yap1"])
    g_wwtr1 = normalize(df_score["gauss_spatial_Wwtr1"])
    g_vimentin = normalize(df_score["gauss_spatial_Vimentin"]) if "Vimentin" in df_prot.columns else 0
    g_asma = normalize(df_score["gauss_spatial_aSMA"]) if "aSMA" in df_prot.columns else 0
    g_collagen4 = normalize(df_score["gauss_spatial_CollagenIV"]) if "CollagenIV" in df_prot.columns else 0

    gaussian_score = (g_density + g_ecc + g_compact + g_piezo1 + g_yap1 + g_wwtr1 + g_vimentin + g_asma + g_collagen4) / 9
    gaussian_score = gaussian_score.reshape(-1, 1)

    # ===================== 输出 =====================
    df_csv = pd.DataFrame({
        "spot": common_spots,
        "Average_pressure": original_score.ravel(),
        "Gauss_pressure": gaussian_score.ravel()
    })
    df_csv.to_csv(csv_out, index=False, encoding="utf-8-sig")

    # Zarr：双列命名
    X_combined = np.hstack([original_score, gaussian_score]).astype(np.float32)
    adata_out = ad.AnnData(
        X=X_combined,
        var=pd.DataFrame(index=["Average_pressure", "Gauss_pressure"])
    )
    adata_out.obs_names = common_spots
    adata_out.obsm["spatial"] = spatial

    radius = 50
    num_points = 36
    segmentations = np.zeros((len(common_spots), num_points, 2), dtype=np.float32)
    for i, (cx, cy) in enumerate(spatial):
        segmentations[i] = circle_polygon(cx, cy, radius, num_points)
    adata_out.obsm["segmentations"] = segmentations

    adata_out.write_zarr(zarr_out, chunks=(adata_out.n_obs, 2))

    # ===================== 🔥 100% 还原你原版的HTML绘图代码（一个参数都没改） =====================
    def draw_original_html(values, save_path):
        x_min, x_max = spatial[:, 0].min(), spatial[:, 0].max()
        y_min, y_max = spatial[:, 1].min(), spatial[:, 1].max()
        x_pad = (x_max - x_min) * 0.05
        y_pad = (y_max - y_min) * 0.05
        x_min -= x_pad
        x_max += x_pad
        y_min -= y_pad
        y_max += y_pad

        grid_size = 200
        grid_x = np.linspace(x_min, x_max, grid_size)
        grid_y = np.linspace(y_min, y_max, grid_size)
        X_grid, Y_grid = np.meshgrid(grid_x, grid_y)

        points = spatial
        values_ravel = values.ravel()
        Z_grid = griddata(points, values_ravel, (X_grid, Y_grid), method='linear', fill_value=np.nan)
        if np.any(np.isnan(Z_grid)):
            Z_grid = griddata(points, values_ravel, (X_grid, Y_grid), method='nearest')
        Z_grid = gaussian_filter(Z_grid, sigma=1.0)

        # 🔥 完全是你原版的绘图代码，没有任何修改！
        fig = go.Figure(data=[
            go.Surface(
                z=Z_grid, x=X_grid, y=Y_grid,
                colorscale='Cividis',
                opacity=0.85,
                showscale=False
            )
        ])

        fig.update_layout(
            title=None,
            scene=dict(
                xaxis=dict(showgrid=False, zeroline=False, visible=False, showticklabels=False),
                yaxis=dict(showgrid=False, zeroline=False, visible=False, showticklabels=False),
                zaxis=dict(showgrid=False, zeroline=False, visible=False, showticklabels=False),
                camera=dict(eye=dict(x=1.8, y=1.8, z=1.8)),
                aspectratio=dict(x=1, y=1, z=0.7),
                bgcolor='rgba(0,0,0,0)'
            ),
            width=1000, height=800,
            margin=dict(l=0, r=0, t=0, b=0),
            paper_bgcolor='rgba(0,0,0,0)',
            plot_bgcolor='rgba(0,0,0,0)'
        )

        pio.write_html(fig, save_path, auto_open=False, config={
            'displayModeBar': True, 'displaylogo': False, 'scrollZoom': True,
            'modeBarButtonsToAdd': ['drawline', 'drawopenpath', 'drawcircle', 'drawrect', 'eraseshape']
        })

    # 生成两份图
    draw_original_html(original_score, html_original)
    draw_original_html(gaussian_score, html_gaussian)

    print(f"✅ 原始3D图：{html_original}")
    print(f"✅ 高斯3D图：{html_gaussian}")
    print(f"\n✅ 样本 {os.path.basename(sample_path)} 处理完成！")

# ===================== 主程序 =====================
if __name__ == "__main__":
    root_dir = "/data3/CZ/chenzhe/chenzhe/HistoVirOmics2/batch2_190"
    if not os.path.exists(root_dir):
        print(f"错误：根目录不存在 {root_dir}")
        exit(1)

    all_items = os.listdir(root_dir)
    sample_folders = [os.path.join(root_dir, d) for d in all_items
                      if os.path.isdir(os.path.join(root_dir, d)) and not d.startswith('.')]

    print(f"找到 {len(sample_folders)} 个样本文件夹")
    for i, sample_path in enumerate(sample_folders, 1):
        print(f"\n>>> 处理进度：{i}/{len(sample_folders)}")
        try:
            process_sample(sample_path)
        except Exception as e:
            print(f"处理样本出错：{e}")
            continue

    print("\n" + "="*60)
    print("所有样本处理完成！")
    print("="*60)