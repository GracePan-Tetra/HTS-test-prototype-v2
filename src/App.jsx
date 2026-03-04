import React from 'react';
import { ThemeProvider, CssBaseline } from '@mui/material';
import { AppProvider } from './context/AppContext';
import { theme } from './theme';
import MainLayout from './components/MainLayout';

export default function App() {
  return (
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <AppProvider>
        <MainLayout />
      </AppProvider>
    </ThemeProvider>
  );
}
