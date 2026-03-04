import React, { useState } from 'react';
import {
  Box, Button, FormControl, InputLabel, Select, MenuItem, Slider, Typography,
  LinearProgress, Chip, Alert, Divider, Tooltip, Stack,
} from '@mui/material';
import PlayArrowIcon from '@mui/icons-material/PlayArrow';
import AutoFixHighIcon from '@mui/icons-material/AutoFixHigh';
import { ALGORITHMS, DISTANCE_METRICS, recommendAlgorithm, runClustering, clusterColor } from '../utils/clustering';

function SilhouetteBar({ value }) {
  const pct = ((value + 1) / 2) * 100;
  const color = value >= 0.5 ? '#2E7D32' : value >= 0.25 ? '#E65100' : '#C62828';
  return (
    <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
      <LinearProgress
        variant="determinate"
        value={pct}
        sx={{ flex: 1, height: 8, borderRadius: 4, bgcolor: '#EEE', '& .MuiLinearProgress-bar': { bgcolor: color } }}
      />
      <Typography variant="caption" fontWeight={700} sx={{ color, minWidth: 36 }}>{value.toFixed(3)}</Typography>
    </Box>
  );
}

export default function ClusterPanel({ molecules, onClusterDone }) {
  const [algorithm, setAlgorithm] = useState('kmeans');
  const [nClusters, setNClusters] = useState(5);
  const [eps, setEps] = useState(0.3);
  const [minPts, setMinPts] = useState(3);
  const [metric, setMetric] = useState('Tanimoto');
  const [running, setRunning] = useState(false);
  const [result, setResult] = useState(null);

  const recommended = recommendAlgorithm(molecules.length);
  const algo = ALGORITHMS.find(a => a.value === algorithm);

  const handleRun = () => {
    setRunning(true);
    setTimeout(() => {
      const res = runClustering(molecules, algorithm, { nClusters, eps, minPts });
      setResult(res);
      onClusterDone(res);
      setRunning(false);
    }, 600); // simulate processing time
  };

  return (
    <Box>
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 1.5 }}>
        <AutoFixHighIcon sx={{ fontSize: 16, color: '#1565C0' }} />
        <Typography variant="subtitle2" fontSize="0.82rem">Cluster Analysis</Typography>
        <Tooltip title={`Recommended for ${molecules.length} molecules`}>
          <Chip
            label={`Rec: ${recommended.toUpperCase()}`}
            size="small"
            color="info"
            variant="outlined"
            sx={{ height: 20, fontSize: '0.67rem', cursor: 'help' }}
            onClick={() => setAlgorithm(recommended)}
          />
        </Tooltip>
      </Box>

      <Stack spacing={1.5}>
        <FormControl size="small" fullWidth>
          <InputLabel>Algorithm</InputLabel>
          <Select value={algorithm} label="Algorithm" onChange={e => setAlgorithm(e.target.value)}>
            {ALGORITHMS.map(a => (
              <MenuItem key={a.value} value={a.value}>
                {a.label}
                {a.value === recommended && (
                  <Chip label="rec" size="small" color="info" sx={{ ml: 1, height: 16, fontSize: '0.6rem' }} />
                )}
              </MenuItem>
            ))}
          </Select>
        </FormControl>

        <FormControl size="small" fullWidth>
          <InputLabel>Distance Metric</InputLabel>
          <Select value={metric} label="Distance Metric" onChange={e => setMetric(e.target.value)}>
            {DISTANCE_METRICS.map(m => <MenuItem key={m} value={m}>{m}</MenuItem>)}
          </Select>
        </FormControl>

        {algo?.hasNClusters && (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="caption" color="text.secondary">Number of Clusters</Typography>
              <Typography variant="caption" fontWeight={700}>{nClusters}</Typography>
            </Box>
            <Slider value={nClusters} onChange={(_, v) => setNClusters(v)} min={2} max={12} size="small" marks />
          </Box>
        )}

        {algo?.hasEps && (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="caption" color="text.secondary">ε (Epsilon)</Typography>
              <Typography variant="caption" fontWeight={700}>{eps}</Typography>
            </Box>
            <Slider value={eps} onChange={(_, v) => setEps(v)} min={0.05} max={1} step={0.05} size="small" />
          </Box>
        )}

        {algo?.hasMinPts && (
          <Box>
            <Box sx={{ display: 'flex', justifyContent: 'space-between' }}>
              <Typography variant="caption" color="text.secondary">Min Points</Typography>
              <Typography variant="caption" fontWeight={700}>{minPts}</Typography>
            </Box>
            <Slider value={minPts} onChange={(_, v) => setMinPts(v)} min={2} max={10} size="small" marks />
          </Box>
        )}

        <Button
          variant="contained"
          size="small"
          startIcon={<PlayArrowIcon />}
          onClick={handleRun}
          disabled={running || molecules.length < 2}
          fullWidth
        >
          {running ? 'Running…' : 'Run Clustering'}
        </Button>
        {running && <LinearProgress sx={{ borderRadius: 1 }} />}

        {result && (
          <Box>
            <Divider sx={{ my: 0.5 }} />
            <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
              Cluster Quality
            </Typography>
            <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
              <Typography variant="caption">Silhouette Score</Typography>
            </Box>
            <SilhouetteBar value={result.silhouette} />
            {result.silhouette < 0.25 && (
              <Alert severity="warning" sx={{ mt: 0.5, py: 0, fontSize: '0.72rem' }}>
                Low silhouette — try fewer clusters or a different algorithm.
              </Alert>
            )}
            <Divider sx={{ my: 1 }} />
            <Typography variant="caption" color="text.secondary" display="block" mb={0.5}>
              Cluster Summary
            </Typography>
            <Stack spacing={0.5}>
              {result.clusterStats.map(cs => (
                <Box key={cs.id} sx={{ display: 'flex', alignItems: 'center', gap: 1, fontSize: '0.74rem' }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: cs.color, flexShrink: 0 }} />
                  <Typography variant="caption" fontWeight={600}>C{cs.id}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    n={cs.size} | med={cs.medianInhibition}% | sim={cs.intraClusterSim}
                  </Typography>
                  {cs.painsCount > 0 && (
                    <Chip label={`${cs.painsCount} PAINS`} size="small" color="error" sx={{ height: 16, fontSize: '0.62rem' }} />
                  )}
                </Box>
              ))}
            </Stack>
          </Box>
        )}
      </Stack>
    </Box>
  );
}
