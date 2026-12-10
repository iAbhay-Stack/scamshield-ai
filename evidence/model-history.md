# Codex model and reasoning-effort history

The primary ScamShield Codex Desktop chat contains a local JSONL rollout with original, timestamped turn metadata. The audit matched each selected turn-context record to the adjacent user prompt, then used the chat and repository artifacts to identify the work. The stage labels below are retrospective mappings. The UTC timestamps, model identifiers and effort values are recorded metadata.

| Lifecycle stage | Task used to identify the turn | Context recorded (UTC) | Model | Effort |
| --- | --- | --- | --- | --- |
| Understand, Plan, Build | Original project objective, implementation sequence and build | 2026-12-09T15:34:10.413Z | gpt-6.2-sol | low |
| Review | First full engineering audit | 2026-12-09T17:06:51.111Z | gpt-6.2-sol | low |
| Test, Review | Complete feature audit and local verification | 2026-12-09T17:41:28.506Z | gpt-6.2-sol | low |
| Build | Existing dashboard redesign and production build | 2026-12-09T17:56:31.918Z | gpt-6.2-sol | low |
| Build | Timeline and safety-report enhancements | 2026-12-09T18:07:47.958Z | gpt-6.2-sol | low |
| Understand, Build | Zero-API requirements and on-device migration | 2026-12-09T18:14:53.158Z | gpt-6.2-sol | low |
| Plan, Test | Baseline preservation, validation and fresh held-out test | 2026-12-10T07:25:09.661Z | gpt-6.2-sol | low |
| Ship | Freeze, release commit and GitHub publication | 2026-12-10T15:24:41.540Z | gpt-6.2-sol | low |
| Ship, Test | Resume after GitHub approval, deploy and verify HTTPS | 2026-12-10T16:43:14.193Z | gpt-6.2-sol | low |
| Document, Review | Judging README, screenshots and public Git audit | 2026-12-10T16:59:44.022Z | gpt-6.2-sol | low |
| Document, Automate | Initial evidence pack and GitHub Actions CI | 2026-12-10T17:05:10.322Z | gpt-6.2-sol | low |
| Current audit | Recover per-turn model and effort metadata | 2026-12-10T17:22:05.762Z | gpt-6.2-sol | low |

The file contained 25 turn-context records across 24 distinct turn IDs when sampled during this audit. The duplicated turn ID came from a resumed context. All 25 recorded the same model and effort. The final table row is this audit; the preceding rows are historical records. A separate desktop metadata response during the original pack preparation reported the same chat configuration. The finding here is based on original turns and does not rely on applying that snapshot backward.

## Redacted primary records

These are field projections from the local JSONL records in table order. Only timestamp, record type, model and effort are shown. Paths, account data, turn identifiers, tool arguments and raw messages are omitted.

```jsonl
{"timestamp":"2026-12-09T15:34:10.413Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-09T17:06:51.111Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-09T17:41:28.506Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-09T17:56:31.918Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-09T18:07:47.958Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-09T18:14:53.158Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-10T07:25:09.661Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-10T15:24:41.540Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-10T16:43:14.193Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-10T16:59:44.022Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-10T17:05:10.322Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
{"timestamp":"2026-12-10T17:22:05.762Z","type":"turn_context","payload":{"model":"gpt-6.2-sol","effort":"low"}}
```

## Selection rationale and scope

- **Recorded rationale:** None found in the associated metadata, relevant prompts, or project records reviewed. The records establish what was configured. They do not identify who chose the settings, whether they were defaults, or why the settings were retained. The project notes explain technical choices such as local inference and held-out testing. Those are engineering decisions, not evidence of a Codex model-selection rationale.
- **Separate approval automation:** Workspace-linked automatic approval-review rollouts recorded the model identifier codex-auto-review and low effort. Those turns assessed permission requests. They are separate from the primary development turns and provide no evidence of a GitHub Codex PR review.
- **Separate application model:** ScamShield ships a browser-side Multinomial Naive Bayes classifier. The model and effort above describe Codex development sessions.

[Codex Evidence Pack](../CODEX_EVIDENCE_PACK.md) · [Prompt excerpts](session-excerpts.md) · [Engineering verification](verification.md)
