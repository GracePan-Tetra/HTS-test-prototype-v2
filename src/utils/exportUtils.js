// ─── CSV Export ──────────────────────────────────────────────────────────────
export function exportCSV(molecules, filename = 'hts_export.csv', fields = null) {
  const defaultFields = [
    { key: 'sampleId', label: 'Sample_ID' },
    { key: 'smiles', label: 'SMILES' },
    { key: 'percentInhibition', label: 'Pct_Inhibition_10uM' },
    { key: 'mw', label: 'MW' },
    { key: 'cLogP', label: 'cLogP' },
    { key: 'hbd', label: 'HBD' },
    { key: 'hba', label: 'HBA' },
    { key: 'tpsa', label: 'TPSA' },
    { key: 'supplier', label: 'CRO_Supplier' },
    { key: 'painsFlag', label: 'PAINS_Flag' },
    { key: 'painsPattern', label: 'PAINS_Pattern' },
    { key: 'cluster', label: 'Cluster_ID' },
    { key: 'ic50', label: 'IC50_uM' },
  ];

  const cols = fields || defaultFields;
  const header = cols.map(f => f.label).join(',');
  const rows = molecules.map(mol =>
    cols.map(f => {
      const v = mol[f.key];
      if (v === null || v === undefined) return '';
      if (typeof v === 'string' && v.includes(',')) return `"${v}"`;
      return v;
    }).join(',')
  );

  const csv = [header, ...rows].join('\n');
  download(csv, filename, 'text/csv');
}

// ─── SVG → PNG Export ────────────────────────────────────────────────────────
export async function exportChartAsPNG(svgElement, filename = 'chart.png', scale = 3) {
  if (!svgElement) return;
  const svgData = new XMLSerializer().serializeToString(svgElement);
  const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth * scale;
      canvas.height = img.naturalHeight * scale;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(url);
      canvas.toBlob(blob => {
        if (blob) { download(blob, filename, 'image/png'); resolve(); }
        else reject(new Error('Canvas to blob failed'));
      }, 'image/png');
    };
    img.onerror = reject;
    img.src = url;
  });
}

function download(data, filename, type) {
  const blob = data instanceof Blob ? data : new Blob([data], { type });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(link.href);
}
