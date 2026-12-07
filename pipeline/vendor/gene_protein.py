import warnings
warnings.filterwarnings('ignore')

import os
import shutil
import pandas as pd
import numpy as np
import scanpy as sc
import anndata as ad
from scipy.spatial import KDTree
from scipy.stats import spearmanr
import zarr

# ===================== 全局配置 =====================
BASE_DIR = "/data3/CZ/chenzhe/chenzhe/HistoVirOmics2/batch2_190"
MAP_FILE = "/data3/CZ/chenzhe/gene_protein.xls"
R_THRESHOLD = 0.1          # 相关系数阈值
K_NEIGHBORS = 9            # 空间近邻数（包含自身）
HALF_SIDE = 50             # 正方形分割半边长

# ===================== 辅助函数 =====================
def clean_protein(name):
    """清洗蛋白名称：替换斜杠和空格"""
    name = str(name).strip()
    name = name.replace("/", "_")   # 修复 Keratin8/18 -> Keratin8_18
    name = name.replace(" ", "_")
    return name

def load_feature_pairs(map_file):
    """从 Excel 读取蛋白-基因配对列表（无 p 值版本，仅生成配对）"""
    df_map = pd.read_excel(map_file, usecols=["SP", "ST"])
    df_map = df_map.dropna(subset=["SP", "ST"])
    pairs = []
    for _, row in df_map.iterrows():
        protein = clean_protein(row["SP"])
        gene_str = str(row["ST"]).strip()
        # 支持顿号、逗号、空格分隔
        gene_str = gene_str.replace("、", ",").replace(" ", ",")
        genes = [g.strip() for g in gene_str.split(",") if g.strip()]
        for gene in genes:
            pairs.append((protein, gene))
    print(f"  总配对数量: {len(pairs)}")
    return pairs

def to_square(center_x, center_y, half_side=HALF_SIDE):
    """生成正方形分割顶点（顺时针）"""
    left = center_x - half_side
    right = center_x + half_side
    bottom = center_y - half_side
    top = center_y + half_side
    vertices = np.array([[left, top], [right, top], [right, bottom], [left, bottom]], dtype=np.float32)
    return vertices

