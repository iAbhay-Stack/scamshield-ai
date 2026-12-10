import type { SourceRange } from './engine';

export function traceSource(text: string, sources: SourceRange[]) {
  const ordered = sources
    .filter(({ start, end }) => Number.isInteger(start) && Number.isInteger(end) && start >= 0 && start < end && end <= text.length)
    .sort((a, b) => a.start - b.start);
  const merged: SourceRange[] = [];
  for (const source of ordered) {
    const previous = merged.at(-1);
    if (previous && previous.end >= source.start) previous.end = Math.max(previous.end, source.end);
    else merged.push({ ...source });
  }
  const segments: { start: number; text: string; highlighted: boolean }[] = [];
  let cursor = 0;
  for (const { start, end } of merged) {
    if (cursor < start) segments.push({ start: cursor, text: text.slice(cursor, start), highlighted: false });
    segments.push({ start, text: text.slice(start, end), highlighted: true });
    cursor = end;
  }
  if (cursor < text.length) segments.push({ start: cursor, text: text.slice(cursor), highlighted: false });
  return segments;
}
