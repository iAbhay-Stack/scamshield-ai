import { analyze, type Scan } from '../lib/engine';
import { analyzeLocal } from '../lib/local-analysis';
import { classify, featureCounts } from '../lib/ml';
import model from '../model/scam-nb.json';
import { attackTimeline, safetyReport } from '../lib/safety';
import { heldOut } from '../evaluation/held-out';
import { corpus } from '../evaluation/messages';
import { expect, it } from 'vitest';

const scan = (text: string): Scan => ({ text, kind: 'message', lang: 'en' });

it('gives KYC, urgency and a secret request an ordered, hypothetical progression', () => {
  const result = analyze(scan('Your KYC has expired. Send your OTP immediately.'));
  const stages = attackTimeline(result, 'en');
  expect(stages.map(stage => stage.title)).toEqual(['Impersonation', 'Pressure or persuasion', 'Credential theft', 'Financial harm']);
  expect(stages[3].consequence).toContain('could');
  expect(stages.every(stage => stage.signals.length > 0 && stage.prevention)).toBe(true);
});

it('omits unsupported stages and skips the timeline for a clean result', () => {
  expect(attackTimeline(analyze(scan('The library closes at six.')), 'en')).toEqual([]);
  expect(attackTimeline(analyze({ text: 'upi://pay?pa=training@invalid', kind: 'qr', lang: 'en' }), 'en')
    .map(stage => stage.title)).toEqual(['Financial harm']);
});

it('extracts Devanagari words and character features, and abstains on unknown text', () => {
  const features = featureCounts('अपना ओटीपी दर्ज करें');
  expect(features.has('w:ओटीपी')).toBe(true);
  expect([...features.keys()].some(key => key.startsWith('c:'))).toBe(true);
  expect(classify('🛡️', model)).toMatchObject({ verdict: 'uncertain', features: 0 });
});

it('separates local methods and suppresses false-positive ML signals in warnings', () => {
  const input = scan('Never share your OTP or password with anyone.');
  const signal = { verdict: 'suspicious', strength: 'strong', features: 20 } as const;
  expect(analyze(input, 'hybrid', signal)).toMatchObject({ mode: 'hybrid', mlSuppressed: true, score: 0 });
  expect(analyze(input, 'ml', signal)).toMatchObject({ mode: 'ml', mlSuppressed: false, score: 55 });
  expect(analyzeLocal(scan('Send your OTP immediately.'), 'rules').ml).toBeUndefined();
});

it('keeps artifact excerpts and injected labels out of both export languages', () => {
  const sensitive = 'Sample Name private@example.invalid 9123456789';
  const input = scan('Please send your OTP: 427891.');
  const result = analyze(input);
  result.action = sensitive;
  result.limitation = sensitive;
  result.evidence[0] = { ...result.evidence[0], title: sensitive, quote: sensitive, detail: sensitive };
  result.evidence.push({ ...result.evidence[0], id: '__proto__' });
  for (const lang of ['en', 'hi'] as const) {
    const report = safetyReport(result, lang);
    expect(report).toContain(String(result.score));
    for (const token of ['427891', 'private@example.invalid', 'Sample Name', '9123456789', 'send your OTP']) expect(report).not.toContain(token);
  }
  expect(safetyReport(result, 'en')).toContain('Request for a secret code');
  expect(safetyReport(result, 'hi')).toContain('गुप्त कोड की माँग');
});

it('keeps the 36 held-out cases separate and balanced', () => {
  expect(heldOut).toHaveLength(36);
  expect(new Set([...corpus, ...heldOut].map(row => row.text)).size).toBe(corpus.length + heldOut.length);
  for (const language of ['en', 'hi', 'hinglish']) {
    const group = heldOut.filter(row => row.language === language);
    expect(group.filter(row => row.scam)).toHaveLength(6);
    expect(group.filter(row => !row.scam)).toHaveLength(6);
  }
});
