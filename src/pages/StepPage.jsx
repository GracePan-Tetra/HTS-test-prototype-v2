import React, { useState } from 'react';
import {
  Box, Button, Typography, Dialog, DialogTitle, DialogContent, DialogActions,
  TextField, Alert, Chip, Tooltip,
} from '@mui/material';
import AddIcon from '@mui/icons-material/Add';
import ArrowForwardIcon from '@mui/icons-material/ArrowForward';
import LockIcon from '@mui/icons-material/Lock';
import { useApp } from '../context/AppContext';
import TableCard from '../components/TableCard';

const STEP_META = [
  {
    step: 0,
    title: 'Primary Screening',
    description: 'Ingest and filter HTS data. Set potency thresholds, compare analyses, and promote hit candidates.',
    color: '#1565C0',
    nextLabel: 'Promote to HIT Confirming',
  },
  {
    step: 1,
    title: 'HIT Confirming',
    description: 'Run cluster analysis on filtered hits. Identify chemical series, flag PAINS compounds, and compare clusters.',
    color: '#00897B',
    nextLabel: 'Promote to Dose Response',
  },
  {
    step: 2,
    title: 'Dose Response',
    description: 'Evaluate IC50 curves and dose-response profiles for confirmed hit clusters.',
    color: '#6A1B9A',
    nextLabel: null,
  },
];

export default function StepPage({ step }) {
  const { state, createTable, promoteTables } = useApp();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [tableName, setTableName] = useState('');
  const meta = STEP_META[step];
  const tables = state.steps[step].tables;
  const selectedCount = tables.filter(t => t.selectedForPromotion).length;

  const handleCreate = () => {
    if (!tableName.trim()) return;
    createTable(tableName.trim());
    setTableName('');
    setDialogOpen(false);
  };

  const handlePromote = () => {
    if (selectedCount === 0) return;
    promoteTables();
  };

  return (
    <Box sx={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      {/* Step header */}
      <Box
        sx={{
          px: 3, py: 1.5,
          borderBottom: '1px solid #E0E4EA',
          display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap',
          bgcolor: '#FAFBFF',
        }}
      >
        <Box sx={{ flex: 1 }}>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
            <Box sx={{ width: 10, height: 10, borderRadius: '50%', bgcolor: meta.color }} />
            <Typography variant="h6" fontSize="1rem" fontWeight={700}>{meta.title}</Typography>
            <Chip label={`${tables.length} ${tables.length === 1 ? 'analysis' : 'analyses'}`} size="small" sx={{ height: 20, fontSize: '0.7rem' }} />
          </Box>
          <Typography variant="caption" color="text.secondary">{meta.description}</Typography>
        </Box>

        <Box sx={{ display: 'flex', gap: 1, alignItems: 'center' }}>
          {meta.nextLabel && (
            <Tooltip title={selectedCount === 0 ? 'Select at least one table to promote' : `Promote ${selectedCount} table(s) to next step`}>
              <span>
                <Button
                  variant="contained"
                  size="small"
                  endIcon={<ArrowForwardIcon />}
                  onClick={handlePromote}
                  disabled={selectedCount === 0}
                  color="success"
                  sx={{ fontSize: '0.78rem' }}
                >
                  {meta.nextLabel}
                  {selectedCount > 0 && ` (${selectedCount})`}
                </Button>
              </span>
            </Tooltip>
          )}
          <Button
            variant="outlined"
            size="small"
            startIcon={<AddIcon />}
            onClick={() => { setTableName(`Analysis ${tables.length + 1}`); setDialogOpen(true); }}
            sx={{ fontSize: '0.78rem' }}
          >
            New Analysis
          </Button>
        </Box>
      </Box>

      {/* Tables area */}
      <Box sx={{ flex: 1, overflowY: 'auto', p: 2 }}>
        {tables.length === 0 ? (
          <Box
            sx={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
              height: 300, gap: 2,
            }}
          >
            {step === 0 ? (
              <>
                <Typography variant="h6" color="text.secondary">No analyses yet</Typography>
                <Typography variant="body2" color="text.disabled" textAlign="center" maxWidth={400}>
                  Click "New Analysis" to create your first analysis table and start filtering HTS data.
                </Typography>
                <Button
                  variant="contained"
                  startIcon={<AddIcon />}
                  onClick={() => { setTableName('Analysis 1'); setDialogOpen(true); }}
                >
                  Create First Analysis
                </Button>
              </>
            ) : (
              <>
                <LockIcon sx={{ fontSize: 48, color: '#ddd' }} />
                <Typography variant="h6" color="text.secondary">No data in this step</Typography>
                <Typography variant="body2" color="text.disabled" textAlign="center" maxWidth={400}>
                  Promote selected analyses from the previous step, or create a new analysis.
                </Typography>
                <Button
                  variant="outlined"
                  startIcon={<AddIcon />}
                  onClick={() => { setTableName('Analysis 1'); setDialogOpen(true); }}
                >
                  New Analysis
                </Button>
              </>
            )}
          </Box>
        ) : (
          <Box sx={{ display: 'flex', gap: 2, flexWrap: 'wrap', alignItems: 'flex-start' }}>
            {tables.map(table => (
              <TableCard key={table.id} table={table} step={step} />
            ))}
          </Box>
        )}
      </Box>

      {/* Create dialog */}
      <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: '0.95rem' }}>New Analysis Table</DialogTitle>
        <DialogContent>
          <Alert severity="info" sx={{ mb: 2, fontSize: '0.78rem' }}>
            250 mock molecules will be loaded for <b>{state.program}</b> / <b>{state.assayId}</b>
          </Alert>
          <TextField
            autoFocus
            label="Analysis Name"
            fullWidth
            size="small"
            value={tableName}
            onChange={e => setTableName(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && handleCreate()}
          />
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setDialogOpen(false)} size="small">Cancel</Button>
          <Button onClick={handleCreate} variant="contained" size="small" disabled={!tableName.trim()}>
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
