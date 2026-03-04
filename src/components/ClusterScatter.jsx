import React, { useRef } from 'react';
import {
  ScatterChart, Scatter, XAxis, YAxis, ZAxis, Tooltip, ResponsiveContainer, Cell, Legend,
} from 'recharts';
import { Box, Typography, Button, Chip } from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import { clusterColor } from '../utils/clustering';
import { exportChartAsPNG } from '../utils/exportUtils';

const CustomDot = (props) => {
  const { cx, cy, fill } = props;
  return <circle cx={cx} cy={cy} r={4} fill={fill} fillOpacity={0.8} stroke="#fff" strokeWidth={0.5} />;
};

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0]?.payload;
  if (!d) return null;
  return (
    <Box sx={{ bgcolor: '#fff', border: '1px solid #ddd', p: 1, borderRadius: 1, fontSize: '0.72rem' }}>
      <b>{d.sampleId}</b><br />
      Cluster: <b>C{d.cluster}</b><br />
      % Inhib: <b>{d.percentInhibition?.toFixed(1)}%</b><br />
      MW: {d.mw?.toFixed(1)} | cLogP: {d.cLogP?.toFixed(2)}<br />
      {d.painsFlag && <Chip label="PAINS" size="small" color="error" sx={{ height: 14, fontSize: '0.6rem', mt: 0.3 }} />}
    </Box>
  );
};

export default function ClusterScatter({ molecules, clusterResult, selectedCluster, onSelectCluster }) {
  const svgRef = useRef(null);
  if (!clusterResult) return null;

  const data = molecules.map((m, i) => ({
    ...m,
    x: clusterResult.embeddings[i]?.x ?? 0,
    y: clusterResult.embeddings[i]?.y ?? 0,
    cluster: clusterResult.assignments[i] ?? 0,
  }));

  const clusters = [...new Set(data.map(d => d.cluster))].sort((a, b) => a - b);

  const handleExport = async () => {
    const svgEl = svgRef.current?.querySelector('svg');
    if (svgEl) await exportChartAsPNG(svgEl, 'cluster_scatter.png');
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
        <Typography variant="caption" fontWeight={700} color="text.secondary">
          {clusterResult.algorithm.toUpperCase()} Embedding · {data.length} molecules
        </Typography>
        <Button size="small" startIcon={<DownloadIcon />} onClick={handleExport} sx={{ fontSize: '0.7rem', py: 0 }}>
          PNG
        </Button>
      </Box>

      <Box ref={svgRef}>
        <Box sx={{ display: 'flex', gap: 0.5, flexWrap: 'wrap', mb: 0.5 }}>
          {clusters.map(c => (
            <Chip
              key={c}
              label={`C${c}`}
              size="small"
              onClick={() => onSelectCluster(selectedCluster === c ? null : c)}
              sx={{
                height: 20, fontSize: '0.68rem', fontWeight: 700,
                bgcolor: selectedCluster === c ? clusterColor(c) : `${clusterColor(c)}33`,
                color: selectedCluster === c ? '#fff' : clusterColor(c),
                border: `1px solid ${clusterColor(c)}`,
                cursor: 'pointer',
              }}
            />
          ))}
        </Box>

        <ResponsiveContainer width="100%" height={220}>
          <ScatterChart margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
            <XAxis dataKey="x" type="number" tick={{ fontSize: 9 }} domain={['auto', 'auto']} label={{ value: 'Dim 1', position: 'insideBottom', fontSize: 9, offset: -2 }} />
            <YAxis dataKey="y" type="number" tick={{ fontSize: 9 }} domain={['auto', 'auto']} label={{ value: 'Dim 2', angle: -90, position: 'insideLeft', fontSize: 9 }} />
            <ZAxis range={[25, 25]} />
            <Tooltip content={<CustomTooltip />} />
            <Scatter data={data} shape={<CustomDot />}>
              {data.map((d, i) => (
                <Cell
                  key={i}
                  fill={clusterColor(d.cluster)}
                  opacity={selectedCluster === null || selectedCluster === d.cluster ? 0.85 : 0.15}
                />
              ))}
            </Scatter>
          </ScatterChart>
        </ResponsiveContainer>
      </Box>
    </Box>
  );
}
