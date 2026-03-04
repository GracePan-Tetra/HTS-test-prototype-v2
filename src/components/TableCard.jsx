import React, { useState, useMemo } from 'react';
import {
  Card, CardContent, CardHeader, Box, Checkbox, FormControlLabel, Typography,
  IconButton, Collapse, Chip, Divider, FormControl, InputLabel, Select, MenuItem, Tooltip,
  Grid, Stack,
} from '@mui/material';
import DeleteIcon from '@mui/icons-material/Delete';
import ExpandMoreIcon from '@mui/icons-material/ExpandMore';
import ExpandLessIcon from '@mui/icons-material/ExpandLess';
import CheckBoxIcon from '@mui/icons-material/CheckBox';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';

import { useApp, getFilteredMolecules } from '../context/AppContext';
import { DOSE_OPTIONS } from '../data/mockData';
import { clusterColor } from '../utils/clustering';
import PotencyHistogram from './PotencyHistogram';
import MoleculeTable from './MoleculeTable';
import ClusterPanel from './ClusterPanel';
import ClusterScatter from './ClusterScatter';
import ComparativeAnalysis from './ComparativeAnalysis';
import ExportMenu from './ExportMenu';
import DoseResponsePanel from './DoseResponsePanel';

export default function TableCard({ table, step }) {
  const { updateTable, deleteTable, togglePromotion } = useApp();
  const [expanded, setExpanded] = useState(true);

  const filtered = useMemo(() => getFilteredMolecules(table), [table]);
  const painsCount = useMemo(() => filtered.filter(m => m.painsFlag).length, [filtered]);

  const upd = (updates) => updateTable(step, table.id, updates);

  // Apply cluster results to molecules
  const moleculesWithClusters = useMemo(() => {
    if (!table.clusterResult) return table.molecules;
    return table.molecules.map((m, i) => ({
      ...m,
      cluster: table.clusterResult.assignments[i] ?? null,
      clusterColor: table.clusterResult.assignments[i] != null
        ? clusterColor(table.clusterResult.assignments[i]) : null,
    }));
  }, [table.molecules, table.clusterResult]);

  const filteredWithClusters = useMemo(() => getFilteredMolecules({ ...table, molecules: moleculesWithClusters }), [moleculesWithClusters, table]);

  const clusterMolecules = useMemo(() => {
    if (table.selectedCluster === null || table.selectedCluster === undefined) return [];
    return filteredWithClusters.filter(m => m.cluster === table.selectedCluster);
  }, [filteredWithClusters, table.selectedCluster]);

  // Compute IC50 for dose response step
  const moleculesWithIC50 = useMemo(() => {
    if (step !== 2) return moleculesWithClusters;
    return moleculesWithClusters.map(m => {
      const d1 = m.doses['1µM'] ?? 0;
      const d10 = m.doses['10µM'] ?? 0;
      const d100 = m.doses['100µM'] ?? 0;
      // Simple log-linear IC50 estimate
      let ic50 = null;
      if (d100 >= 50 && d1 < 50) {
        // Between 1 and 100 µM
        if (d10 >= 50) ic50 = parseFloat((1 + (9 * (50 - d1) / Math.max(1, d10 - d1))).toFixed(2));
        else ic50 = parseFloat((10 + (90 * (50 - d10) / Math.max(1, d100 - d10))).toFixed(2));
      } else if (d1 >= 50) {
        ic50 = parseFloat((0.1 + Math.random() * 0.9).toFixed(2));
      } else {
        ic50 = null; // > 100 µM
      }
      return { ...m, ic50 };
    });
  }, [moleculesWithClusters, step]);

  const finalMolecules = step === 2 ? moleculesWithIC50 : moleculesWithClusters;
  const finalFiltered = useMemo(() => getFilteredMolecules({ ...table, molecules: finalMolecules }), [finalMolecules, table]);

  return (
    <Card
      sx={{
        minWidth: 460, flex: '1 1 460px', display: 'flex', flexDirection: 'column',
        border: table.selectedForPromotion ? '2px solid #1565C0' : '1px solid #E0E4EA',
        transition: 'border-color 0.2s',
      }}
    >
      <CardHeader
        sx={{ py: 1, px: 2, bgcolor: '#F8FAFF', borderBottom: '1px solid #E8ECF4' }}
        title={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, flexWrap: 'wrap' }}>
            <Typography variant="subtitle2" fontSize="0.85rem">{table.name}</Typography>
            <Chip label={`${finalFiltered.length}/${table.molecules.length} hits`} size="small" color="primary" sx={{ height: 20, fontSize: '0.7rem' }} />
            {painsCount > 0 && (
              <Chip
                icon={<WarningAmberIcon sx={{ fontSize: 12 }} />}
                label={`${painsCount} PAINS`}
                size="small"
                color="error"
                variant="outlined"
                sx={{ height: 20, fontSize: '0.7rem' }}
              />
            )}
            {table.clusterResult && (
              <Chip
                label={`${table.clusterResult.clusterStats.length} clusters`}
                size="small"
                color="secondary"
                sx={{ height: 20, fontSize: '0.7rem' }}
              />
            )}
          </Box>
        }
        action={
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
            <ExportMenu molecules={finalFiltered} tableName={table.name} />
            <IconButton size="small" onClick={() => deleteTable(step, table.id)} sx={{ color: '#aaa' }}>
              <DeleteIcon fontSize="small" />
            </IconButton>
            <IconButton size="small" onClick={() => setExpanded(e => !e)}>
              {expanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
            </IconButton>
          </Box>
        }
      />

      <Collapse in={expanded}>
        <CardContent sx={{ p: 2, '&:last-child': { pb: 2 } }}>
          <Stack spacing={2}>

            {/* ── Dose Selector ──────────────────────────── */}
            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
              <FormControl size="small" sx={{ minWidth: 120 }}>
                <InputLabel>Dose</InputLabel>
                <Select value={table.selectedDose} label="Dose" onChange={e => upd({ selectedDose: e.target.value })}>
                  {DOSE_OPTIONS.map(d => <MenuItem key={d} value={d}>{d}</MenuItem>)}
                </Select>
              </FormControl>
              <Typography variant="caption" color="text.secondary">
                Potency threshold: <b>{table.potencyThreshold}%</b> inhibition
              </Typography>
            </Box>

            {/* ── Histogram ──────────────────────────────── */}
            <PotencyHistogram
              molecules={table.molecules}
              threshold={table.potencyThreshold}
              dose={table.selectedDose}
              onThresholdChange={v => upd({ potencyThreshold: v })}
            />

            <Divider />

            {/* ── Step-specific panels ──────────────────── */}
            {step >= 1 && (
              <Grid container spacing={2}>
                <Grid item xs={12} md={4}>
                  <ClusterPanel
                    molecules={finalFiltered}
                    onClusterDone={(res) => upd({ clusterResult: res, selectedCluster: null })}
                  />
                </Grid>
                <Grid item xs={12} md={8}>
                  <ClusterScatter
                    molecules={finalFiltered}
                    clusterResult={table.clusterResult}
                    selectedCluster={table.selectedCluster}
                    onSelectCluster={c => upd({ selectedCluster: c })}
                  />
                </Grid>
              </Grid>
            )}

            {step >= 1 && table.clusterResult && table.selectedCluster !== null && (
              <>
                <Divider />
                <ComparativeAnalysis
                  allMolecules={finalFiltered}
                  clusterMolecules={clusterMolecules}
                  selectedClusterId={table.selectedCluster}
                  clusterStats={table.clusterResult.clusterStats}
                />
              </>
            )}

            {step === 2 && (
              <>
                <Divider />
                <DoseResponsePanel molecules={finalMolecules.filter(m => m.ic50 != null)} />
              </>
            )}

            {/* ── Molecule Table ─────────────────────────── */}
            <Divider />
            <MoleculeTable
              molecules={finalFiltered}
              threshold={table.potencyThreshold}
              dose={table.selectedDose}
              showCluster={step >= 1 && !!table.clusterResult}
              showIC50={step === 2}
            />

            {/* ── Promote Checkbox ───────────────────────── */}
            <Box
              sx={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                pt: 1, borderTop: '1px dashed #E0E4EA',
              }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={table.selectedForPromotion}
                    onChange={() => togglePromotion(table.id)}
                    color="primary"
                    size="small"
                    icon={<CheckBoxIcon sx={{ color: '#ddd' }} />}
                  />
                }
                label={
                  <Typography variant="caption" fontWeight={600} color={table.selectedForPromotion ? 'primary' : 'text.secondary'}>
                    Select for next step ({finalFiltered.length} molecules)
                  </Typography>
                }
              />
              {table.clusterResult && (
                <Typography variant="caption" color="text.secondary">
                  Silhouette: <b>{table.clusterResult.silhouette}</b>
                </Typography>
              )}
            </Box>

          </Stack>
        </CardContent>
      </Collapse>
    </Card>
  );
}
