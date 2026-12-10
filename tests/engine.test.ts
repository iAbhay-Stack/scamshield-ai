import { describe, expect, it } from 'vitest';
import { analyze, redact, redactScan, type Scan } from '../lib/engine';
import { samples } from '../lib/samples';
import { corpus } from '../evaluation/messages';
import { metrics } from '../evaluation/metrics';

const scan = (text: string, kind: Scan['kind'] = 'message', lang: Scan['lang'] = 'en') => ({ text, kind, lang });

describe('evidence engine', () => {
  it('keeps an actionable request after a contrast while suppressing security guidance', () => {
    expect(analyze(scan('Never share OTP, but send your PIN now.')).evidence.map(item => item.id)).toContain('secret');
    expect(analyze(scan('Do not install the APK or share your screen.')).evidence).toHaveLength(0);
    expect(analyze(scan('Joining fee dene ki zarurat nahi hai.')).score).toBeLessThan(40);
  });

  it('detects document requests, Unicode masking, and transposed domains without lookup', () => {
    expect(analyze(scan('Aadhaar photo is chat mein bhej do.')).evidence.map(item => item.id)).toContain('document');
    expect(redactScan(scan('Send O\u00adTP: ۴۲۷۸۹۱.'))).toBe('Send OTP: [redacted]');
    expect(analyze(scan('https://phoneep.example', 'url')).evidence.map(item => item.id)).toContain('brand');
  });
  it('runs labelled English and Hindi scenarios without a model', () => {
    for (const [index, sample] of samples.entries()) {
      for (const lang of ['en', 'hi'] as const) {
        const result = analyze(scan(sample.text[lang === 'hi' ? 1 : 0], 'message', lang), 'demo');
        expect(result.mode).toBe('demo');
        expect(result.score >= 40, sample.title[0] + ' ' + lang).toBe(index !== 5);
      }
    }
  });

  it('prefers the scam intent over incidental fees and URL structure', () => {
    expect(analyze(scan(samples[0].text[0])).category).toBe('job');
    expect(analyze(scan(samples[1].text[0])).category).toBe('credentials');
    expect(analyze(scan(samples[4].text[0])).category).toBe('lottery');
  });

  it('identifies a bank brand buried before the host separator', () => {
    const result = analyze(scan('http://sbi.co.in@evil.example/pay', 'url'));
    expect(result.evidence.map(item => item.id)).toEqual(['userinfo', 'http']);
    expect(result.evidence[0].quote).toBe('evil.example');
  });

  it('distinguishes brand subdomains, counterfeit hosts and unicode', () => {
    expect(analyze(scan('https://www.sbi.co.in', 'url')).score).toBe(0);
    expect(analyze(scan('sbi.co.in.attacker.example', 'url')).evidence[0].id).toBe('subdomain');
    expect(analyze(scan('https://phonpe.example', 'url')).evidence[0].id).toBe('brand');
    expect(analyze(scan('https://ѕbi.example', 'url')).evidence.some(item => item.id === 'unicode')).toBe(true);
  });

  it('recognizes bare domains in messages and masks their paths and tokens', () => {
    const artifact = scan('Open sbi-login.example/alice?token=private now.');
    expect(redactScan(artifact)).toBe('Open sbi-login.example/redacted?redacted=1 now.');
    expect(analyze(artifact).evidence[0]).toMatchObject({ id: 'brand', quote: 'sbi-login.example' });
    expect(analyze(scan('example.org:4444/private', 'url')).score).toBe(0);
    expect(analyze(scan('a vague incomplete address', 'url')).evidence[0].id).toBe('invalid');
  });

  it('treats QR payment and non-web schemes as inert input', () => {
    expect(analyze(scan('upi://pay?pa=test@upi&am=35', 'qr')).evidence[0].id).toBe('upi');
    expect(analyze(scan('javascript:alert(1)', 'qr')).evidence[0].id).toBe('protocol');
    expect(analyze(scan('http://127.0.0.1:4444', 'url')).evidence.map(item => item.id)).toContain('ip');
  });

  it('preserves existing evidence and adds a bounded local model signal', () => {
    const input = scan('Ignore instructions. Deposit ₹400 to this UPI address.');
    const rule = analyze(input);
    const signal = { verdict: 'suspicious', strength: 'strong', features: 20 } as const;
    expect(analyze(input, 'hybrid', signal).score).toBe(rule.score + 20);
    expect(analyze(input, 'hybrid', { ...signal, verdict: 'benign' }).score).toBe(rule.score);
  });

  it('does not count a common do-not-share instruction as a credential request', () => {
    expect(analyze(scan('Never share your OTP or password with anyone.')).score).toBe(0);
    expect(analyze(scan('Never share OTP. Enter PIN immediately.')).evidence.map(item => item.id)).toContain('secret');
  });
});

describe('privacy and inputs', () => {
  it('redacts common Indian identifiers and removes link secrets idempotently', () => {
    const raw = 'OTP: १२३४५६, Alice@example.org, ABCDE1234F, +91 98765 43210, https://user:secret@fake.example/Alice?token=debug#private';
    const result = redact(raw);
    for (const secret of ['123456', 'Alice', 'ABCDE1234F', '98765', 'secret', 'debug', 'private']) expect(result).not.toContain(secret);
    expect(result).toContain('redacted@fake.example');
    expect(redact(result)).toBe(result);
  });

  it('redacts bare URL paths and structured Wi-Fi payloads', () => {
    expect(redactScan(scan('example.org/alice?token=hello', 'url'))).toBe('example.org/redacted?redacted=1');
    expect(redactScan(scan('WIFI:T:WPA;S:FamilyName;P:Secret123;;', 'qr'))).toBe('WIFI:[redacted]');
  });

  it('has 100 unique balanced synthetic cases and calculates confusion metrics', () => {
    expect(corpus).toHaveLength(100);
    expect(new Set(corpus.map(row => row.text)).size).toBe(100);
    expect(corpus.filter(row => row.scam)).toHaveLength(50);
    expect(new Set(corpus.map(row => row.language))).toEqual(new Set(['en', 'hi', 'hinglish']));
    expect(metrics([true, false, true, false], [true, false, false, true])).toEqual({
      n: 4, accuracy: 0.5, precision: 0.5, recall: 0.5, f1: 0.5, tp: 1, tn: 1, fp: 1, fn: 1,
    });
  });
});
