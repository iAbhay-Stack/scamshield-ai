import { expect, it } from 'vitest';
import { analyze, redactScan, type Scan } from '../lib/engine';
import { traceSource } from '../lib/source-trace';
import { challenge } from '../evaluation/challenge';

it('highlights the actual request after a safety notice without leaking the OTP', () => {
  const scan: Scan = { kind: 'message', lang: 'en', text: 'Never share OTP. Share OTP: 427891 immediately.' };
  const result = analyze(scan);
  const text = redactScan(scan);
  const segments = traceSource(text, result.evidence.map(item => item.source));
  expect(segments.filter(row => row.highlighted).map(row => row.text)).toEqual(['Share OTP', 'immediately']);
  expect(segments.map(row => row.text).join('')).toBe(text);
  expect(text).not.toContain('427891');
});

it('merges overlapping highlights and rejects ranges outside the source', () => {
  expect(traceSource('0123456789', [{ start: 4, end: 8 }, { start: 1, end: 6 }, { start: 9, end: 11 }])).toEqual([
    { start: 0, text: '0', highlighted: false },
    { start: 1, text: '1234567', highlighted: true },
    { start: 8, text: '89', highlighted: false },
  ]);
});

it('preserves an obfuscated URL in the visible evidence and redacts its token', () => {
  const scan: Scan = { kind: 'message', lang: 'en', text: 'See hxxps://sbi-renew[.]example/secret?key=private' };
  const result = analyze(scan);
  expect(result.evidence.map(item => item.id)).toEqual(['brand', 'obfuscated']);
  expect(analyze({ ...scan, text: 'Open sbi.co.in.account-check.invalidtld now' }).evidence[0].quote).toBe('sbi.co.in.account-check.invalidtld');
  const text = redactScan(scan);
  const { start, end } = result.evidence[0].source;
  expect(text.slice(start, end)).toBe('hxxps://sbi-renew[.]example/redacted?redacted=1');
});

it('masks email aliases and malformed URL content before display', () => {
  expect(redactScan({ kind: 'message', lang: 'en', text: 'Email alice+case@www.example.com' })).toBe('Email [redacted]');
  expect(redactScan({ kind: 'url', lang: 'en', text: 'PrivateIdentifier' })).toBe('[invalid address]');
});

it.each(challenge)('distinguishes the matched challenge case $id', ({ kind, lang, scam, comparison }) => {
  expect(analyze({ kind, lang, text: scam }).score).toBeGreaterThanOrEqual(40);
  expect(analyze({ kind, lang, text: comparison }).score).toBeLessThan(40);
});
