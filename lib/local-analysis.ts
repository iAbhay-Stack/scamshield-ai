import model from '../model/scam-nb.json';
import thresholds from '../model/thresholds.json';
import { analyze, redactScan, type Mode, type Scan } from './engine';
import { classify } from './ml';

export function analyzeLocal(scan: Scan, mode: Mode = 'hybrid') {
  const supported = scan.kind === 'message' || scan.kind === 'screenshot';
  if (!supported && mode === 'ml') return analyze(scan);
  if (mode === 'rules') return analyze(scan);
  if (!supported) return analyze(scan, mode === 'demo' ? 'demo' : 'rules');
  return analyze(scan, mode, classify(redactScan(scan), model, thresholds));
}
