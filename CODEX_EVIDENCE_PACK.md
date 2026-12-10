# ScamShield AI · Codex Evidence Pack

**Abhay Singh Rajawat · Build with Codex: One-Month Challenge**

[Live application](https://scamshield-ai-beige.vercel.app) · [Public source](https://github.com/iAbhay-Stack/scamshield-ai) · [CI runs](https://github.com/iAbhay-Stack/scamshield-ai/actions/workflows/ci.yml) · [Evidence index](evidence/README.md) · [Demo script](DEMO_SCRIPT.md)

ScamShield helps people in India pause and inspect suspicious KYC notices, UPI requests and job offers. It runs in the browser, explains the evidence in English or Hindi, and gives users steps they can take before sharing credentials or transferring money. Its contribution is the combination of four local scanners, inspectable rules and local ML, prevention guidance, and offline operation with no inference API or key.

## Evidence and attribution

The lifecycle entries use [verbatim excerpts from the project chat](evidence/session-excerpts.md), the shipped files and observed command results. The original public release is [`ee6dd6b1be6a301300248b98467415da81f69979`](https://github.com/iAbhay-Stack/scamshield-ai/commit/ee6dd6b1be6a301300248b98467415da81f69979). The README and authentic screenshots were published in [`bddd0bff6c162dfea51c22b70cad78d173a0713c`](https://github.com/iAbhay-Stack/scamshield-ai/commit/bddd0bff6c162dfea51c22b70cad78d173a0713c). The original release is a single public source snapshot, so separate commit hashes for earlier development stages are unavailable. The [CI workflow history](https://github.com/iAbhay-Stack/scamshield-ai/commits/main/.github/workflows/ci.yml) records the actual automation commit.

### 1. Understand

- **Objective and prompt:** Define the audience, fraud scenarios and trust boundaries. “Build an intelligent digital fraud prevention platform specifically designed for Indian users.” The owner also specified, “I do not want to use any external AI APIs, paid API keys or cloud inference services.”
- **Codex work and decisions:** Inspected the repository and project requirements, translated the new operating constraint into a browser-only pipeline, and treated URLs and decoded QR contents as inert input. Session history and [CODEX_USAGE.md](CODEX_USAGE.md) describe the change from an optional provider to a local engine.
- **Problem and human contribution:** The initial design depended on optional provider credentials. The owner explicitly changed the cost and privacy requirements and supplied the target fraud types, languages and reporting resources.
- **Result:** The released architecture has no scan endpoint or inference key. [Architecture](ARCHITECTURE.md), [security boundaries](SECURITY.md), release `ee6dd6b`.

### 2. Plan

- **Objective and prompt:** Prioritize working scanners and verifiable claims. “Prioritize a working message scanner, evidence engine and responsive interface before optional features.”
- **Codex work and decisions:** Recorded the original plan, mapped the browser dependencies and tests, and separated training, validation and frozen testing for the revised engine. Archived the previous implementation for a paired comparison.
- **Problem and human contribution:** Inspecting errors on the old holdout made it development data. The owner required a fresh untouched test, a 45-minute ML improvement timebox and retaining the previous implementation if reliability fell. The evidence verifies the request and artifacts. It does not establish the elapsed time of the historical implementation.
- **Result:** Historical plan, clearly marked as such, plus reproducible evaluation protocol and baseline archive. [Plan](PLAN.md), [evaluation record](evaluation/README.md), release `ee6dd6b`.

### 3. Build

- **Objective and prompt:** Deliver local text inference and four working scanners. “Implement a lightweight Multinomial Naive Bayes text classifier using TypeScript or a suitable free open-source library.”
- **Codex work and decisions:** Edited the Next.js dashboard, TypeScript rules and classifier, shared model artifacts, OCR and QR code paths, report export and generated service worker. Used terminal builds and debugged a Windows junction restriction by selecting Webpack. Packaged English and Hindi OCR data with the app.
- **Problem and human contribution:** The optional provider could not be verified without a key and was superseded by the owner's zero-API requirement. The owner asked Codex to retain the existing UI and later froze the model, thresholds and application.
- **Result:** The shipped engine has rules-only, local ML and hybrid modes for text. Dedicated URL and QR analysis use local rules. [Dashboard](app/dashboard.tsx), [rules](lib/engine.ts), [classifier](lib/ml.ts), [offline generator](scripts/build-offline.mjs), release `ee6dd6b`.

### 4. Test

- **Objective and prompt:** Establish reproducible release and production verification. “Verify offline functionality using browser network controls after initial asset caching.”
- **Codex work and decisions:** Ran Vitest, lint, TypeScript and production builds. Used Playwright with Edge and axe for all scanners, localization, keyboard and mobile checks, report output, request inspection and a fresh-cache offline reload. Measured the same held-out set against the archived and shipped engines.
- **Problem and human contribution:** A public smoke run timed out waiting for the offline indicator. Codex isolated service-worker registration, observed activation, and reran the full suite successfully. The owner required actual results and explicitly disallowed fabricated metrics.
- **Result:** Latest local Vitest run passed 37 tests across four files. The public browser rerun passed. [Test and browser evidence](evidence/verification.md), [browser harness](scripts/browser-smoke.mjs), [measured JSON](evaluation/submission-results.json), source release `ee6dd6b`.

### 5. Review

- **Objective and prompt:** Identify misleading claims and cases where the evidence engine or privacy controls fail. “Identify incomplete features, bugs, misleading claims and design weaknesses.”
- **Codex work and decisions:** Conducted codebase and browser audits, added regression checks for negation, numeric ports and disguised domains, and reviewed Git history and the baseline archive before public submission. Used [AGENTS.md](AGENTS.md) as the repository contract for synthetic fixtures, inert content and reproducible claims.
- **Problem and human contribution:** The historical audit includes an optional provider path that no longer exists. A credential-shaped URL in the published source and archive was a synthetic `.example` test fixture. The owner asked for fixes in place and required manual approval before adding a source licence.
- **Result:** Findings and corrections are recorded in the [historical quality audit](QUALITY_AUDIT.md) and [contribution record](CODEX_USAGE.md). Current privacy scope is in [SECURITY.md](SECURITY.md). Source release `ee6dd6b`, judging docs `bddd0bf`. A genuine GitHub Codex PR review has not been verified.

### 6. Document

- **Objective and prompt:** Give judges a reproducible project and accurate visuals. “Do not fabricate screenshots or statistics.”
- **Codex work and decisions:** Authored setup, architecture, security, dataset provenance and demo notes. Captured and visually inspected two screenshots from the public deployment. Published a benchmark table with rules performing best, and documented the earlier API phase separately from the released architecture.
- **Problem and human contribution:** A batch external-link check was blocked by automatic approval review. The prior pass verified 24 internal links, anchors and images. The owner supplied the author credit and reserved the demo-video URL for their recording.
- **Result:** [Judging README](README.md), [evidence screenshots](evidence/README.md#production-screenshots), [demo script](DEMO_SCRIPT.md), docs commit `bddd0bf`. The recording link remains pending.

### 7. Ship

- **Objective and prompt:** Publish the frozen release and check the actual public site. “After deployment, verify the public HTTPS URL, all scanners, mobile layout, offline caching and privacy protections.”
- **Codex work and decisions:** Created the release commit, checked the remote SHA, imported the GitHub repo into Vercel Hobby via the browser and verified the Ready production deployment. Used the checked-in npm install/build configuration and HTTPS smoke suite.
- **Problem and human contribution:** Vercel initially could not access the then-private repository. The owner completed authentication and explicitly installed the GitHub app for the selected repository. GitHub visibility was subsequently verified as public.
- **Result:** [Public release](https://scamshield-ai-beige.vercel.app), [Vercel config](vercel.json), [verification record](evidence/verification.md), source release `ee6dd6b`.

### 8. Automate

- **Objective and prompt:** Keep the release checks reproducible on changes. “If missing, implement GitHub Actions CI using free eligible GitHub-hosted runners.”
- **Codex work and decisions:** Inspected the tracked tree for workflows. Added one read-only workflow for pushes and pull requests using a standard GitHub-hosted Ubuntu runner, Node 22 and existing npm commands. The command sequence is dependency installation, lint, TypeScript, Vitest and production build.
- **Problem and human contribution:** The published tree had no GitHub Actions workflow. The user's request authorized adding and pushing CI under the no-paid-services constraint. Browser checks are separately reproducible and outside this CI job.
- **Result:** [CI workflow](.github/workflows/ci.yml), [run history and actual status](https://github.com/iAbhay-Stack/scamshield-ai/actions/workflows/ci.yml), [automation commit history](https://github.com/iAbhay-Stack/scamshield-ai/commits/main/.github/workflows/ci.yml). The Vercel Git integration and observed deployment status are recorded in the [verification record](evidence/verification.md).

## Model and reasoning-effort evidence

The original Codex Desktop rollout records **`gpt-6.2-sol` with `low` effort** for the primary turns mapped to all eight stages. This attribution comes from historical `turn_context` records matched to their prompts. [Redacted metadata excerpts and UTC timestamps](evidence/model-history.md)

| Development task | Historical Codex model | Historical reasoning effort | Recorded selection rationale | Outcome and verification |
| --- | --- | --- | --- | --- |
| Understand | `gpt-6.2-sol` | `low` | None found | Initial India-focused brief and later zero-API requirements |
| Plan | `gpt-6.2-sol` | `low` | None found | Original plan and later frozen-test protocol |
| Build | `gpt-6.2-sol` | `low` | None found | Initial app, UI polishing, and on-device migration |
| Test | `gpt-6.2-sol` | `low` | None found | Full audit, benchmark, and public browser verification |
| Review | `gpt-6.2-sol` | `low` | None found | Code and product audits, including readiness and privacy checks |
| Document | `gpt-6.2-sol` | `low` | None found | Judging README, production screenshots and evidence pack |
| Ship | `gpt-6.2-sol` | `low` | None found | GitHub publication and Vercel production deployment |
| Automate | `gpt-6.2-sol` | `low` | None found | Hosted CI workflow and verified dispatch |

The historical records show consistent settings. They do not establish who chose them or why. Explanations elsewhere in this pack describe engineering decisions and outcomes. The current metadata-audit turn separately records the same pair. Automated approval-review sessions and the runtime fraud classifier are accounted for separately in the [model history](evidence/model-history.md).

## Engineering evidence

### Post-release mobile usability fix

The project owner reported that people had to scroll manually after selecting **Analyse for scams**. Codex traced the four scanners to their shared result path and moved focus and scrolling into a post-render effect. The risk heading and score now come into view when needed, with space for a pinned header and immediate scrolling when reduced motion is enabled. The desktop result stays in place when the summary is already visible. The change affects presentation only. [Dashboard](app/dashboard.tsx) · [Regression and release checks](evidence/verification.md#mobile-result-navigation)

```mermaid
flowchart LR
    Host["Vercel serves app assets"] --> Cache["Browser service worker cache"]
    subgraph Device["On-device scanning"]
      Cache --> UI["English / Hindi scanner"]
      UI -->|Message| Text["Local text"]
      UI -->|Screenshot| OCR["Tesseract.js OCR"]
      OCR -->|Reviewed text| Text
      UI -->|URL| Rules["Deterministic rules"]
      UI -->|QR image| QR["jsQR"]
      QR --> Rules
      Text --> Rules
      Text --> ML["Local Naive Bayes"]
      Rules --> Result["Evidence and heuristic score"]
      ML --> Result
      Result --> Output["Prevention, hypothetical timeline and local export"]
    end
```

### Before and after on the same frozen test

| Mode | Accuracy | Precision | Recall | F1 | TP / FN / FP / TN | p95 |
| --- | ---: | ---: | ---: | ---: | --- | ---: |
| Archived hybrid | 80.6% | 76.2% | 88.9% | 82.1% | 16 / 2 / 5 / 13 | 0.159 ms |
| Shipped rules | 100% | 100% | 100% | 100% | 18 / 0 / 0 / 18 | 0.090 ms |
| Shipped local ML | 77.8% | 72.7% | 88.9% | 80.0% | 16 / 2 / 6 / 12 | 0.130 ms |
| Shipped hybrid | 97.2% | 94.7% | 100% | 97.3% | 18 / 0 / 1 / 17 | 0.157 ms |

The test used 36 synthetic English, Hindi and Hinglish messages. It shares scam categories and some phrasing with development data. The earlier 86.1% hybrid accuracy and 0.583 ms p95 came from a different corpus and timing session. The paired results above use the same test and host. Rules led and hybrid added one false positive. Timing measures warm Node.js text inference and excludes startup, OCR, QR decoding and rendering. This corpus cannot establish real-world accuracy. Training retained 111 synthetic examples and 17 historical ordinary SMS messages from the attributed UCI collection (CC BY 4.0). [Dataset, licence and methodology](evaluation/README.md) · [Generated results](evaluation/submission-results.json)

The hosted app has zero external AI inference dependency. OCR, QR and URL inspection run locally. Network and storage tests used synthetic inputs. Offline requires the initial successful cache download. Scores cannot verify sender identity, URL reputation or safety. [Privacy and offline checks](evidence/verification.md) · [Threat model](SECURITY.md)

## Rubric readiness

| Official criterion | Weight | Evidence and remaining gap |
| --- | ---: | --- |
| Lifecycle Coverage and Depth | 30 | All eight stages are indexed. Earlier stages share a release commit because the public history begins with a single snapshot. |
| Codex Capability Use and Fit | 25 | Repository reads, edits, terminal, debugging, tests, browser verification, local audit, documentation and deployment have concrete artifacts. A GitHub Codex PR review remains unverified. |
| Model and Reasoning-Effort Discipline | 20 | Original turn records verify one consistent model and effort across the eight mapped stages. Selection rationale and deliberate tuning remain unverified. |
| Working Result and Engineering Craft | 15 | Working HTTPS deployment, 37 passing local tests, reproducible CI, browser privacy and offline checks, and a paired benchmark. Browser/device scope and dataset limitations are stated. |
| Problem Worth Solving and Originality | 10 | Addresses India-specific fraud entry points with multilingual evidence, local processing and offline access. Originality is in the product combination and context. The underlying algorithms are established. |

The rubric weights are supplied by the project owner. This is an evidence assessment for judges, with no predicted official score.
