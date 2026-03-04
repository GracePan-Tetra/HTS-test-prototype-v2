import { createTheme } from '@mui/material/styles';

export const theme = createTheme({
  palette: {
    primary: { main: '#1565C0' },
    secondary: { main: '#00897B' },
    background: { default: '#F0F2F5', paper: '#FFFFFF' },
    success: { main: '#2E7D32', light: '#E8F5E9' },
    warning: { main: '#E65100', light: '#FFF3E0' },
    error: { main: '#C62828', light: '#FFEBEE' },
  },
  typography: {
    fontFamily: '"Inter", "Roboto", "Helvetica", "Arial", sans-serif',
    h6: { fontWeight: 600 },
    subtitle2: { fontWeight: 600, color: '#555' },
  },
  components: {
    MuiTableCell: {
      styleOverrides: {
        head: { fontWeight: 700, backgroundColor: '#EEF2F7', fontSize: '0.78rem' },
        body: { fontSize: '0.82rem', padding: '6px 12px' },
      },
    },
    MuiTableRow: {
      styleOverrides: {
        root: {
          '&:hover': { backgroundColor: '#F5F8FF' },
        },
      },
    },
    MuiChip: { styleOverrides: { root: { fontWeight: 600 } } },
    MuiCard: {
      styleOverrides: {
        root: { borderRadius: 10, boxShadow: '0 2px 12px rgba(0,0,0,0.08)' },
      },
    },
    MuiButton: {
      styleOverrides: {
        root: { textTransform: 'none', fontWeight: 600, borderRadius: 8 },
      },
    },
  },
});
