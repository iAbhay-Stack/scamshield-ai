# Security and privacy

- Artifact inputs and uploaded images remain in browser memory. Model classification, OCR, QR decoding and URL parsing run on-device. Local storage saves only language and theme. The export is created only after a user requests it.
- There is no analysis endpoint, external model dependency or analytics integration. The scripts disable Next.js telemetry. Browser network checks assert no cross-origin requests or artifact-bearing requests during scans.
- Service worker caches contain only the generated allowlist of static assets and a static page. They contain no scan content. They are versioned and can be cleared through browser site settings.
- The scanner does not resolve, fetch, follow, execute or open scanned URLs. URL results use structural signals and a limited local brand list. The official reporting link opens only when the user chooses it.
- Browser OCR fetches packaged resources from the app origin and turns uploaded pixels into text. Uploaded image MIME and header dimensions are checked before decoding. File limits and OCR deadlines remain in force.
- Local masking reduces exposure in the result display. Masking is pattern-based and may miss names or identifiers. The report takes a stricter approach and excludes all input-derived excerpts.
- Read-aloud only selects a browser voice marked local. A device without a matching local voice displays an availability message.
- Security notices and negations are handled with targeted rules. The model is small and language patterns can be misleading. Verify important requests independently.
