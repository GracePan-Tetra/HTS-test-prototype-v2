import React from 'react';
import {
  Box, Paper, FormControl, InputLabel, Select, MenuItem, Typography, Chip, Divider,
} from '@mui/material';
import ScienceIcon from '@mui/icons-material/Science';
import BiotechIcon from '@mui/icons-material/Biotech';
import { useApp } from '../context/AppContext';
import { PROGRAMS_LIST, ASSAY_IDS_LIST, DOSE_OPTIONS } from '../data/mockData';

export default function GlobalHeader() {
  const { state, dispatch } = useApp();

  const sel = (type) => (e) => dispatch({ type, payload: e.target.value });

  return (
    <Paper
      elevation={0}
      sx={{
        px: 3, py: 1.5, display: 'flex', alignItems: 'center', gap: 2,
        borderBottom: '1px solid #E0E4EA', bgcolor: '#fff',
        position: 'sticky', top: 0, zIndex: 100, flexWrap: 'wrap',
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mr: 1 }}>
        <BiotechIcon color="primary" sx={{ fontSize: 20 }} />
        <Typography variant="caption" fontWeight={700} color="text.secondary" letterSpacing={0.5}>
          GLOBAL CONTEXT
        </Typography>
      </Box>

      <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

      <FormControl size="small" sx={{ minWidth: 160 }}>
        <InputLabel>Program</InputLabel>
        <Select value={state.program} label="Program" onChange={sel('SET_PROGRAM')}>
          {PROGRAMS_LIST.map(p => <MenuItem key={p} value={p}>{p}</MenuItem>)}
        </Select>
      </FormControl>

      <FormControl size="small" sx={{ minWidth: 160 }}>
        <InputLabel>Assay ID</InputLabel>
        <Select value={state.assayId} label="Assay ID" onChange={sel('SET_ASSAY')}>
          {ASSAY_IDS_LIST.map(a => <MenuItem key={a} value={a}>{a}</MenuItem>)}
        </Select>
      </FormControl>

      <Divider orientation="vertical" flexItem sx={{ mx: 0.5 }} />

      <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
        <ScienceIcon sx={{ fontSize: 16, color: '#888' }} />
        <Typography variant="caption" color="text.secondary">Active filters:</Typography>
        <Chip label={state.program} size="small" color="primary" variant="outlined" sx={{ height: 22, fontSize: '0.72rem' }} />
        <Chip label={state.assayId} size="small" color="secondary" variant="outlined" sx={{ height: 22, fontSize: '0.72rem' }} />
      </Box>

      <Box sx={{ ml: 'auto', display: 'flex', alignItems: 'center', gap: 1 }}>
        <Typography variant="caption" color="text.secondary">Step {state.currentStep + 1} of 3</Typography>
        <Chip
          label={['Primary Screening', 'HIT Confirming', 'Dose Response'][state.currentStep]}
          size="small"
          color="primary"
          sx={{ height: 22, fontSize: '0.72rem' }}
        />
      </Box>
    </Paper>
  );
}