def process_sample(sample_path, sample_name, feature_pairs):
    """处理单个样本，返回是否成功"""
    gene_zarr = os.path.join(sample_path, "gene_daixiepathway", "output_adata.zarr")
    protein_csv = os.path.join(sample_path, "MIF", "MIF_expression_dynamic_radius.csv")
    out_dir = os.path.join(sample_path, "geneXprotein")
    out_zarr = os.path.join(out_dir, "gene_protein_correlations.zarr")

    # 检查输入文件
    if not os.path.exists(gene_zarr):
        print(f"  ⚠️ 跳过 {sample_name}: 缺少 {gene_zarr}")
        return False
    if not os.path.exists(protein_csv):
        print(f"  ⚠️ 跳过 {sample_name}: 缺少 {protein_csv}")
        return False

    # ========== 1. 读取蛋白数据 ==========
    print("  读取蛋白表达谱...")
    df_protein_raw = pd.read_csv(protein_csv, index_col=0).T
    # 清洗蛋白列名
    df_protein_raw.columns = [clean_protein(col) for col in df_protein_raw.columns]

    # ========== 2. 读取基因数据 ==========
    print("  读取基因数据...")
    adata_gene = ad.read_zarr(gene_zarr)
    X_gene = adata_gene.X.toarray() if hasattr(adata_gene.X, "toarray") else adata_gene.X
    df_gene = pd.DataFrame(X_gene, index=adata_gene.obs_names, columns=adata_gene.var_names)
    spatial = pd.DataFrame(adata_gene.obsm["spatial"], index=adata_gene.obs_names, columns=["x", "y"])

    # ========== 3. 对齐公共 spot ==========
    common_spots = df_protein_raw.index.intersection(df_gene.index)
    if len(common_spots) == 0:
        print(f"  ❌ 无公共位点，跳过 {sample_name}")
        return False
    print(f"  公共位点数: {len(common_spots)}")
    df_protein = df_protein_raw.loc[common_spots]
    df_gene = df_gene.loc[common_spots]
    spatial = spatial.loc[common_spots]

    # ========== 4. 构建空间近邻索引 ==========
    print("  构建空间近邻索引...")
    kdtree = KDTree(spatial.values)
    distances, indices = kdtree.query(spatial.values, k=K_NEIGHBORS)

    # ========== 5. 计算相关系数（无 p 值） ==========
    n_spots = len(common_spots)
    n_features = len(feature_pairs)
    corr_matrix = np.full((n_spots, n_features), np.nan, dtype=np.float32)

    print("  计算每个 spot 的局部相关性...")
    for i, spot in enumerate(common_spots):
        neighbor_spots = common_spots[indices[i]]
        for j, (protein, gene) in enumerate(feature_pairs):
            if protein not in df_protein.columns or gene not in df_gene.columns:
                continue
            protein_exp = df_protein.loc[neighbor_spots, protein].values
            gene_exp = df_gene.loc[neighbor_spots, gene].values
            if len(protein_exp) >= 3:
                corr, _ = spearmanr(gene_exp, protein_exp)  # 忽略 p 值
                corr_matrix[i, j] = corr
    corr_matrix = np.nan_to_num(corr_matrix, nan=0.0)

    # ========== 6. 构建 AnnData 对象 ==========
    adata_corr = ad.AnnData(X=corr_matrix)
    adata_corr.obs_names = common_spots
    adata_corr.var_names = [f"{p}*{g}" for p, g in feature_pairs]
    adata_corr.obsm["spatial"] = spatial.values.astype(np.float32)

    # ========== 7. 生成分类标签（不使用 p 值） ==========
    print("  生成分类标签...")
    class_df = pd.DataFrame(index=common_spots, columns=adata_corr.var_names, dtype='object')

    for i, spot in enumerate(common_spots):
        neighbor_spots = common_spots[indices[i]]
        for j, (protein, gene) in enumerate(feature_pairs):
            if protein not in df_protein.columns or gene not in df_gene.columns:
                class_df.iloc[i, j] = 'Null correlation'
                continue
            corr = corr_matrix[i, j]
            if abs(corr) > R_THRESHOLD:
                if corr > 0:
                    class_df.iloc[i, j] = 'Positive correlation'
                else:
                    gene_cur = df_gene.loc[spot, gene]
                    protein_cur = df_protein.loc[spot, protein]
                    gene_median = np.median(df_gene.loc[neighbor_spots, gene])
                    protein_median = np.median(df_protein.loc[neighbor_spots, protein])
                    if gene_cur > gene_median and protein_cur < protein_median:
                        class_df.iloc[i, j] = 'mRNA+ protein-'
                    elif gene_cur < gene_median and protein_cur > protein_median:
                        class_df.iloc[i, j] = 'mRNA- protein+'
                    else:
                        class_df.iloc[i, j] = 'Negative correlation (other)'
            else:
                class_df.iloc[i, j] = 'Null correlation'

    # 将分类列添加到 obs（列名中的 * 替换为 _star_）
    for col in class_df.columns:
        safe_col_name = col.replace('*', '_star_')
        adata_corr.obs[safe_col_name] = class_df[col].values

    # 多数投票综合标签
    def majority_vote(row):
        counts = row.value_counts()
        return counts.idxmax() if not counts.empty else 'Null correlation'
    adata_corr.obs['majority_class'] = class_df.apply(majority_vote, axis=1).values

    print("  多数投票分类统计：")
    print(pd.Series(adata_corr.obs['majority_class']).value_counts())

    # ========== 8. 标准降维聚类流程 ==========
    print("  进行降维聚类分析...")
    degenerate = not np.any(np.nanstd(np.asarray(adata_corr.X, dtype=np.float32), axis=0) > 0)
    if degenerate:
        # 极小切片/全部为 Null correlation 时无变异可分解，保留占位嵌入
        print("  ⚠️ 相关性矩阵无变异，跳过 PCA/UMAP/Leiden，写入占位嵌入")
        adata_corr.var['highly_variable'] = True
        adata_corr.obsm['X_hvg'] = adata_corr.X.copy()
        adata_corr.obsm['X_pca'] = np.zeros((adata_corr.n_obs, 2), dtype=np.float32)
        adata_corr.obsm['X_umap'] = np.zeros((adata_corr.n_obs, 2), dtype=np.float32)
        adata_corr.obs['clusters'] = np.zeros(adata_corr.n_obs, dtype=int)
    else:
        if adata_corr.n_vars > 1:
            n_top = min(300, adata_corr.n_vars)
            try:
                sc.pp.highly_variable_genes(adata_corr, n_top_genes=n_top, flavor='cell_ranger')
            except ValueError as exc:
                # Degenerate correlation matrices (e.g. a real-protein slice with
                # mostly constant rows) make pandas cut() produce duplicate bin
                # edges inside scanpy's cell_ranger binning. Fall back to a
                # variance ranking, which has no binning step.
                print("  ⚠️ cell_ranger HVG binning failed (%s); using variance ranking" % exc)
                Xd = np.asarray(adata_corr.X, dtype=np.float64)
                var = np.nanvar(Xd, axis=0)
                order = np.argsort(var)[::-1][:n_top]
                hvg = np.zeros(adata_corr.n_vars, dtype=bool)
                hvg[order] = True
                adata_corr.var['highly_variable'] = hvg
        else:
            adata_corr.var['highly_variable'] = True

        n_comps = min(50, adata_corr.n_vars - 1, adata_corr.n_obs - 1) if adata_corr.n_vars > 1 else 1
        try:
            sc.pp.pca(adata_corr, n_comps=n_comps, svd_solver='arpack')
        except Exception as exc:
            # Rank-deficient correlation matrices (many constant protein columns
            # in a targeted real panel) can defeat arpack.
            print("  ⚠️ arpack PCA failed (%s); retrying randomized" % exc)
            try:
                sc.pp.pca(adata_corr, n_comps=n_comps, svd_solver='randomized', random_state=0)
            except Exception as exc2:
                print("  ⚠️ PCA failed (%s); writing zero embedding" % exc2)
                adata_corr.obsm['X_pca'] = np.zeros((adata_corr.n_obs, max(2, n_comps)), dtype=np.float32)
        n_neighbors = min(15, adata_corr.n_obs - 1) if adata_corr.n_obs > 1 else 1
        sc.pp.neighbors(adata_corr, n_neighbors=n_neighbors)
        sc.tl.umap(adata_corr)
        sc.tl.leiden(adata_corr, key_added='clusters')
        adata_corr.obsm['X_hvg'] = adata_corr[:, adata_corr.var['highly_variable']].X.copy()

    # ========== 9. 生成正方形分割 ==========
    print("  生成正方形分割...")
    n_cells = adata_corr.n_obs
    segmentations = np.zeros((n_cells, 4, 2), dtype=np.float32)
    for i in range(n_cells):
        cx, cy = adata_corr.obsm['spatial'][i, 0], adata_corr.obsm['spatial'][i, 1]
        segmentations[i, :, :] = to_square(cx, cy)
    adata_corr.obsm['segmentations'] = segmentations

    # ========== 10. 保存为 Zarr（参考代码保存逻辑） ==========
    print("  保存结果到 Zarr...")
    os.makedirs(out_dir, exist_ok=True)
    if os.path.exists(out_zarr):
        shutil.rmtree(out_zarr)

    # 先使用 anndata 写入整个对象
    adata_corr.write_zarr(out_zarr, chunks=[adata_corr.shape[0], 10])

    print("  正在将 obs 中的分类列转换为直接字符串数组（固定长度）...")
    root = zarr.open_group(out_zarr, mode='a')
    obs_group = root['obs']

    # 从内存中的 obs 获取所有字符串列的最大长度（排除 clusters）
    all_strings = []
    for col in adata_corr.obs.columns:
        if col == 'clusters':
            continue
        uniq = adata_corr.obs[col].unique()
        all_strings.extend(uniq)
    max_str_len = max(len(str(s)) for s in all_strings) + 1
    print(f"    最长标签长度: {max_str_len}, dtype='<U{max_str_len}'")

    # 处理每个分类列（覆盖写入）
    for col_name in adata_corr.obs.columns:
        if col_name == 'clusters':
            continue
        str_series = adata_corr.obs[col_name]
        string_array = np.array(str_series, dtype=f'<U{max_str_len}')
        if col_name in obs_group:
            del obs_group[col_name]
        obs_group.create_dataset(col_name, data=string_array, chunks=True)
        print(f"    已写入列: {col_name}")

    # 确保 clusters 列是整数数组
    if 'clusters' in obs_group:
        del obs_group['clusters']
    clusters_array = adata_corr.obs['clusters'].values.astype(np.int32)
    obs_group.create_dataset('clusters', data=clusters_array, chunks=True)

    print(f"  ✅ 已保存至 {out_zarr}")
    return True

