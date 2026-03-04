import React, { useRef } from 'react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer, Cell,
} from 'recharts';
import { Box, Typography, Slider, Chip } from '@mui/material';
import { buildHistogramBins } from '../data/mockData';

const CustomTooltip = ({ active, payload }) => {
  if (!active || !payload?.length) return null;
  const d = payload[0].payload;
  return (
    <Box sx={{ bgcolor: '#fff', border: '1px solid #ddd', borderRadius: 1, p: 1, fontSize: '0.75rem' }}>
      <b>{d.range}%</b> inhibition<br />
      <b>{d.count}</b> molecules
    </Box>
  );
};

export default function PotencyHistogram({ molecules, threshold, onThresholdChange, dose = '10µM' }) {
  const svgRef = useRef(null);
  const bins = buildHistogramBins(molecules, dose);
  const hitCount = molecules.filter(m => (m.doses?.[dose] ?? m.percentInhibition) >= threshold).length;
  const total = molecules.length;

  const handleBarClick = (data) => {
    if (data && data.activePayload) {
      const bin = data.activePayload[0]?.payload;
      if (bin) onThresholdChange(Math.round(bin.min));
    }
  };

  return (
    <Box sx={{ px: 1 }}>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.5 }}>
        <Typography variant="caption" color="text.secondary" fontWeight={600}>
          % Inhibition Distribution ({dose})
        </Typography>
        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          <Chip
            label={`${hitCount} hits`}
            size="small"
            color="success"
            sx={{ height: 20, fontSize: '0.7rem' }}
          />
          <Chip
            label={`${total - hitCount} excluded`}
            size="small"
            color="default"
            sx={{ height: 20, fontSize: '0.7rem' }}
          />
        </Box>
      </Box>

      <Box ref={svgRef} sx={{ height: 110 }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={bins} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} onClick={handleBarClick} style={{ cursor: 'pointer' }}>
            <XAxis
              dataKey="min"
              tick={{ fontSize: 9 }}
              tickFormatter={v => `${v}%`}
              interval={3}
            />
            <YAxis tick={{ fontSize: 9 }} />
            <Tooltip content={<CustomTooltip />} />
            <ReferenceLine x={threshold} stroke="#E65100" strokeWidth={2} strokeDasharray="4 2" label={{ value: `▼${threshold}%`, position: 'top', fontSize: 9, fill: '#E65100' }} />
            <Bar dataKey="count" radius={[2, 2, 0, 0]}>
              {bins.map((b, i) => (
                <Cell key={i} fill={b.min >= threshold ? '#1565C0' : '#B0BEC5'} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </Box>

      <Box sx={{ px: 1, mt: 0.5 }}>
        <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: -0.5 }}>
          <Typography variant="caption" color="text.secondary">Threshold</Typography>
          <Typography variant="caption" fontWeight={700} color="warning.dark">{threshold}% inhibition</Typography>
        </Box>
        <Slider
          value={threshold}
          onChange={(_, v) => onThresholdChange(v)}
          min={0}
          max={100}
          size="small"
          color="warning"
          marks={[{ value: 0 }, { value: 25 }, { value: 50 }, { value: 75 }, { value: 100 }]}
          sx={{ py: 0.5 }}
        />
      </Box>
    </Box>
  );
}
