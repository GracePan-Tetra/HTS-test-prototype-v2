import React, { useState, useMemo } from 'react';
import {
  Table, TableBody, TableCell, TableContainer, TableHead, TableRow,
  TablePagination, TableSortLabel, Paper, Chip, Tooltip, Box, Typography, IconButton,
} from '@mui/material';
import WarningAmberIcon from '@mui/icons-material/WarningAmber';
import FiberManualRecordIcon from '@mui/icons-material/FiberManualRecord';
import ContentCopyIcon from '@mui/icons-material/ContentCopy';
import { clusterColor } from '../utils/clustering';

function InhibitionChip({ value, threshold }) {
  let color = 'default', bgColor = '#F5F5F5';
  if (value >= 70) { color = 'success'; bgColor = '#E8F5E9'; }
  else if (value >= threshold) { color = 'warning'; bgColor = '#FFF3E0'; }
  else { bgColor = '#FAFAFA'; }
  return (
    <Box
      sx={{
        display: 'inline-block', px: 1, py: 0.2, borderRadius: 1,
        bgcolor: bgColor, fontWeight: 700, fontSize: '0.78rem',
        color: value >= 70 ? '#2E7D32' : value >= threshold ? '#E65100' : '#9E9E9E',
      }}
    >
      {value?.toFixed(1)}%
    </Box>
  );
}

const COLS = [
  { id: 'sampleId', label: 'Sample ID', width: 110 },
  { id: 'smiles', label: 'SMILES', width: 180 },
  { id: 'percentInhibition', label: '% Inhib', width: 80, align: 'right' },
  { id: 'mw', label: 'MW', width: 70, align: 'right' },
  { id: 'cLogP', label: 'cLogP', width: 65, align: 'right' },
  { id: 'tpsa', label: 'TPSA', width: 65, align: 'right' },
  { id: 'supplier', label: 'CRO', width: 100 },
  { id: 'painsFlag', label: 'PAINS', width: 60, align: 'center' },
  { id: 'cluster', label: 'Cluster', width: 70, align: 'center' },
  { id: 'ic50', label: 'IC50 (µM)', width: 85, align: 'right' },
];

function descendingComparator(a, b, orderBy) {
  const av = a[orderBy] ?? -Infinity;
  const bv = b[orderBy] ?? -Infinity;
  return bv < av ? -1 : bv > av ? 1 : 0;
}

