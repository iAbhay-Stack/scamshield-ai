# ScamShield AI

**Stop scams before they become losses.**

ScamShield AI is a privacy-first fraud screening tool for India. It checks suspicious messages, links, screenshots and QR codes in the browser, highlights the evidence behind each warning, and suggests what to do next in English or Hindi.

**[Open the live app](https://scamshield-ai-beige.vercel.app)** · [Benchmarks](#benchmark) · [Technical docs](#technical-documentation) · [Demo video](#demo-video)

**For judges · [Codex Evidence Pack](CODEX_EVIDENCE_PACK.md)** · [GitHub Actions CI](https://github.com/iAbhay-Stack/scamshield-ai/actions/workflows/ci.yml)

## Problem and solution

Fake KYC alerts, UPI payment requests and job offers pressure people to act before they can verify the sender. ScamShield gives users a way to pause and inspect the request without opening the link or uploading the original message.

## Screenshots

![Live ScamShield homepage with four scanner tabs and a synthetic KYC example](docs/screenshots/dashboard.png)

![Live ScamShield job offer demo showing the heuristic score, evidence cards and a prevention step](docs/screenshots/synthetic-job-scan.png)

*Captured from the deployed app. Both examples use synthetic content.*

## What sets it apart

- **Four on-device scanners.** Inspect messages, URL structure, screenshots with English and Hindi OCR, and QR contents. Submitted destinations are never opened or queried for reputation.
- **Evidence you can act on.** See which parts of a message triggered warnings, how a suspected scam could progress, and where to intervene. Risk scores are heuristics, and the attack timeline describes hypothetical events.
- **Transparent detection modes.** Compare deterministic rules, a lightweight local Multinomial Naive Bayes classifier, and hybrid analysis for messages and reviewed OCR text. Dedicated URL and QR modes use local rules.
- **Offline and zero API dependency.** Scans need no account, API key or cloud inference. After the initial download, the PWA can scan offline. The safety report omits the original artifact.

## System architecture

```mermaid
flowchart LR
    Vercel["Vercel serves app assets"] --> PWA["Browser and offline asset cache"]
    subgraph Device["On the user's device"]
        PWA --> Scanner["Scanner UI"]
        Scanner -->|Message| Text["Message text"]
        Scanner -->|Screenshot| OCR["Tesseract.js OCR"]
        OCR -->|Reviewed text| Text
        Scanner -->|URL| Rules["Deterministic rules"]
        Scanner -->|QR image| QR["jsQR decoder"]
        QR --> Rules
        Text --> Rules
        Text --> ML["Bundled Naive Bayes model"]
        Rules --> Result["Risk assessment and evidence"]
        ML --> Result
        Result --> Actions["Prevention guidance and hypothetical timeline"]
        Result --> Report["Privacy-safe report download"]
    end
```

The app uses Next.js App Router, React, TypeScript, Tailwind CSS, Tesseract.js and jsQR. Scan inputs stay in browser memory. The service worker caches app assets, the bundled model code and OCR resources.

## Benchmark

Measured on the frozen, held-out test of **36 synthetic messages**, with 18 scam and 18 legitimate examples across English, Hindi and Hinglish. The archived hybrid was rerun on the same test and host.

| Mode | Accuracy | Precision | Recall | F1 | p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Archived hybrid | 80.6% | 76.2% | 88.9% | 82.1% | 0.159 ms |
| Rules | 100% | 100% | 100% | 100% | 0.090 ms |
| Local ML | 77.8% | 72.7% | 88.9% | 80.0% | 0.130 ms |
| Hybrid | 97.2% | 94.7% | 100% | 97.3% | 0.157 ms |

Rules led on this corpus. Hybrid added one false positive and recovered no additional scams over rules. The small, project-authored test shares categories and some phrasing with development examples. These results cannot establish real-world detection accuracy. Warm Node.js latency covers text preparation and inference and excludes OCR, QR decoding, startup and asset downloads. [Confusion matrices and methodology](evaluation/README.md) · [Measured results JSON](evaluation/submission-results.json)

Training retained 111 synthetic messages and 17 ordinary-English SMS rows from Almeida and Hidalgo's UCI SMS Spam Collection, licensed CC BY 4.0. The validation and frozen test sets are separate from the training pool. [Dataset provenance and overlap checks](evaluation/README.md#sources-and-separation) · [UCI dataset and licence](https://archive.ics.uci.edu/dataset/228/sms%2Bspam%2Bcollection)

## Run locally

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) while the server is running. For the production PWA, run `npm run build` followed by `npm start`. Open the app online once and wait for **Ready for offline scans** before disconnecting or installing it from the browser menu. Keep site data to retain the offline cache. External reporting resources still require connectivity.

For release checks, run `npm test`, `npm run lint`, `npm run typecheck`, `npm run build` and `npm run test:browser`. The production browser suite also accepts an HTTPS origin through `SCAMSHIELD_TEST_URL`. For benchmark reproduction, use the [evaluation guide](evaluation/README.md#reproduce).

## Built with OpenAI Codex

Codex helped implement the four local scanners, English and Hindi interface, evidence engine, model training scripts, offline service worker and privacy-safe export. It added browser and accessibility checks, preserved the baseline, ran the paired benchmark, and prepared and verified the Vercel Hobby release. The deployed app uses on-device processing and makes no OpenAI API calls. [Detailed Codex contribution record](CODEX_USAGE.md)

## Technical documentation

| Document | Contents |
| --- | --- |
| [Architecture](ARCHITECTURE.md) | Browser data flow, components and offline behavior |
| [Security](SECURITY.md) | Threat model and privacy controls |
| [Evaluation](evaluation/README.md) | Corpus, training, validation, confusion matrices and reproducibility |
| [Quality audit](QUALITY_AUDIT.md) | Test coverage and verification notes |
| [Competition brief](COMPETITION.md) | Submission summary |
| [Vercel configuration](vercel.json) | Repository deployment settings |

To deploy a separate instance, import the repository under a personal Hobby scope, keep Next.js and the repository root, and deploy without environment variables. The checked-in settings use `npm ci` and `npm run build`. [Import a project into Vercel](https://vercel.com/new) · [Vercel Hobby plan](https://vercel.com/docs/plans/hobby)

## Demo video

The recording link is pending. The [three-minute demo script](DEMO_SCRIPT.md) covers the synthetic job offer, evidence, privacy checks and benchmark.

## Author

**Abhay Singh Rajawat** · [GitHub](https://github.com/iAbhay-Stack)
