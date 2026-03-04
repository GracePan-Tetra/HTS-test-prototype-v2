import React, { useState } from 'react';
import {
  Box, Typography, FormControl, InputLabel, Select, MenuItem, Stack, Divider, Paper, Chip,
} from '@mui/material';
import {
  LineChart, Line, XAxis, YAxis, Tooltip, ReferenceLine, ResponsiveContainer, CartesianGrid,
} from 'recharts';
import { DOSE_OPTIONS } from '../data/mockData';

const DOSE_VALUES = { '1µM': 1, '10µM': 10, '100µM': 100 };

function sigmoidal(c, ic50, h = 1) {
  // Hill equation: E = 100 * c^h / (ic50^h + c^h)
  return 100 * Math.pow(c, h) / (Math.pow(ic50, h) + Math.pow(c, h));
}

function CurveTooltip({ active, payload }) {
  if (!active || !payload?.length) return null;
  return (
    <Box sx={{ bgcolor: '#fff', border: '1px solid #ddd', p: 0.8, borderRadius: 1, fontSize: '0.72rem' }}>
      {payload.map((p, i) => (
        <Box key={i} sx={{ color: p.color }}>
          {p.name}: {p.value?.toFixed(1)}%
        </Box>
      ))}
    </Box>
  );
}

export default function DoseResponsePanel({ molecules }) {
  const [selectedId, setSelectedId] = useState('');

  const mol = molecules.find(m => m.id === selectedId) || molecules[0];

  const curveData = mol ? Array.from({ length: 50 }, (_, i) => {
    const logC = -1 + (i / 49) * 3; // 0.1 to 100 µM
    const c = Math.pow(10, logC);
    return {
      concentration: +c.toFixed(3),
      predicted: +sigmoidal(c, mol.ic50 ?? 10).toFixed(1),
      label: `${c.toFixed(2)} µM`,
    };
  }) : [];

  const dosePoints = mol ? DOSE_OPTIONS.map(d => ({
    concentration: DOSE_VALUES[d],
    measured: mol.doses[d],
    label: d,
  })) : [];

  const summaryMols = molecules.slice(0, 5);

  return (
    <Box>
      <Typography variant="subtitle2" fontSize="0.8rem" mb={1.5} color="text.secondary">
        Dose-Response Analysis
      </Typography>

      <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
        {/* Curve viewer */}
        <Box sx={{ flex: 1, minWidth: 280 }}>
          <FormControl size="small" fullWidth sx={{ mb: 1.5 }}>
            <InputLabel>Select Compound</InputLabel>
            <Select
              value={mol?.id || ''}
              label="Select Compound"
              onChange={e => setSelectedId(e.target.value)}
            >
              {molecules.slice(0, 30).map(m => (
                <MenuItem key={m.id} value={m.id}>
                  {m.sampleId} — IC50 {m.ic50?.toFixed(2) ?? '—'} µM
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {mol && (
            <>
              <Box sx={{ display: 'flex', gap: 1, mb: 1, flexWrap: 'wrap' }}>
                <Chip label={`IC50: ${mol.ic50?.toFixed(2) ?? '—'} µM`} size="small" color="primary" sx={{ height: 20, fontSize: '0.7rem' }} />
                <Chip label={`${mol.sampleId}`} size="small" variant="outlined" sx={{ height: 20, fontSize: '0.7rem' }} />
                {mol.painsFlag && <Chip label="PAINS" size="small" color="error" sx={{ height: 20, fontSize: '0.7rem' }} />}
              </Box>

              <ResponsiveContainer width="100%" height={170}>
                <LineChart margin={{ top: 4, right: 12, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#F0F0F0" />
                  <XAxis
                    dataKey="concentration"
                    type="number"
                    scale="log"
                    domain={[0.1, 100]}
                    tick={{ fontSize: 9 }}
                    tickFormatter={v => `${v}`}
                    label={{ value: 'Conc. (µM)', position: 'insideBottom', fontSize: 9, offset: -2 }}
                  />
                  <YAxis tick={{ fontSize: 9 }} domain={[0, 100]} tickFormatter={v => `${v}%`} />
                  <Tooltip content={<CurveTooltip />} />
                  <ReferenceLine y={50} stroke="#E65100" strokeDasharray="4 2" label={{ value: 'IC50', fontSize: 9, fill: '#E65100' }} />
                  {mol.ic50 && (
                    <ReferenceLine x={mol.ic50} stroke="#1565C0" strokeDasharray="4 2" />
                  )}
                  <Line
                    data={curveData}
                    dataKey="predicted"
                    stroke="#1565C0"
                    strokeWidth={2}
                    dot={false}
                    name="Fitted curve"
                  />
                  <Line
                    data={dosePoints.map(d => ({ concentration: d.concentration, measured: d.measured }))}
                    dataKey="measured"
                    stroke="#2E7D32"
                    strokeWidth={0}
                    dot={{ r: 5, fill: '#2E7D32', stroke: '#fff', strokeWidth: 1 }}
                    name="Measured"
                  />
                </LineChart>
              </ResponsiveContainer>
            </>
          )}
        </Box>

        {/* Summary table */}
        <Box sx={{ flex: 1, minWidth: 260 }}>
          <Typography variant="caption" fontWeight={700} color="text.secondary" display="block" mb={1}>
            Top Compounds by IC50
          </Typography>
          <Stack spacing={0.5}>
            {[...molecules].sort((a, b) => (a.ic50 ?? 999) - (b.ic50 ?? 999)).slice(0, 10).map(m => (
              <Paper
                key={m.id}
                variant="outlined"
                onClick={() => setSelectedId(m.id)}
                sx={{
                  p: 0.8, cursor: 'pointer', borderRadius: 1.5,
                  bgcolor: mol?.id === m.id ? '#EEF4FF' : 'transparent',
                  borderColor: mol?.id === m.id ? '#1565C0' : '#E0E4EA',
                  '&:hover': { bgcolor: '#F5F8FF' },
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center',
                }}
              >
                <Box>
                  <Typography variant="caption" fontWeight={700} color="primary">{m.sampleId}</Typography>
                  <Typography variant="caption" color="text.secondary" display="block" fontSize="0.68rem">
                    MW {m.mw?.toFixed(0)} | cLogP {m.cLogP?.toFixed(1)} | {m.supplier}
                  </Typography>
                </Box>
                <Box sx={{ textAlign: 'right' }}>
                  <Typography variant="caption" fontWeight={700} color="primary.dark">
                    {m.ic50?.toFixed(2)} µM
                  </Typography>
                  {m.painsFlag && <Chip label="PAINS" size="small" color="error" sx={{ height: 14, fontSize: '0.58rem', ml: 0.5 }} />}
                </Box>
              </Paper>
            ))}
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}
