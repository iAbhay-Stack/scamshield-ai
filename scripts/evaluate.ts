import { performance } from 'node:perf_hooks';
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { heldOut } from '../evaluation/held-out';
import { submissionTest } from '../evaluation/submission-test';
import { metrics } from '../evaluation/metrics';
import { analyzeLocal } from '../lib/local-analysis';
import type { Mode, Scan } from '../lib/engine';

const validation = process.argv.includes('--validation');
const data = validation ? heldOut : submissionTest;
const cases: Scan[] = data.map(({ language, text }) => ({ lang: language === 'hi' ? 'hi' : 'en', kind: 'message', text }));
const labels = data.map(row => row.scam);
const repetitions = 50;
function evaluate(run: typeof analyzeLocal, mode: Exclude<Mode, 'demo'>) {
  const results = cases.map(scan => run(scan, mode));
  const predictions = results.map(row => row.score >= 40);
  const result = metrics(labels, predictions);
  const timings: number[] = [];
  for (let repeat = 0; repeat < repetitions; repeat++) for (const scan of cases) {
    const start = performance.now();
    run(scan, mode);
    timings.push(performance.now() - start);
  }
  timings.sort((a, b) => a - b);
  const percentile = (value: number) => timings[Math.ceil(timings.length * value) - 1];
  return {
    ...result,
    confusionMatrix: [[result.tp, result.fn], [result.fp, result.tn]],
    uncertainML: results.filter(row => row.ml?.verdict === 'uncertain').length,
    latencyMs: { p50: percentile(.5), p95: percentile(.95), mean: timings.reduce((a, b) => a + b, 0) / timings.length, samples: timings.length },
  };
}
async function main() {
  const baselineOption = process.argv.indexOf('--baseline');
  const baselineFile = baselineOption >= 0 ? process.argv[baselineOption + 1] : undefined;
  if (baselineOption >= 0 && !baselineFile) throw new Error('--baseline requires a path to the archived local-analysis.ts');
  const baseline = baselineFile ? (await import(pathToFileURL(resolve(baselineFile)).href)).analyzeLocal as typeof analyzeLocal : undefined;
  const report = {
    dataset: validation ? 'Historical validation' : 'Frozen submission test', size: cases.length, threshold: 40,
    environment: { node: process.version, platform: process.platform, architecture: process.arch },
    confusionMatrixOrder: 'rows actual [scam, legitimate]; columns predicted [scam, legitimate]',
    baseline: baseline ? evaluate(baseline, 'hybrid') : null,
    results: { rules: evaluate(analyzeLocal, 'rules'), ml: evaluate(analyzeLocal, 'ml'), hybrid: evaluate(analyzeLocal, 'hybrid') },
  };
  const serialized = JSON.stringify(report, null, 2) + '\n';
  if (process.argv.includes('--publish')) {
    if (validation || !baseline) throw new Error('Publishing requires the submission test with an archived comparison');
    writeFileSync('evaluation/submission-results.json', serialized);
  }
  console.log(serialized);
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
