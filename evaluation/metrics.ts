export function metrics(labels: boolean[], predictions: boolean[]) {
  if (!labels.length || labels.length !== predictions.length) throw new Error('A prediction is required for every label');
  let tp = 0, tn = 0, fp = 0, fn = 0;
  labels.forEach((label, index) => {
    if (predictions[index]) { if (label) tp++; else fp++; }
    else if (label) fn++;
    else tn++;
  });
  const precision = tp / (tp + fp || 1);
  const recall = tp / (tp + fn || 1);
  return { n: labels.length, accuracy: (tp + tn) / labels.length, precision, recall, f1: 2 * precision * recall / (precision + recall || 1), tp, tn, fp, fn };
}
