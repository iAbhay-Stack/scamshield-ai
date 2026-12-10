# Engineering verification

## Local checks

| Check | Observed result |
| --- | --- |
| Final release baseline | 37 Vitest tests passed |
| Latest local run during pack preparation | 37 tests passed across four files |
| Judging docs release | Lint, TypeScript checks and production build passed |
| Public browser verification | Full Edge smoke passed on rerun and again during evidence-pack preparation |
| GitHub Actions | [First hosted run for commit `c2408d1`](https://github.com/iAbhay-Stack/scamshield-ai/actions/runs/48601569265) · [Full workflow history](https://github.com/iAbhay-Stack/scamshield-ai/actions/workflows/ci.yml) |

The earlier 35-test checkpoint reported in the project brief predates the 37-test release. The checks above exercise the frozen release code. The automation workflow uses a clean dependency install and runs the same lint, typecheck, test and build commands. A manual dispatch option can rerun the same checks on demand.

GitHub initially showed Actions unavailable from the repository page, and neither initial push had an associated run. The authenticated API later reported Actions enabled and accepted the dispatch for `c2408d1407d90728ee98b4a68fdf85a39e5fa8f3`. The linked run is the authoritative source for its runner assignment and conclusion.

## Public production and browser evidence

- **Deployment:** Vercel Hobby showed the production deployment Ready with source commit `ee6dd6b1be6a301300248b98467415da81f69979`. The install and build settings came from [vercel.json](../vercel.json). The GitHub integration was installed by the owner for the selected repo, and the first deploy was initiated through the repository import. [Live site](https://scamshield-ai-beige.vercel.app)
- **Git deployment automation:** GitHub records the `Vercel` status as `success` with “Deployment has completed” for the subsequent README-only commit `bddd0bff6c162dfea51c22b70cad78d173a0713c`. [Commit status](https://api.github.com/repos/iAbhay-Stack/scamshield-ai/commits/bddd0bf/status) · [Vercel deployment record](https://vercel.com/i-abhay-stack/scamshield-ai/3aZ1QvwokJaR2HTVtTMDqd2iRF5F)
- **Production HTTPS:** A direct check of the service worker returned HTTP 200, a JavaScript content type and `Cache-Control: no-cache`. Browser verification checked the manifest and PWA icon metadata.
- **Functional scope:** Synthetic message, URL, QR and screenshot cases. English and Hindi OCR. Language and theme controls, navigation, keyboard use, safety report redaction, and reporting links. Mobile widths tested at 320 and 390 px. axe reported no violations in the checked states.
- **Privacy:** Browser request listeners observed no cross-origin requests or non-GET requests during the scanner checks. The offline suite also checked observed request URLs and bodies for known synthetic markers, checked cache keys, and verified that local storage contained only language and theme preferences. The report was checked for sampled credential strings. This is evidence for the tested flows.
- **Offline:** The first public run timed out waiting for the offline-ready text. A separate Edge check observed service-worker activation. The full rerun passed after a fresh browser context downloaded resources, disabled networking and reloaded. It exercised message and URL checks, QR analysis and both OCR packs. Browser support, available storage and installed speech voices vary.

To reproduce against the hosted build, install dependencies and run the [browser smoke harness](../scripts/browser-smoke.mjs) with the HTTPS origin. The harness uses Microsoft Edge on Windows if present, or a Chromium browser set via `BROWSER_EXECUTABLE`.

```powershell
$env:SCAMSHIELD_TEST_URL = 'https://scamshield-ai-beige.vercel.app'
npm run test:browser
Remove-Item Env:SCAMSHIELD_TEST_URL
```

A physical-device assistive-technology audit and real-world fraud validation were outside the verified scope.

## Security scope

The architecture has no scan endpoint or external AI inference. Decoded links stay inert. Local reporting guidance points to external official resources only when the user follows the reporting link. The public Git history and baseline archive were checked for obvious credentials, private scan data and unwanted tracked artifacts. A credential-shaped test string used a reserved `.example` domain and was synthetic. [Security design](../SECURITY.md) · [Repository guidance](../AGENTS.md)

## Mobile result navigation

The browser regression covers Message, Screenshot, URL and QR at 390 × 844 and 320 × 700. It checks that the score exists before scrolling, keyboard focus reaches the result, and the summary lands in view after a scan. It also submits the same message twice, checks smooth and reduced-motion behavior, exercises the pinned-header offset with a test-only sticky topbar, and asserts zero viewport movement at 1440 × 1000 when the desktop summary is already visible. [Browser test](../scripts/browser-smoke.mjs)

The local production build passed lint, TypeScript, all 37 Vitest tests, and the complete Edge smoke suite, including the new regression, network privacy checks and offline scans.
