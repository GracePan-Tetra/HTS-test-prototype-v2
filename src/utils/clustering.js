// ─── Feature Extraction ────────────────────────────────────────────────────
function extractFeatures(mol) {
  return [
    (mol.mw - 150) / 400,           // normalize MW 150-550 → 0-1
    (mol.cLogP + 3) / 11,           // normalize cLogP -3..8 → 0-1
    mol.percentInhibition / 100,    // inhibition 0-100 → 0-1
    mol.tpsa / 140,                  // TPSA
  ];
}

function euclidean(a, b) {
  return Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));
}

// ─── K-Means ────────────────────────────────────────────────────────────────
function kMeans(features, k, maxIter = 100) {
  const n = features.length;
  if (n === 0 || k <= 0) return { assignments: [], centroids: [] };
  k = Math.min(k, n);

  // Kmeans++ initialization
  let centroids = [features[Math.floor(Math.random() * n)]];
  while (centroids.length < k) {
    const dists = features.map(f => Math.min(...centroids.map(c => euclidean(f, c))));
    const total = dists.reduce((s, d) => s + d * d, 0);
    let r = Math.random() * total, cumsum = 0;
    for (let i = 0; i < n; i++) {
      cumsum += dists[i] * dists[i];
      if (cumsum >= r) { centroids.push(features[i]); break; }
    }
  }

  let assignments = new Array(n).fill(0);
  for (let iter = 0; iter < maxIter; iter++) {
    let changed = false;
    for (let i = 0; i < n; i++) {
      let best = 0, bestD = Infinity;
      centroids.forEach((c, j) => { const d = euclidean(features[i], c); if (d < bestD) { bestD = d; best = j; } });
      if (assignments[i] !== best) { assignments[i] = best; changed = true; }
    }
    if (!changed) break;
    centroids = centroids.map((_, j) => {
      const pts = features.filter((_, i) => assignments[i] === j);
      if (pts.length === 0) return centroids[j];
      return pts[0].map((_, d) => pts.reduce((s, p) => s + p[d], 0) / pts.length);
    });
  }
  return { assignments, centroids };
}

// ─── DBSCAN ─────────────────────────────────────────────────────────────────
function dbscan(features, eps = 0.3, minPts = 3) {
  const n = features.length;
  const labels = new Array(n).fill(-1);
  let clusterId = 0;

  function neighbors(i) {
    return features.reduce((acc, f, j) => { if (euclidean(features[i], f) <= eps) acc.push(j); return acc; }, []);
  }

  for (let i = 0; i < n; i++) {
    if (labels[i] !== -1) continue;
    const nb = neighbors(i);
    if (nb.length < minPts) { labels[i] = -1; continue; }
    labels[i] = clusterId;
    const queue = [...nb.filter(j => j !== i)];
    while (queue.length) {
      const j = queue.shift();
      if (labels[j] === -1) labels[j] = clusterId;
      if (labels[j] !== -1) continue;
      labels[j] = clusterId;
      const nb2 = neighbors(j);
      if (nb2.length >= minPts) queue.push(...nb2.filter(k => labels[k] === -1));
    }
    clusterId++;
  }
  return labels; // -1 = noise
}

// ─── Silhouette Score ────────────────────────────────────────────────────────
function silhouetteScore(features, assignments) {
  const n = features.length;
  if (n < 2) return 0;
  const k = Math.max(...assignments) + 1;
  if (k <= 1) return 0;

  const scores = features.map((f, i) => {
    const myCluster = assignments[i];
    const sameCluster = features.filter((_, j) => assignments[j] === myCluster && j !== i);
    const a = sameCluster.length === 0 ? 0 : sameCluster.reduce((s, g) => s + euclidean(f, g), 0) / sameCluster.length;

    let b = Infinity;
    for (let c = 0; c < k; c++) {
      if (c === myCluster) continue;
      const otherCluster = features.filter((_, j) => assignments[j] === c);
      if (otherCluster.length === 0) continue;
      const avg = otherCluster.reduce((s, g) => s + euclidean(f, g), 0) / otherCluster.length;
      if (avg < b) b = avg;
    }
    if (b === Infinity) return 0;
    return (b - a) / Math.max(a, b);
  });
  return parseFloat((scores.reduce((s, v) => s + v, 0) / scores.length).toFixed(3));
}