export default function MoleculeTable({ molecules, threshold = 50, dose = '10µM', showCluster = false, showIC50 = false }) {
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(15);
  const [order, setOrder] = useState('desc');
  const [orderBy, setOrderBy] = useState('percentInhibition');

  const visibleCols = COLS.filter(c => {
    if (c.id === 'cluster' && !showCluster) return false;
    if (c.id === 'ic50' && !showIC50) return false;
    return true;
  });

  const sorted = useMemo(() => {
    const mols = [...molecules];
    mols.sort((a, b) => {
      const cmp = descendingComparator(a, b, orderBy);
      return order === 'desc' ? cmp : -cmp;
    });
    return mols;
  }, [molecules, order, orderBy]);

  const handleSort = (col) => {
    if (orderBy === col) setOrder(o => o === 'asc' ? 'desc' : 'asc');
    else { setOrderBy(col); setOrder('desc'); }
  };

  const paged = sorted.slice(page * rowsPerPage, page * rowsPerPage + rowsPerPage);

  const rowBg = (mol) => {
    if (mol.painsFlag) return '#FFF8F8';
    const val = mol.doses?.[dose] ?? mol.percentInhibition;
    if (val < threshold) return '#FAFAFA';
    return 'transparent';
  };

  return (
    <Box>
      <TableContainer component={Paper} variant="outlined" sx={{ maxHeight: 380 }}>
        <Table size="small" stickyHeader>
          <TableHead>
            <TableRow>
              {visibleCols.map(col => (
                <TableCell key={col.id} align={col.align || 'left'} sx={{ width: col.width, whiteSpace: 'nowrap' }}>
                  <TableSortLabel
                    active={orderBy === col.id}
                    direction={orderBy === col.id ? order : 'asc'}
                    onClick={() => handleSort(col.id)}
                  >
                    {col.label}
                  </TableSortLabel>
                </TableCell>
              ))}
            </TableRow>
          </TableHead>
          <TableBody>
            {paged.map(mol => {
              const inhib = mol.doses?.[dose] ?? mol.percentInhibition;
              const belowThreshold = inhib < threshold;
              return (
                <TableRow
                  key={mol.id}
                  sx={{ bgcolor: rowBg(mol), opacity: belowThreshold ? 0.55 : 1 }}
                >
                  {visibleCols.map(col => {
                    if (col.id === 'sampleId') return (
                      <TableCell key={col.id} sx={{ fontFamily: 'monospace', fontWeight: 600, color: '#1565C0', fontSize: '0.78rem' }}>
                        {mol.sampleId}
                      </TableCell>
                    );
                    if (col.id === 'smiles') return (
                      <TableCell key={col.id}>
                        <Tooltip title={mol.smiles} arrow>
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                            <Typography variant="caption" sx={{ fontFamily: 'monospace', maxWidth: 140, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', display: 'block' }}>
                              {mol.smiles}
                            </Typography>
                            <IconButton size="small" sx={{ p: 0 }} onClick={() => navigator.clipboard.writeText(mol.smiles)}>
                              <ContentCopyIcon sx={{ fontSize: 11, color: '#bbb' }} />
                            </IconButton>
                          </Box>
                        </Tooltip>
                      </TableCell>
                    );
                    if (col.id === 'percentInhibition') return (
                      <TableCell key={col.id} align="right">
                        <InhibitionChip value={inhib} threshold={threshold} />
                      </TableCell>
                    );
                    if (col.id === 'painsFlag') return (
                      <TableCell key={col.id} align="center">
                        {mol.painsFlag ? (
                          <Tooltip title={`PAINS: ${mol.painsPattern}`} arrow>
                            <WarningAmberIcon sx={{ fontSize: 16, color: '#C62828' }} />
                          </Tooltip>
                        ) : null}
                      </TableCell>
                    );
                    if (col.id === 'cluster') return (
                      <TableCell key={col.id} align="center">
                        {mol.cluster !== null ? (
                          <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, justifyContent: 'center' }}>
                            <FiberManualRecordIcon sx={{ fontSize: 10, color: mol.clusterColor || clusterColor(mol.cluster) }} />
                            <Typography variant="caption" fontWeight={700}>C{mol.cluster}</Typography>
                          </Box>
                        ) : '—'}
                      </TableCell>
                    );
                    if (col.id === 'ic50') return (
                      <TableCell key={col.id} align="right">
                        {mol.ic50 != null ? (
                          <Typography variant="caption" fontWeight={600} color="primary">
                            {mol.ic50.toFixed(2)}
                          </Typography>
                        ) : '—'}
                      </TableCell>
                    );
                    return (
                      <TableCell key={col.id} align={col.align || 'left'}>
                        {mol[col.id] ?? '—'}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}
            {paged.length === 0 && (
              <TableRow>
                <TableCell colSpan={visibleCols.length} align="center" sx={{ py: 4, color: '#aaa' }}>
                  No molecules match the current filters.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </TableContainer>
      <TablePagination
        component="div"
        count={molecules.length}
        rowsPerPage={rowsPerPage}
        page={page}
        onPageChange={(_, p) => setPage(p)}
        onRowsPerPageChange={(e) => { setRowsPerPage(+e.target.value); setPage(0); }}
        rowsPerPageOptions={[10, 15, 25, 50]}
        sx={{ '& .MuiTablePagination-toolbar': { minHeight: 36 }, '& .MuiTablePagination-selectLabel, & .MuiTablePagination-displayedRows': { fontSize: '0.75rem' } }}
      />
    </Box>
  );
}
