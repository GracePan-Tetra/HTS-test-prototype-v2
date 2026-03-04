import { v4 as uuidv4 } from 'uuid';

const SMILES_POOL = [
  'CC(=O)Oc1ccccc1C(=O)O','CC12CCC3C(C1CCC2O)CCC4=CC(=O)CCC34C',
  'c1ccc2c(c1)ccc(=O)o2','CC(C)Cc1ccc(cc1)C(C)C(=O)O',
  'OC(=O)c1ccccc1O','CC(=O)c1ccc(cc1)O',
  'CC(C)(C)NCC(O)c1ccc(O)c(CO)c1','CN1C2CCC1CC(OC(=O)C(CO)c3ccccc3)C2',
  'c1ccc2nc3ccccc3nc2c1','CC1=C(C(=O)Nc2ccccc2)c2ccccc2N1',
  'O=c1[nH]c2ccccc2n1Cc1ccccc1','CC(=O)Nc1ccc(O)cc1',
  'c1cnc2ccccc2n1','CC1CCCCC1NC(=O)c1ccncc1',
  'O=C(O)c1cccc(c1)C(=O)O','Cc1ccc(cc1)S(=O)(=O)N',
  'CCOc1ccc(cc1)NC(=O)c1ccncc1','CC(=O)Nc1nnc(s1)S(=O)(=O)N',
  'OC(=O)CC(O)(CC(=O)O)C(=O)O','c1ccc(cc1)C2CCCC2',
  'CC(=O)NCC1CN(c2cc(F)ccc2F)C(=O)O1','CC(C)c1ccc(cc1)C(C)NC(=O)c1ccc(cc1)Cl',
  'O=C1CCCN1Cc1ccc2ccccc2c1','Cc1nc(NC(=O)c2ccc(cc2)Cl)sc1C(=O)N',
  'CC1(C)OCC(=O)N1c1ccc(cc1)S(=O)(=O)N','FC(F)(F)c1ccc(cc1)NC(=O)c1cccc2ccccc12',
  'O=C(Nc1ccc(F)cc1)c1cccc2ccccc12','CC(=O)Nc1ccc(cc1)S(=O)(=O)Nc1ccccn1',
  'Clc1ccc2c(c1)CC(=O)N2Cc1ccccc1','O=C(O)c1ccc(cc1)NC(=O)c1ccco1',
];

const SUPPLIERS = ['Enamine', 'Chembridge', 'Sigma-Aldrich', 'Combi-Blocks', 'AstaTech', 'Matrix Scientific'];
export const PROGRAMS_LIST = ['PROG-Alpha', 'PROG-Beta', 'PROG-Gamma'];
export const ASSAY_IDS_LIST = ['ASSAY-001', 'ASSAY-002', 'ASSAY-003', 'ASSAY-004'];
export const DOSE_OPTIONS = ['1µM', '10µM', '100µM'];

// Known PAINS structural patterns (simplified labels)
const PAINS_PATTERNS = [
  'Quinone', 'Rhodanine', 'Catechol', 'Aldehyde', 'Michael_acceptor',
  'Thiol_reactive', 'Imine', 'Redox_active',
];

function gaussianRandom(mean, std) {
  let u = 0, v = 0;
  while (u === 0) u = Math.random();
  while (v === 0) v = Math.random();
  return mean + std * Math.sqrt(-2.0 * Math.log(u)) * Math.cos(2.0 * Math.PI * v);
}

export function generateMockMolecules(count = 250, seed = 42) {
  const rng = mulberry32(seed);
  return Array.from({ length: count }, (_, i) => {
    const r = () => rng();
    const painsFlag = r() < 0.12;
    const baseInhibition = gaussianRandom(48, 28);
    const inhibition = Math.min(100, Math.max(-5, baseInhibition));
    const mw = 150 + r() * 400;
    const cLogP = gaussianRandom(2.5, 1.8);
    const dose1 = Math.min(100, Math.max(0, inhibition * (0.45 + r() * 0.15)));
    const dose10 = Math.min(100, Math.max(0, inhibition * (0.85 + r() * 0.15)));
    const dose100 = Math.min(100, Math.max(0, inhibition * (1.25 + r() * 0.15)));

    return {
      id: uuidv4(),
      sampleId: `CPD-${String(i + 1).padStart(5, '0')}`,
      smiles: SMILES_POOL[i % SMILES_POOL.length],
      percentInhibition: parseFloat(inhibition.toFixed(1)),
      mw: parseFloat(mw.toFixed(2)),
      cLogP: parseFloat(Math.max(-3, Math.min(8, cLogP)).toFixed(2)),
      hbd: Math.floor(r() * 5),
      hba: Math.floor(r() * 10),
      tpsa: parseFloat((20 + r() * 120).toFixed(1)),
      supplier: SUPPLIERS[Math.floor(r() * SUPPLIERS.length)],
      painsFlag,
      painsPattern: painsFlag ? PAINS_PATTERNS[Math.floor(r() * PAINS_PATTERNS.length)] : null,
      cluster: null,
      clusterColor: null,
      umapX: null,
      umapY: null,
      ic50: null,
      doses: {
        '1µM': parseFloat(dose1.toFixed(1)),
        '10µM': parseFloat(dose10.toFixed(1)),
        '100µM': parseFloat(dose100.toFixed(1)),
      },
    };
  });
}

// Seeded random (Mulberry32) for reproducibility
function mulberry32(seed) {
  let s = seed;
  return function () {
    s |= 0; s = s + 0x6D2B79F5 | 0;
    let t = Math.imul(s ^ s >>> 15, 1 | s);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}

export function buildHistogramBins(molecules, dose = '10µM', bins = 20) {
  const values = molecules.map(m => m.doses[dose] ?? m.percentInhibition);
  const step = 100 / bins;
  const result = Array.from({ length: bins }, (_, i) => ({
    range: `${Math.round(i * step)}-${Math.round((i + 1) * step)}`,
    min: i * step,
    max: (i + 1) * step,
    count: 0,
  }));
  values.forEach(v => {
    const idx = Math.min(bins - 1, Math.floor(v / step));
    if (idx >= 0) result[idx].count++;
  });
  return result;
}