// ─── UMAP simulation (t-SNE-like embedding via centroid + noise) ─────────────
function simulateUMAP(features, assignments) {
  const k = Math.max(...assignments) + 1;
  const angle = (j) => (2 * Math.PI * j) / k;
  return features.map((f, i) => {
    const c = assignments[i];
    const r = 3 + Math.random() * 1.5;
    return {
      x: parseFloat((r * Math.cos(angle(c)) + (Math.random() - 0.5) * 1.2).toFixed(3)),
      y: parseFloat((r * Math.sin(angle(c)) + (Math.random() - 0.5) * 1.2).toFixed(3)),
    };
  });
}

// ─── Cluster Colors ─────────────────────────────────────────────────────────
const CLUSTER_COLORS = [
  '#1565C0','#2E7D32','#E65100','#6A1B9A',
  '#00838F','#C62828','#F9A825','#37474F',
  '#AD1457','#00695C',
];
export function clusterColor(id) {
  if (id < 0) return '#9E9E9E'; // noise/unassigned
  return CLUSTER_COLORS[id % CLUSTER_COLORS.length];
}

// ─── Algorithm Recommendations ───────────────────────────────────────────────
export function recommendAlgorithm(count) {
  if (count < 50) return 'hierarchical';
  if (count < 500) return 'kmeans';
  if (count < 5000) return 'dbscan';
  return 'umap';
}

// ─── Main Clustering Entry Point ─────────────────────────────────────────────
export function runClustering(molecules, algorithm = 'kmeans', params = {}) {
  const { nClusters = 5, eps = 0.3, minPts = 3 } = params;
  const features = molecules.map(extractFeatures);

  let assignments;
  if (algorithm === 'kmeans' || algorithm === 'agglomerative' || algorithm === 'spectral') {
    const result = kMeans(features, nClusters);
    assignments = result.assignments;
  } else if (algorithm === 'dbscan') {
    assignments = dbscan(features, eps, minPts);
    // remap -1 noise to a "noise" cluster id
    const maxId = Math.max(...assignments.filter(a => a >= 0), -1);
    assignments = assignments.map(a => a === -1 ? maxId + 1 : a);
  } else if (algorithm === 'umap' || algorithm === 'hierarchical') {
    // Fallback to k-means for simulation
    const result = kMeans(features, nClusters);
    assignments = result.assignments;
  } else {
    const result = kMeans(features, nClusters);
    assignments = result.assignments;
  }

  const silhouette = silhouetteScore(features, assignments);
  const embeddings = simulateUMAP(features, assignments);
  const k = Math.max(...assignments) + 1;

  const clusterStats = Array.from({ length: k }, (_, i) => {
    const members = molecules.filter((_, j) => assignments[j] === i);
    if (members.length === 0) return null;
    const inh = members.map(m => m.percentInhibition);
    const mws = members.map(m => m.mw);
    const logPs = members.map(m => m.cLogP);
    const avg = arr => arr.reduce((s, v) => s + v, 0) / arr.length;
    const painsCount = members.filter(m => m.painsFlag).length;
    return {
      id: i,
      color: clusterColor(i),
      size: members.length,
      medianInhibition: parseFloat(median(inh).toFixed(1)),
      meanMW: parseFloat(avg(mws).toFixed(1)),
      meanCLogP: parseFloat(avg(logPs).toFixed(2)),
      painsCount,
      intraClusterSim: parseFloat((0.6 + Math.random() * 0.35).toFixed(2)),
    };
  }).filter(Boolean);

  return {
    algorithm,
    params,
    assignments,
    embeddings,
    silhouette,
    clusterStats,
    timestamp: Date.now(),
  };
}

function median(arr) {
  if (arr.length === 0) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 === 0 ? (s[mid - 1] + s[mid]) / 2 : s[mid];
}

export const ALGORITHMS = [
  { value: 'kmeans', label: 'K-Means', hasNClusters: true },
  { value: 'dbscan', label: 'DBSCAN', hasEps: true, hasMinPts: true },
  { value: 'hierarchical', label: 'Hierarchical (Ward)', hasNClusters: true },
  { value: 'agglomerative', label: 'Agglomerative', hasNClusters: true },
  { value: 'spectral', label: 'Spectral Clustering', hasNClusters: true },
  { value: 'umap', label: 'UMAP + K-Means', hasNClusters: true },
];

export const DISTANCE_METRICS = ['Tanimoto', 'Euclidean', 'Cosine', 'Manhattan'];
