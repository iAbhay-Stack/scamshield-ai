# Evidence index

| Evidence | Source |
| --- | --- |
| Lifecycle narrative and rubric | [Codex Evidence Pack](../CODEX_EVIDENCE_PACK.md) |
| Exact prompt excerpts and observed output | [Session excerpts](session-excerpts.md) |
| Historical model and effort by stage, including redacted metadata | [Model history](model-history.md) |
| Test counts, browser validation, privacy, offline and deployment | [Verification record](verification.md) |
| Dataset attribution, methodology and confusion matrices | [Evaluation record](../evaluation/README.md) |
| Actual measured benchmark values | [Submission results](../evaluation/submission-results.json) |
| Public automation records | [GitHub Actions CI](https://github.com/iAbhay-Stack/scamshield-ai/actions/workflows/ci.yml) |

## Production screenshots

Captured by Codex from the public Vercel deployment in Edge at a 1440 × 1000 viewport. The displayed inputs are built-in synthetic examples. The same image files appear in the main README.

![ScamShield landing page and scanner tabs](../docs/screenshots/dashboard.png)

![Synthetic job offer risk assessment, evidence and safety guidance](../docs/screenshots/synthetic-job-scan.png)

## Additions the owner can supply

- Demo video URL for the [README](../README.md#demo-video).
- Contemporaneous rationale for choosing the model and effort, if available. The [local rollout audit](model-history.md) already verifies the recorded settings for the mapped turns.
- Original session screenshots or a shareable transcript, with account details and sensitive inputs removed. The production screenshots above show the app. They do not depict the Codex session.
