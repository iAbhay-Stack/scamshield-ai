# Repository guidance

- Keep scan decisions reproducible and preserve English and Hindi UI paths.
- Verify rule or privacy changes with `npm test`. Before release, run lint, typecheck and the production build.
- Keep all example artifacts synthetic. Reserve `.example` domains for fake links.
- Do not contact, resolve, redirect to, or execute anything extracted from an artifact.
- Keep OCR, QR decoding, URL inspection and classifier inference on-device.
- Never add scan content to logs, service worker caches, or application persistence.
- Report evaluation metrics only from actual complete runs. Clearly identify the evaluation corpus and any methods that were skipped.
