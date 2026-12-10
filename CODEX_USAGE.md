# Codex contributions

The project began in an empty workspace. Codex scaffolded the Next.js app, designed and implemented the scanner dashboard and Hindi interface, authored the rules and local redaction, integrated browser OCR and QR decoding, and implemented the optional OpenAI analysis endpoint.

Codex wrote the 100 synthetic evaluation examples, the comparison runner and tests covering validation, privacy, URL handling, evidence grounding, API fallback and rate limits. The test suite exposed a URL redaction bug involving a numeric port. Codex fixed URL handling and repeated verification. The production build script uses Webpack because Turbopack attempted to create a junction blocked by the Windows sandbox.

A production smoke test in headless Microsoft Edge exposed a mismatch between the browser origin and the internal URL constructed by Next.js. Codex fixed the origin check, added a regression test and reran the browser workflow. The final smoke test exercised message and URL submissions, QR decoding, screenshot OCR and review, demos, preferences, mobile layout and reporting links.

Codex also authored the setup and deployment instructions, technical notes and competition materials. The project owner supplied the requirements and competition brief.

During the quality audit, Codex added a local-first scan and explicit redacted AI preview, corrected scam-category selection and URL parsing, guarded image dimensions before decode, and combined optional screenshot transcription and classification in one request. Codex added synthetic image fixtures and made the production browser checks reproducible with Playwright and axe.

The follow-up audit added redacted source highlights, matched-case regression evaluation, Hindi warning refinements and disguised-domain inspection. Codex added a loopback provider to the browser smoke test to exercise OpenAI SDK response parsing without live requests.

For the final competition pass, Codex implemented a localized hypothetical timeline, an allowlisted text export and provenance labels. Codex authored 36 new synthetic cases after the scoring rules were frozen, ran the rules benchmark and added a live verification command. The missing OpenAI key prevented a real provider call and prevented AI-only and hybrid benchmark measurements.

The zero-API revision supersedes the provider work above. Codex removed provider code and the scan endpoint, curated licensed ordinary SMS examples, implemented and trained Multinomial Naive Bayes, and expanded URL rules. Codex packaged the classifier and OCR in an installable production PWA, implemented offline browser and network privacy checks, and ran the held-out rules, ML and hybrid benchmark.

For submission, Codex archived the prior implementation, used its old benchmark for validation, and froze a new 36-message synthetic test. Codex added localized request patterns and clause-level negation, retrained with an expanded synthetic pool, tested a nine-pair threshold grid, and measured both versions on the same test. The benchmark dashboard reads the resulting JSON rather than displaying hardcoded metrics.
