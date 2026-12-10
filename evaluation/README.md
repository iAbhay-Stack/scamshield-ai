# Local detection benchmark

## Sources and separation

- The training pool contains 112 authored synthetic English, Hindi and Hinglish messages and 17 curated non-identifying `ham` rows from Almeida and Hidalgo’s *SMS Spam Collection* (2011). This release adds 12 synthetic entries and retains the existing licensed subset. The historical ordinary-English SMS corpus supplies negative examples. [UCI dataset and licence](https://archive.ics.uci.edu/dataset/228/sms%2Bspam%2Bcollection) · [Dataset DOI](https://doi.org/10.24432/C5CC84)
- The public subset records source row numbers. The mirrored source file used for selection had SHA-256 `7d039a24a6083ed9ef0f806ebad56bbb976e3aeb8de05669173bfdc4996c239d`. [Source mirror](https://github.com/veermshah/cs6350-sms-spam-dataset)
- The previous 36-message holdout became validation data once its error cases were inspected. The new test is a separate set of 36 synthetic messages, balanced by class and language, frozen before candidate tuning. No candidate was scored on it before selection. It was authored in the same project and shares scam categories and some phrasing with development examples.
- The trainer checks training signatures against validation, the 24-case challenge and the new test. It rejects normalized exact matches and likely near duplicates using token and character-trigram Jaccard cutoffs of 0.65 and 0.80. This does not rule out semantic overlap. Training retained 111 synthetic and 17 public rows (73 legitimate, 55 suspicious), excluded one evaluation overlap, and learned 2,274 features.

## Reproduce

Run `npm run train`, then `npm run tune` to reproduce the checked-in model and threshold selection. The nine-pair grid ranked validation F1 under a budget of one false positive. It selected the existing thresholds (abstention 0.38 and strong margin 1.25). The selected candidate scored 36/36 on validation. Because error analysis influenced the rules, validation is development evidence.

Run `npm run evaluate` to score the frozen test, or add `-- --validation` for the older dataset. To reproduce the paired result, extract the [baseline archive](snapshots/scamshield-baseline.zip) and run `npm run evaluate -- --baseline <extracted>/source/lib/local-analysis.ts`. Add `--publish` only when updating measured dashboard data. The threshold is score ≥ 40. Model abstentions count as negative in ML-only evaluation. Use `npm run evaluate:challenge` for the matched rules challenge.

Baseline archive SHA-256 `b1efa10ab8dc3988539350b4ea9f79db99c772ff3d29a5e7c56c86e3207113b4`. Test source SHA-256 at freeze `78a4e57884d09786fc96e7857c068d9db61b8d3c0a4f2f1e4303bbc216fdd103`.

The small, locally authored holdout cannot establish real-world fraud detection accuracy. The public rows are historical ordinary English SMS examples. The corpus is weakly representative of current multilingual scams, and it does not measure OCR, QR reliability or link reputation.

## Measured results

| Mode | Accuracy | Precision | Recall | F1 | Median ms | p95 ms |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Archived hybrid | 80.6% | 76.2% | 88.9% | 82.1% | 0.078 | 0.159 |
| Rules | 100% | 100% | 100% | 100% | 0.040 | 0.090 |
| Local ML | 77.8% | 72.7% | 88.9% | 80.0% | 0.064 | 0.130 |
| Hybrid | 97.2% | 94.7% | 100% | 97.3% | 0.095 | 0.157 |

| Mode | True positives | False negatives | False positives | True negatives |
| --- | ---: | ---: | ---: | ---: |
| Archived hybrid | 16 | 2 | 5 | 13 |
| Rules | 18 | 0 | 0 | 18 |
| Local ML | 16 | 2 | 6 | 12 |
| Hybrid | 18 | 0 | 1 | 17 |

The revised rules performed best on this small test. Hybrid added one false positive and recovered no additional cases relative to the revised rules. The original reported hybrid accuracy of 86.1% and p95 of 0.583 ms came from the previous corpus and timing session. The paired archive run above is the comparison on the same test and host.

Warm timing used Node.js 26.14.0 on Windows x64 and 1,800 measured inferences per mode. Values include text preparation and analysis but exclude OCR, decoding, rendering, startup and asset downloads. Similar p95 values should not be interpreted as a performance improvement. The [measured JSON](submission-results.json) supplies the dashboard.
