# ScamShield AI

**On-device fraud detection for India.**

ScamShield inspects messages, links, screenshots and QR codes in the browser. Rules highlight suspicious passages and link structure. A small local classifier adds an optional language signal. The results include prevention guidance, a hypothetical timeline where supported, and a downloadable safety report. No account, API key, inference service, or subscription is required.

## Features and architecture

- **Messages and screenshots** offer rules-only, local ML and hybrid modes. Screenshot OCR uses bundled English and Hindi language data. The interface supports both languages.
- **URL and QR scans** check local structure and show evidence without opening the submitted destination. The app has no scan endpoint. Scan content stays in browser memory.
- **Reports and offline use** work with assets cached by a versioned service worker. Reports use a fixed set of evidence labels and next actions and omit the original artifact.

The stack is Next.js App Router, React, TypeScript, Tailwind CSS, Tesseract.js, jsQR and a TypeScript Multinomial Naive Bayes classifier. Playwright, axe and Vitest cover browser flows, accessibility and the engine. [Architecture](ARCHITECTURE.md) · [Security](SECURITY.md)

## Run

Use Node.js 22.12 or later.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Hybrid is the default for messages and reviewed screenshot text. You can select rules or ML alone for those inputs. Dedicated URL and QR scans use on-device rules because the model was trained on messages. Demo results are labelled synthetic. Scores are heuristic and low scores can miss scams.

## Install and use offline

```sh
npm run build
npm start
```

Open the production page on localhost or HTTPS while online. Wait for **Ready for offline scans**, then use the browser’s app installation menu if supported. The service worker caches the page, app code, model, demo images and both OCR packs. Retain site data to keep the offline cache. The development server does not install this cache. External reporting websites require connectivity. Read-aloud uses an installed local voice if one is available.

## Train and verify

```sh
npm run train
npm run tune
npm run evaluate
npm test
npm run lint
npm run typecheck
npm run build
npm run test:browser
```

The reproducible model is checked into the project. Retraining needs only the bundled, attributed corpus and runs without a network connection. The site’s benchmark section shows measured rules, ML and hybrid results from the frozen submission test. The previous implementation and its benchmark are preserved in the evaluation archive. [Dataset, metrics and limitations](evaluation/README.md)

| Mode | Accuracy | Precision | Recall | F1 | p95 |
| --- | ---: | ---: | ---: | ---: | ---: |
| Rules | 100% | 100% | 100% | 100% | 0.090 ms |
| Local ML | 77.8% | 72.7% | 88.9% | 80.0% | 0.130 ms |
| Hybrid | 97.2% | 94.7% | 100% | 97.3% | 0.157 ms |

The frozen test has 36 authored synthetic English, Hindi and Hinglish messages. It does not estimate real-world detection accuracy. Rules led on this set, while hybrid produced one false positive. Latency is for warm local text analysis in Node.js on Windows and excludes OCR. Training retained 111 synthetic messages and 17 curated ordinary-English SMS rows from Almeida and Hidalgo’s UCI SMS Spam Collection (CC BY 4.0). [Confusion matrices, provenance and licences](evaluation/README.md)

The production browser check starts an isolated localhost server, exercises all scanners and checks network requests, mobile layout and accessibility. It then opens a fresh browser context, waits for the initial cache download, disables networking and reloads before testing offline scans. Set `BROWSER_EXECUTABLE` to a Chromium browser executable if needed. To inspect a running development server on port 3000, use `npm run test:browser -- --development`.

Verified offline in Edge after a fresh cache installation: app reload, message and URL analysis, QR decoding, and English and Hindi screenshot OCR. Browser network inspection found no cross-origin requests, non-GET scan requests or transmitted test artifact during the checks.

## Publish on GitHub

Create an empty repository under your personal account. Choose **Public** if you intend to share the source for judging. Copy its HTTPS URL, then run the following from the project root after authenticating with GitHub.

```sh
git remote add origin <your-github-repository-https-url>
git push -u origin main
```

[GitHub publishing guide](https://docs.github.com/en/migrations/importing-source-code/using-the-command-line-to-import-source-code/adding-locally-hosted-code-to-github)

## Deploy on Vercel Hobby

1. Select your personal Hobby scope and [import the GitHub repository](https://vercel.com/new). Authorize access to the ScamShield repository when asked.
2. Use Next.js and the repository root. Set Node.js to **22.x** in project settings. Keep the framework output defaults. The checked-in Vercel configuration uses `npm ci` and `npm run build`.
3. Deploy with no environment variables. Use the included `.vercel.app` HTTPS address. Hobby is for personal, non-commercial use and has usage limits. [Vercel Hobby](https://vercel.com/docs/plans/hobby) · [Supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions)
4. Test the production URL after deployment. The build must generate `/sw.js`, `/manifest.webmanifest`, `/ocr/` and the PWA icons. In PowerShell, run the following with the actual deployment origin.

```powershell
$env:SCAMSHIELD_TEST_URL = 'https://your-project.vercel.app'
npm run test:browser
Remove-Item Env:SCAMSHIELD_TEST_URL
```

## Codex contributions

Codex implemented the local scanners, multilingual UI, evidence engine, classifier training, service worker, privacy-safe export and browser tests. It archived the previous implementation, ran the paired benchmark, and prepared the release documentation. [Contribution record](CODEX_USAGE.md) · [Three-minute demo](DEMO_SCRIPT.md)
