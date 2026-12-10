import { challenge } from '../evaluation/challenge';
import { metrics } from '../evaluation/metrics';
import { analyze } from '../lib/engine';

const rows = challenge.flatMap(({ id, kind, lang, scam, comparison }) => [
  { id, label: true, ...analyze({ kind, lang, text: scam }) },
  { id, label: false, ...analyze({ kind, lang, text: comparison }) },
]);
const errors = rows.filter(row => row.label !== (row.score >= 40));
console.log(JSON.stringify({
  dataset: 'Matched synthetic cases, including decoded QR and screenshot text',
  results: metrics(rows.map(row => row.label), rows.map(row => row.score >= 40)),
  pairsBothCorrect: challenge.length - new Set(errors.map(row => row.id)).size,
  errors: errors.map(({ id, label, score }) => ({ id, expected: label ? 'warning' : 'low', score })),
}, null, 2));
