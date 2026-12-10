const brands = [
  ['sbi', 'sbi.co.in', 'bank.sbi', 'onlinesbi.sbi', 'onlinesbi.com'],
  ['hdfc', 'hdfcbank.com'], ['icici', 'icicibank.com'], ['paytm', 'paytm.com'],
  ['phonepe', 'phonepe.com'], ['uidai', 'uidai.gov.in'],
];

export function levenshtein(a: string, b: string) {
  let row = Array.from({ length: b.length + 1 }, (_, index) => index);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + Number(a[i - 1] !== b[j - 1]));
    }
    row = next;
  }
  return row[b.length];
}

export function domainSignals(host: string) {
  const trusted = (domain: string) => host === domain || host.endsWith('.' + domain);
  const labels = host.split('.');
  const suffix = ['co.in', 'org.in', 'gov.in', 'co.uk', 'com.au'].includes(labels.slice(-2).join('.')) ? 2 : 1;
  const ownerLabel = labels.at(-1 - suffix) ?? '';
  const prefix = labels.slice(0, -1 - suffix).join('.');
  const normalized = host.replace(/[015]/g, character => ({ '0': 'o', '1': 'i', '5': 's' })[character]!);
  let suspiciousSubdomain = false;
  let lookalike = false;
  for (const [brand, ...domains] of brands) {
    if (domains.some(trusted)) continue;
    if (domains.some(domain => ('.' + prefix + '.').includes('.' + domain + '.'))) suspiciousSubdomain = true;
    if (normalized.includes(brand)) { lookalike = true; continue; }
    const candidates = [brand, ...domains.map(domain => domain.split('.')[0])];
    if (candidates.some(candidate => candidate.length >= 5 && (Math.abs(candidate.length - ownerLabel.length) <= 1 && levenshtein(candidate, ownerLabel) === 1
      || candidate.length === ownerLabel.length && [...candidate].some((char, i) => char !== ownerLabel[i] && candidate.slice(0, i) + candidate[i + 1] + char + candidate.slice(i + 2) === ownerLabel)))) lookalike = true;
  }
  return { suspiciousSubdomain, lookalike };
}
