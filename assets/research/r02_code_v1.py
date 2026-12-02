# XENCE Research Report No.02 — 付録A：15の境界概念の符号化データと、距離・頑健性の計算（Python3 + numpy）
# Appendix A: coded data for fifteen boundary concepts, distances and robustness tests.
# 実行: python3 r02_code_v1.py  /  Run: python3 r02_code_v1.py
import itertools, json
import numpy as np

dims = ["境界の根拠", "規模", "人と文化", "制度化", "水・防災", "生物多様性", "物質・経済循環", "資金の仕組み"]
C = {
 "日本の法定流域": [2,2,1,2,2,1,0,0],
 "EU 水枠組み指令": [2,1,1,2,2,1,0,1],
 "IWRM": [2,1,1,1,2,1,1,1],
 "Ridge to Reef": [2,2,1,1,2,2,1,1],
 "Sale（流域）": [2,2,2,0,1,1,2,0],
 "Berg & Dasmann": [1,2,2,0,1,1,2,0],
 "SEPLS／里山": [1,2,2,1,1,2,2,0],
 "森里川海": [1,2,2,1,1,2,2,1],
 "Landscape approach": [1,1,1,1,1,2,2,1],
 "WRI 1996": [1,1,1,1,1,2,1,0],
 "Weaving Labs": [1,1,2,0,1,2,2,1],
 "Financing Facilities": [1,1,2,0,0,1,2,2],
 "CBD Target 1": [0,0,1,1,1,2,1,0],
 "EFI Bioregions": [0,1,1,1,0,0,2,2],
 "One Earth": [1,0,0,0,0,2,0,1],
}
JP = "日本の法定流域"
TOP = ["EU 水枠組み指令", "IWRM", "Ridge to Reef"]
BIO = ["Sale（流域）", "Berg & Dasmann", "WRI 1996", "Weaving Labs", "Financing Facilities", "EFI Bioregions", "One Earth"]
names = list(C)
X = np.array([C[k] for k in names], float)

def dist(a, b, w=None):
    a, b = np.asarray(a, float), np.asarray(b, float)
    w = np.ones(len(a)) if w is None else np.asarray(w, float)
    return float((np.abs(a - b) * w).sum())

def holds(CC, w=None):
    base = CC[JP]
    return max(dist(CC[t], base, w) for t in TOP) < min(dist(CC[b], base, w) for b in BIO)

out = {}
base = C[JP]
out["距離"] = {k: dist(C[k], base) for k in sorted(C, key=lambda k: dist(C[k], base))}

# 1セル変更
cells = [(k, i, d) for k in C if k != JP for i in range(8) for d in (-1, 1) if 0 <= C[k][i] + d <= 2]
v1 = 0
for k, i, d in cells:
    CC = {kk: vv[:] for kk, vv in C.items()}; CC[k][i] += d
    v1 += not holds(CC)
out["1セル変更"] = {"通り": len(cells), "崩れ": v1}

# 2セル同時変更（同じセルの重複は除く）
n2 = v2 = 0
for (k1, i1, d1), (k2, i2, d2) in itertools.combinations(cells, 2):
    if (k1, i1) == (k2, i2):
        continue
    CC = {kk: vv[:] for kk, vv in C.items()}
    CC[k1][i1] += d1; CC[k2][i2] += d2
    n2 += 1; v2 += not holds(CC)
out["2セル同時変更"] = {"通り": n2, "崩れ": v2, "率": round(v2 / n2, 4)}

# 1軸除外
out["1軸除外"] = {dims[j]: holds(C, [0 if i == j else 1 for i in range(8)]) for j in range(8)}
# 軸の重み 0.5倍／2倍
out["重み変更"] = {f"{dims[j]}×{f}": holds(C, [f if i == j else 1 for i in range(8)]) for j in range(8) for f in (0.5, 2)}

# 古典的MDS（15概念のみ）
D = np.abs(X[:, None, :] - X[None, :, :]).sum(-1)
n = len(D); J = np.eye(n) - 1 / n
B = -0.5 * J @ (D ** 2) @ J
w, v = np.linalg.eigh(B); o = np.argsort(w)[::-1]; w, v = w[o], v[:, o]
pos, neg = w[w > 1e-9].sum(), -w[w < -1e-9].sum()
Y = v[:, :2] * np.sqrt(w[:2])
Dh = np.sqrt(((Y[:, None] - Y[None]) ** 2).sum(-1))
iu = np.triu_indices(n, 1)
stress1 = float(np.sqrt(((D[iu] - Dh[iu]) ** 2).sum() / (D[iu] ** 2).sum()))
out["MDS"] = {"上位2固有値/正の合計": [round(x, 3) for x in (w[:2] / pos)],
              "負の固有値の絶対値合計/正の合計": round(neg / pos, 3),
              "Kruskal stress-1（2次元）": round(stress1, 3)}

# 階層クラスタリング（平均連結）の並び順：図2のヒートマップ用
def avg_link_order(D):
    clusters = {i: [i] for i in range(len(D))}
    while len(clusters) > 1:
        keys = list(clusters)
        a, b = min(itertools.combinations(keys, 2),
                   key=lambda p: D[np.ix_(clusters[p[0]], clusters[p[1]])].mean())
        clusters[a] = clusters[a] + clusters.pop(b)
    return next(iter(clusters.values()))
order = avg_link_order(D)
out["ヒートマップの並び"] = [names[i] for i in order]
out["距離行列"] = D.astype(int).tolist()
out["概念"] = names

print(json.dumps({k: out[k] for k in ["距離", "1セル変更", "2セル同時変更", "1軸除外", "重み変更", "MDS", "ヒートマップの並び"]}, ensure_ascii=False, indent=1))

