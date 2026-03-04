import React from 'react';
import {
  Box, Typography, Grid, Paper, Divider,
} from '@mui/material';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  ReferenceLine, Cell, Legend,
} from 'recharts';
import { clusterColor } from '../utils/clustering';

function stat(arr) {
  if (!arr.length) return { min: 0, q1: 0, median: 0, q3: 0, max: 0, mean: 0 };
  const s = [...arr].sort((a, b) => a - b);
  const n = s.length;
  const q = (p) => {
    const idx = p * (n - 1);
    const lo = Math.floor(idx), hi = Math.ceil(idx);
    return s[lo] + (s[hi] - s[lo]) * (idx - lo);
  };
  return {
    min: +s[0].toFixed(2), q1: +q(0.25).toFixed(2),
    median: +q(0.5).toFixed(2), q3: +q(0.75).toFixed(2),
    max: +s[n - 1].toFixed(2), mean: +(arr.reduce((a, b) => a + b, 0) / n).toFixed(2),
  };
}

function StatCard({ label, value, unit = '' }) {
  return (
    <Paper variant="outlined" sx={{ p: 1, textAlign: 'center', borderRadius: 2 }}>
      <Typography variant="caption" color="text.secondary" display="block">{label}</Typography>
      <Typography variant="h6" fontWeight={700} color="primary" fontSize="1.1rem">{value}{unit}</Typography>
    </Paper>
  );
}

// Simple box-plot proxy using a bar chart styled to look like boxes
function BoxPlotProxy({ data }) {
  const chartData = data.map(d => ({
    name: d.name,
    color: d.color,
    // recharts bar: stacked from min to q3, then overlay median
    base: d.q1,
    iqr: d.q3 - d.q1,
    median: d.median,
    mean: d.mean,
  }));

  return (
    <ResponsiveContainer width="100%" height={160}>
      <BarChart data={chartData} barCategoryGap="30%" margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
        <XAxis dataKey="name" tick={{ fontSize: 10 }} />
        <YAxis tick={{ fontSize: 9 }} domain={[0, 100]} tickFormatter={v => `${v}%`} />
        <Tooltip
          formatter={(val, name) => [`${val.toFixed(1)}%`, name]}
          contentStyle={{ fontSize: '0.72rem' }}
        />
        {/* transparent base */}
        <Bar dataKey="base" stackId="box" fill="transparent" />
        {/* IQR box */}
        <Bar dataKey="iqr" stackId="box" radius={[2, 2, 0, 0]}>
          {chartData.map((d, i) => <Cell key={i} fill={d.color} fillOpacity={0.6} />)}
        </Bar>
        {/* Median line via reference */}
        {chartData.map((d, i) => (
          <ReferenceLine key={i} y={d.median} stroke={d.color} strokeWidth={2} strokeDasharray="none" />
        ))}
      </BarChart>
    </ResponsiveContainer>
  );
}

function DistributionBars({ allMols, clusterMols, selectedClusterId }) {
  const bins = 10;
  const step = 100 / bins;
  const allBins = Array.from({ length: bins }, (_, i) => ({ x: i * step, all: 0, cluster: 0 }));
  allMols.forEach(m => {
    const idx = Math.min(bins - 1, Math.floor(m.percentInhibition / step));
    if (idx >= 0) allBins[idx].all++;
  });
  clusterMols.forEach(m => {
    const idx = Math.min(bins - 1, Math.floor(m.percentInhibition / step));
    if (idx >= 0) allBins[idx].cluster++;
  });

  return (
    <ResponsiveContainer width="100%" height={140}>
      <BarChart data={allBins} barCategoryGap="10%" margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
        <XAxis dataKey="x" tick={{ fontSize: 9 }} tickFormatter={v => `${v}%`} interval={1} />
        <YAxis tick={{ fontSize: 9 }} />
        <Tooltip contentStyle={{ fontSize: '0.72rem' }} labelFormatter={v => `~${v}% inhibition`} />
        <Legend iconSize={10} wrapperStyle={{ fontSize: '0.72rem' }} />
        <Bar dataKey="all" name="All Hits" fill="#B0BEC5" radius={[2, 2, 0, 0]} />
        <Bar dataKey="cluster" name={`Cluster C${selectedClusterId}`} fill={clusterColor(selectedClusterId ?? 0)} fillOpacity={0.85} radius={[2, 2, 0, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

export default function ComparativeAnalysis({ allMolecules, clusterMolecules, selectedClusterId, clusterStats }) {
  if (!clusterMolecules || clusterMolecules.length === 0) return null;

  const allInh = allMolecules.map(m => m.percentInhibition);
  const clInh = clusterMolecules.map(m => m.percentInhibition);
  const allMW = allMolecules.map(m => m.mw);
  const clMW = clusterMolecules.map(m => m.mw);
  const allLogP = allMolecules.map(m => m.cLogP);
  const clLogP = clusterMolecules.map(m => m.cLogP);

  const allStat = stat(allInh);
  const clStat = stat(clInh);
  const avg = arr => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : '—';

  const boxData = [
    { name: 'All Hits', color: '#B0BEC5', ...allStat },
    { name: `C${selectedClusterId}`, color: clusterColor(selectedClusterId ?? 0), ...clStat },
  ];

  return (
    <Box>
      <Typography variant="subtitle2" fontSize="0.8rem" mb={1.5} color="text.secondary">
        Comparative Analysis — Cluster C{selectedClusterId} vs All Hits
      </Typography>

      <Grid container spacing={1.5} mb={1.5}>
        <Grid item xs={4}>
          <StatCard label="Median Potency" value={`${clStat.median}%`} />
        </Grid>
        <Grid item xs={4}>
          <StatCard label="Mean cLogP" value={avg(clLogP)} />
        </Grid>
        <Grid item xs={4}>
          <StatCard label="Mean MW" value={avg(clMW)} unit=" Da" />
        </Grid>
      </Grid>

      <Divider sx={{ mb: 1.5 }} />

      <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
        % Inhibition — IQR Box Plot
      </Typography>
      <BoxPlotProxy data={boxData} />

      <Divider sx={{ my: 1.5 }} />

      <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={0.5}>
        Distribution Overlay
      </Typography>
      <DistributionBars
        allMols={allMolecules}
        clusterMols={clusterMolecules}
        selectedClusterId={selectedClusterId}
      />

      <Box sx={{ mt: 1.5, p: 1, bgcolor: '#F5F8FF', borderRadius: 1, fontSize: '0.72rem' }}>
        <Typography variant="caption" color="text.secondary" display="block">Summary</Typography>
        <Box sx={{ display: 'flex', gap: 3, mt: 0.5, flexWrap: 'wrap' }}>
          <Box><b>All Hits</b> median: {allStat.median}% | mean cLogP: {avg(allLogP)} | mean MW: {avg(allMW)}</Box>
          <Box><b>C{selectedClusterId}</b> median: {clStat.median}% | mean cLogP: {avg(clLogP)} | mean MW: {avg(clMW)}</Box>
        </Box>
      </Box>
    </Box>
  );
}
