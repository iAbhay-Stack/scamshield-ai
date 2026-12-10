import { writeFileSync } from 'node:fs';
import model from '../model/scam-nb.json';
import { heldOut } from '../evaluation/held-out';
import { metrics } from '../evaluation/metrics';
import { analyze, redactScan, type Scan } from '../lib/engine';
import { classify, type Thresholds } from '../lib/ml';

const scans: Scan[] = heldOut.map(row => ({ text: row.text, lang: row.language === 'hi' ? 'hi' : 'en', kind: 'message' }));
const options: Thresholds[] = [.38, .55, .7].flatMap(abstain => [.95, 1.25, 1.5].map(strong => ({ abstain, strong })));
const candidates = options.map(thresholds => ({
  thresholds,
  ...metrics(heldOut.map(row => row.scam), scans.map(scan => analyze(scan, 'hybrid', classify(redactScan(scan), model, thresholds)).score >= 40)),
}));
// Preserve the validation baseline's false-positive budget. Break ties toward
// the existing thresholds before looking at any submission test predictions.
const qualified = candidates.filter(row => row.fp <= 1)
  .sort((a, b) => b.f1 - a.f1 || a.fp - b.fp ||
    (Math.abs(a.thresholds.abstain - .38) + Math.abs(a.thresholds.strong - 1.25)) -
    (Math.abs(b.thresholds.abstain - .38) + Math.abs(b.thresholds.strong - 1.25)));
if (!qualified.length) throw new Error('No candidate met the validation false-positive budget');
const selected = qualified[0];
writeFileSync('model/thresholds.json', JSON.stringify(selected.thresholds, null, 2) + '\n');
writeFileSync('evaluation/validation-tuning.json', JSON.stringify({ candidates, selected }, null, 2) + '\n');
console.log(JSON.stringify(selected));
