export type Model = { version: number; prior: number; weights: Record<string, number> };
export type LocalSignal = {
  verdict: 'suspicious' | 'benign' | 'uncertain';
  strength: 'strong' | 'moderate' | 'weak';
  features: number;
};

export const words = (text: string) => text.normalize('NFKC').toLowerCase()
  .replace(/\[redacted\]/gi, ' ').replace(/\p{N}+/gu, ' ')
  .match(/[\p{L}\p{M}]+/gu) ?? [];

export function featureCounts(text: string) {
  const result = new Map<string, number>();
  const add = (key: string) => result.set(key, Math.min(3, (result.get(key) ?? 0) + 1));
  const tokens = words(text).slice(0, 300);
  tokens.forEach((token, index) => {
    add('w:' + token);
    if (index > 0) add(`b:${tokens[index - 1]} ${token}`);
    const chars = Array.from('^' + token + '$').slice(0, 64);
    for (const length of [3, 4]) {
      for (let at = 0; at + length <= chars.length; at++) add('c:' + chars.slice(at, at + length).join(''));
    }
  });
  return result;
}

export type Thresholds = { abstain: number; strong: number };
export const defaultThresholds: Thresholds = { abstain: .38, strong: 1.25 };

export function classify(text: string, model: Model, thresholds: Thresholds = defaultThresholds): LocalSignal {
  let evidence = 0;
  let features = 0;
  let knownWords = 0;
  let count = 0;
  for (const [feature, frequency] of featureCounts(text)) {
    if (!Object.hasOwn(model.weights, feature)) continue;
    const weight = feature.startsWith('c:') ? .3 : 1;
    evidence += model.weights[feature] * frequency * weight;
    count += frequency * weight;
    features++;
    if (feature.startsWith('w:')) knownWords++;
  }
  // A length-normalized log-evidence margin, not a calibrated probability.
  const margin = (model.prior + evidence) / Math.sqrt(Math.max(1, count));
  if (features < 7 || knownWords < 2 || Math.abs(margin) < thresholds.abstain) {
    return { verdict: 'uncertain', strength: 'weak', features };
  }
  return { verdict: margin > 0 ? 'suspicious' : 'benign', strength: Math.abs(margin) >= thresholds.strong ? 'strong' : 'moderate', features };
}
