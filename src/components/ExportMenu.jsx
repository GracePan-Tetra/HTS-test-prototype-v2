import React, { useState } from 'react';
import {
  Button, Menu, MenuItem, ListItemIcon, ListItemText, Divider,
  Dialog, DialogTitle, DialogContent, DialogActions,
  FormGroup, FormControlLabel, Checkbox, Typography,
} from '@mui/material';
import DownloadIcon from '@mui/icons-material/Download';
import TableChartIcon from '@mui/icons-material/TableChart';
import ImageIcon from '@mui/icons-material/Image';
import { exportCSV } from '../utils/exportUtils';

const FIELD_OPTIONS = [
  { key: 'sampleId', label: 'Sample ID' },
  { key: 'smiles', label: 'SMILES' },
  { key: 'percentInhibition', label: '% Inhibition' },
  { key: 'mw', label: 'Molecular Weight (MW)' },
  { key: 'cLogP', label: 'cLogP' },
  { key: 'hbd', label: 'HBD' },
  { key: 'hba', label: 'HBA' },
  { key: 'tpsa', label: 'TPSA' },
  { key: 'supplier', label: 'CRO / Supplier' },
  { key: 'painsFlag', label: 'PAINS Flag' },
  { key: 'painsPattern', label: 'PAINS Pattern' },
  { key: 'cluster', label: 'Cluster ID' },
  { key: 'ic50', label: 'IC50 (µM)' },
];

const HEADER_MAP = {
  sampleId: 'Sample_ID', smiles: 'SMILES', percentInhibition: 'Pct_Inhibition',
  mw: 'MW_Da', cLogP: 'cLogP', hbd: 'HBD', hba: 'HBA', tpsa: 'TPSA',
  supplier: 'CRO_Supplier', painsFlag: 'PAINS_Flag', painsPattern: 'PAINS_Pattern',
  cluster: 'Cluster_ID', ic50: 'IC50_uM',
};

export default function ExportMenu({ molecules, tableName = 'hts' }) {
  const [anchor, setAnchor] = useState(null);
  const [csvOpen, setCsvOpen] = useState(false);
  const [selected, setSelected] = useState(new Set(['sampleId', 'smiles', 'percentInhibition', 'mw', 'cLogP', 'supplier', 'painsFlag']));

  const toggle = (key) => {
    const s = new Set(selected);
    s.has(key) ? s.delete(key) : s.add(key);
    setSelected(s);
  };

  const handleCSV = () => {
    const fields = FIELD_OPTIONS.filter(f => selected.has(f.key)).map(f => ({ key: f.key, label: HEADER_MAP[f.key] }));
    exportCSV(molecules, `${tableName.replace(/\s+/g, '_')}.csv`, fields);
    setCsvOpen(false);
    setAnchor(null);
  };

  return (
    <>
      <Button
        size="small"
        variant="outlined"
        startIcon={<DownloadIcon />}
        onClick={e => setAnchor(e.currentTarget)}
        sx={{ fontSize: '0.75rem' }}
      >
        Export
      </Button>

      <Menu anchorEl={anchor} open={Boolean(anchor)} onClose={() => setAnchor(null)}>
        <MenuItem onClick={() => { setCsvOpen(true); }}>
          <ListItemIcon><TableChartIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary="Export CSV / Excel" secondary="Molecule list with selected fields" />
        </MenuItem>
        <MenuItem onClick={() => { setAnchor(null); alert('Use the PNG button on each chart to export it.'); }}>
          <ListItemIcon><ImageIcon fontSize="small" /></ListItemIcon>
          <ListItemText primary="Export Charts (PNG)" secondary="Use the PNG button on each chart" />
        </MenuItem>
      </Menu>

      <Dialog open={csvOpen} onClose={() => setCsvOpen(false)} maxWidth="xs" fullWidth>
        <DialogTitle sx={{ fontSize: '0.95rem' }}>Select Export Fields</DialogTitle>
        <DialogContent dividers>
          <Typography variant="caption" color="text.secondary" display="block" mb={1}>
            Columns follow standardized corporate naming conventions.
          </Typography>
          <FormGroup>
            {FIELD_OPTIONS.map(f => (
              <FormControlLabel
                key={f.key}
                control={<Checkbox size="small" checked={selected.has(f.key)} onChange={() => toggle(f.key)} />}
                label={
                  <Typography variant="caption">{f.label} <span style={{ color: '#aaa' }}>({HEADER_MAP[f.key]})</span></Typography>
                }
              />
            ))}
          </FormGroup>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setCsvOpen(false)} size="small">Cancel</Button>
          <Button onClick={handleCSV} variant="contained" size="small" disabled={selected.size === 0}>
            Download CSV ({selected.size} cols, {molecules.length} rows)
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
}
