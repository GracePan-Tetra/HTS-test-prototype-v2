import React, { createContext, useContext, useReducer, useCallback } from 'react';
import { v4 as uuidv4 } from 'uuid';
import { generateMockMolecules, PROGRAMS_LIST, ASSAY_IDS_LIST } from '../data/mockData';

const AppContext = createContext(null);

function createTable(name, molecules, sourceTableId = null) {
  return {
    id: uuidv4(),
    name,
    sourceTableId,
    molecules,                  // all molecules for this table
    potencyThreshold: 50,
    selectedDose: '10µM',
    clusterResult: null,
    selectedCluster: null,
    selectedForPromotion: false,
    createdAt: Date.now(),
  };
}

// Derived: apply threshold filter
export function getFilteredMolecules(table) {
  const dose = table.selectedDose;
  return table.molecules.filter(m => {
    const val = m.doses?.[dose] ?? m.percentInhibition;
    return val >= table.potencyThreshold;
  });
}

const initialState = {
  program: PROGRAMS_LIST[0],
  assayId: ASSAY_IDS_LIST[0],
  currentStep: 0,
  steps: { 0: { tables: [] }, 1: { tables: [] }, 2: { tables: [] } },
  snackbar: null,
};

function reducer(state, action) {
  switch (action.type) {

    case 'SET_PROGRAM': return { ...state, program: action.payload };
    case 'SET_ASSAY': return { ...state, assayId: action.payload };
    case 'SET_STEP': return { ...state, currentStep: action.payload };
    case 'SHOW_SNACK': return { ...state, snackbar: action.payload };
    case 'HIDE_SNACK': return { ...state, snackbar: null };

    case 'CREATE_TABLE': {
      const molecules = generateMockMolecules(250, Math.floor(Math.random() * 9999));
      const table = createTable(action.payload.name, molecules);
      return {
        ...state,
        steps: {
          ...state.steps,
          [state.currentStep]: {
            tables: [...state.steps[state.currentStep].tables, table],
          },
        },
      };
    }

    case 'DELETE_TABLE': {
      const { step, tableId } = action.payload;
      return {
        ...state,
        steps: {
          ...state.steps,
          [step]: { tables: state.steps[step].tables.filter(t => t.id !== tableId) },
        },
      };
    }

    case 'UPDATE_TABLE': {
      const { step, tableId, updates } = action.payload;
      return {
        ...state,
        steps: {
          ...state.steps,
          [step]: {
            tables: state.steps[step].tables.map(t =>
              t.id === tableId ? { ...t, ...updates } : t
            ),
          },
        },
      };
    }

    case 'TOGGLE_PROMOTION': {
      const { tableId } = action.payload;
      const step = state.currentStep;
      return {
        ...state,
        steps: {
          ...state.steps,
          [step]: {
            tables: state.steps[step].tables.map(t =>
              t.id === tableId ? { ...t, selectedForPromotion: !t.selectedForPromotion } : t
            ),
          },
        },
      };
    }

    case 'PROMOTE_TABLES': {
      const step = state.currentStep;
      const nextStep = step + 1;
      if (nextStep > 2) return state;

      const stepLabel = ['Primary Screen', 'HIT Confirm'][step];
      const promoted = state.steps[step].tables
        .filter(t => t.selectedForPromotion)
        .map(t => {
          const filtered = getFilteredMolecules(t);
          return createTable(`${t.name} [from ${stepLabel}]`, filtered, t.id);
        });

      if (promoted.length === 0) return state;

      return {
        ...state,
        currentStep: nextStep,
        steps: {
          ...state.steps,
          [nextStep]: { tables: [...state.steps[nextStep].tables, ...promoted] },
        },
        snackbar: { message: `${promoted.length} table(s) promoted to Step ${nextStep + 1}`, severity: 'success' },
      };
    }

    default: return state;
  }
}

export function AppProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState);

  const createTable_ = useCallback((name) => dispatch({ type: 'CREATE_TABLE', payload: { name } }), []);
  const deleteTable = useCallback((step, tableId) => dispatch({ type: 'DELETE_TABLE', payload: { step, tableId } }), []);
  const updateTable = useCallback((step, tableId, updates) => dispatch({ type: 'UPDATE_TABLE', payload: { step, tableId, updates } }), []);
  const togglePromotion = useCallback((tableId) => dispatch({ type: 'TOGGLE_PROMOTION', payload: { tableId } }), []);
  const promoteTables = useCallback(() => dispatch({ type: 'PROMOTE_TABLES' }), []);

  return (
    <AppContext.Provider value={{ state, dispatch, createTable: createTable_, deleteTable, updateTable, togglePromotion, promoteTables }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() { return useContext(AppContext); }