# ===================== 主程序 =====================
def main():
    print("="*60)
    print("批量运行蛋白-基因空间相关性分析（无 p 值，保留降维聚类和正方形分割）")
    print(f"根目录: {BASE_DIR}")
    print(f"配对文件: {MAP_FILE}")
    print(f"相关系数阈值: {R_THRESHOLD}")
    print("="*60)

    # 加载全局配对关系
    feature_pairs = load_feature_pairs(MAP_FILE)

    if not os.path.isdir(BASE_DIR):
        print(f"错误: 根目录不存在 {BASE_DIR}")
        return

    sample_dirs = [d for d in os.listdir(BASE_DIR) if os.path.isdir(os.path.join(BASE_DIR, d))]
    if not sample_dirs:
        print("未找到任何样本文件夹")
        return

    success_list = []
    for sample in sample_dirs:
        sample_path = os.path.join(BASE_DIR, sample)
        print(f"\n>>> 处理样本: {sample}")
        try:
            ok = process_sample(sample_path, sample, feature_pairs)
            if ok:
                success_list.append(sample)
        except Exception as e:
            print(f"  ❌ 处理失败: {e}")
            import traceback
            traceback.print_exc()

    print("\n" + "="*60)
    print(f"批量运行完成。成功处理 {len(success_list)} / {len(sample_dirs)} 个样本")
    if success_list:
        print("成功样本:", ", ".join(success_list))

if __name__ == "__main__":
    main()