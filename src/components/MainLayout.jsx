import React from 'react';
import {
  Box, AppBar, Toolbar, Typography, Stepper, Step, StepLabel, StepButton,
  Paper, Snackbar, Alert,
} from '@mui/material';
import BiotechIcon from '@mui/icons-material/Biotech';
import { useApp } from '../context/AppContext';
import GlobalHeader from './GlobalHeader';
import StepPage from '../pages/StepPage';

const STEPS = ['Primary Screening', 'HIT Confirming', 'Dose Response'];
const STEP_DESCRIPTIONS = [
  'Filter & visualize HTS data',
  'Cluster & validate hits',
  'IC50 & dose-response',
];

export default function MainLayout() {
  const { state, dispatch } = useApp();

  const handleStep = (i) => {
    // Allow navigation to steps that have been reached
    const maxReached = Object.values(state.steps).reduce(
      (max, s, idx) => (s.tables.length > 0 ? idx : max), 0
    );
    if (i <= maxReached || i === 0) dispatch({ type: 'SET_STEP', payload: i });
  };

  const closeSnack = () => dispatch({ type: 'HIDE_SNACK' });

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100vh', bgcolor: 'background.default' }}>
      {/* ── App Bar ──────────────────────────────────────────── */}
      <AppBar position="static" elevation={0} sx={{ bgcolor: '#0D1B4B', borderBottom: '1px solid #1A2A6C' }}>
        <Toolbar variant="dense" sx={{ minHeight: 48, gap: 2 }}>
          <BiotechIcon sx={{ fontSize: 22 }} />
          <Typography variant="h6" fontSize="0.95rem" fontWeight={700} letterSpacing={0.3} sx={{ flexGrow: 0 }}>
            HTS Analysis Platform
          </Typography>

          <Box sx={{ flex: 1, px: 4 }}>
            <Stepper
              nonLinear
              activeStep={state.currentStep}
              sx={{
                '& .MuiStepLabel-label': { color: 'rgba(255,255,255,0.7)', fontSize: '0.75rem' },
                '& .MuiStepLabel-label.Mui-active': { color: '#fff', fontWeight: 700 },
                '& .MuiStepLabel-label.Mui-completed': { color: 'rgba(255,255,255,0.9)' },
                '& .MuiStepIcon-root': { color: 'rgba(255,255,255,0.3)' },
                '& .MuiStepIcon-root.Mui-active': { color: '#5C9EFF' },
                '& .MuiStepIcon-root.Mui-completed': { color: '#69F0AE' },
                '& .MuiStepConnector-line': { borderColor: 'rgba(255,255,255,0.2)' },
              }}
            >
              {STEPS.map((label, i) => (
                <Step key={label} completed={state.steps[i]?.tables.some(t => t.selectedForPromotion) && i < state.currentStep}>
                  <StepButton onClick={() => handleStep(i)} sx={{ py: 0 }}>
                    <StepLabel
                      optional={<Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.65rem' }}>{STEP_DESCRIPTIONS[i]}</Typography>}
                    >
                      {label}
                    </StepLabel>
                  </StepButton>
                </Step>
              ))}
            </Stepper>
          </Box>

          <Typography variant="caption" sx={{ color: 'rgba(255,255,255,0.5)', whiteSpace: 'nowrap' }}>
            v0.1 · Prototype
          </Typography>
        </Toolbar>
      </AppBar>

      {/* ── Global Context Header ────────────────────────────── */}
      <GlobalHeader />

      {/* ── Step Content ─────────────────────────────────────── */}
      <Box sx={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
        <StepPage step={state.currentStep} />
      </Box>

      {/* ── Snackbar ─────────────────────────────────────────── */}
      <Snackbar
        open={!!state.snackbar}
        autoHideDuration={3000}
        onClose={closeSnack}
        anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
      >
        <Alert onClose={closeSnack} severity={state.snackbar?.severity || 'info'} sx={{ fontSize: '0.82rem' }}>
          {state.snackbar?.message}
        </Alert>
      </Snackbar>
    </Box>
  );
}
