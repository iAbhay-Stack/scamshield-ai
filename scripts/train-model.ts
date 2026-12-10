import { mkdir, writeFile } from 'node:fs/promises';
import { corpus } from '../evaluation/messages';
import { heldOut } from '../evaluation/held-out';
import { challenge } from '../evaluation/challenge';
import { redactScan } from '../lib/engine';
import { featureCounts, words, type Model } from '../lib/ml';
import { publicTraining } from '../evaluation/public-training';
import { trainingAdditions } from '../evaluation/training-additions';
import { submissionTest } from '../evaluation/submission-test';

const canonical = (text: string) => words(text).join(' ');
const shingles = (text: string) => {
  const chars = Array.from(text);
  return new Set(chars.slice(0, -2).map((_, index) => chars.slice(index, index + 3).join('')));
};
function jaccard(a: Set<string>, b: Set<string>) {
  const overlap = [...a].filter(value => b.has(value)).length;
  return overlap / (a.size + b.size - overlap || 1);
}
function signature(text: string) {
  const normalized = canonical(redactScan({ text, kind: 'message', lang: 'en' }));
  return { normalized, tokens: new Set(normalized.split(' ')), trigrams: shingles(normalized) };
}
function near(a: ReturnType<typeof signature>, b: ReturnType<typeof signature>) {
  return a.normalized === b.normalized || jaccard(a.tokens, b.tokens) >= .65 || jaccard(a.trigrams, b.trigrams) >= .8;
}

async function main() {
  const held = [...heldOut.map(row => row.text), ...submissionTest.map(row => row.text), ...challenge.flatMap(row => [row.scam, row.comparison])].map(signature);
  const accepted: ReturnType<typeof signature>[] = [];
  const counts: [Map<string, number>, Map<string, number>] = [new Map(), new Map()];
  const documentFrequency = new Map<string, number>();
  const documents = [0, 0];
  let blockedHoldout = 0;
  let blockedTraining = 0;
  let publicDocuments = 0;
  for (const row of [...corpus, ...trainingAdditions, ...publicTraining]) {
    const candidate = signature(row.text);
    if (held.some(value => near(candidate, value))) { blockedHoldout++; continue; }
    if (accepted.some(value => near(candidate, value))) { blockedTraining++; continue; }
    accepted.push(candidate);
    if ('sourceRow' in row) publicDocuments++;
    const label = row.scam ? 1 : 0;
    documents[label]++;
    const input = redactScan({ text: row.text, kind: 'message', lang: 'en' });
    for (const [feature, count] of featureCounts(input)) {
      counts[label].set(feature, (counts[label].get(feature) ?? 0) + count);
      documentFrequency.set(feature, (documentFrequency.get(feature) ?? 0) + 1);
    }
  }
  if (!documents.every(Boolean)) throw new Error('Training requires both classes');
  const vocab = [...documentFrequency].filter(([, count]) => count >= 2).map(([feature]) => feature).sort();
  const totals = counts.map(label => vocab.reduce((sum, feature) => sum + (label.get(feature) ?? 0), 0));
  const weights = Object.fromEntries(vocab.map(feature => {
    const smooth = (label: 0 | 1) => ((counts[label].get(feature) ?? 0) + 1) / (totals[label] + vocab.length);
    return [feature, Math.round(Math.log(smooth(1) / smooth(0)) * 10000) / 10000];
  }));
  const model: Model = { version: 1, prior: Math.log(documents[1] / documents[0]), weights };
  await mkdir('model', { recursive: true });
  await writeFile('model/scam-nb.json', JSON.stringify(model) + '\n');
  const metadata = { documents, publicDocuments, syntheticDocuments: accepted.length - publicDocuments, vocabulary: vocab.length, blockedHoldout, blockedTraining, holdoutCasesChecked: held.length };
  await writeFile('model/training.json', JSON.stringify(metadata, null, 2) + '\n');
  console.log(JSON.stringify(metadata));
}

main().catch(error => { console.error(error.message); process.exitCode = 1; });
