# Competition quality audit

This record predates the zero-API migration. The current architecture, browser checks and benchmark are documented in [the README](README.md) and [evaluation record](evaluation/README.md).

## Findings and changes

| Priority | Finding | Change |
| --- | --- | --- |
| High | A normal scan transmitted redacted content to the server, even when the user only needed rules. | The first scan runs in the browser. Optional AI requires the user to review the exact redacted text and explicitly send it. Local evidence stays visible while AI runs. |
| High | A negated OTP warning could hide a later actual request. Bare domains and numeric ports could be misparsed or skipped. | Added regression coverage for multi-sentence credential requests, bare domains, ports and redaction. URL evidence keeps the first matching example of each rule. |
| High | A lottery processing fee produced job-scam guidance, and a bank lookalike link could outrank a credential request when choosing advice. | Require hiring context for job-fee categorisation and prefer the observed fraud intent over URL structure when selecting next actions. |
| High | A model could display positive commentary without a matching excerpt. Screenshot classification used two billable calls. | Unsupported positive commentary is omitted. Screenshot transcription and classification share one structured request and fall back when the transcription differs. |
| High | Image dimensions were checked after decoding. OCR could leave the interface busy indefinitely. | Added signature and dimension parsing before decoding and a 30-second OCR deadline. |
| Medium | Judges needed their own images to see two of the scanners. The final score did not show how it was assembled. | Added bundled screenshot and QR fixtures plus a synthetic URL. Results show per-rule points, the score cap and the applied AI contribution. |
| Medium | Keyboard users lacked a skip link and result focus. The language switcher announced a name that omitted its visible label. | Added a skip link, programmatic result focus, inline voice feedback and a mobile reporting shortcut. Production smoke now includes axe checks and keyboard assertions. |
| Medium | The original browser checks lived in scratch files. | Added a maintained smoke script that covers scanner workflows, privacy consent, provider failure, browser image decoding and reporting links. |

## Limits that affect judging

- The evidence audit trail and visible privacy controls distinguish this entry. The fraud scoring approach itself is a conventional heuristic and LLM combination.
- The synthetic corpus shaped the rules. Real-world performance and comparative AI performance need a separate labelled holdout and a live API run.
- The vision pass receives a reconstructed raster of reviewed text, so it contributes no evidence about screenshot layout, logos, or omitted text. Hindi rendering in server-side vision depends on available fonts.
- Rule redaction misses some private details. Results cannot verify the sender or destination. A public AI-enabled deployment still needs a shared spend limit.
- Browser automation checks a Chromium-based desktop browser at two view sizes. Physical-device screen-reader and speech testing, Vercel deployment, and live OpenAI calls remain outside the verified scope.

## Follow-up audit

| Area | Finding and fix |
| --- | --- |
| Innovation and usability | Individual snippets lacked surrounding context. The result now offers an expandable redacted source with exact, merged highlight ranges. It shows which occurrence fired even when the phrase is repeated. |
| Detection | The matched challenge exposed a reverse-order Hindi credential request, a digital-arrest awareness notice scored as an active threat, and a disguised URL that was missed. Updated rules distinguish those cases and preserve disguised addresses as inert text. |
| Security | Aliases at domains beginning with `www` could evade redaction, and malformed URL fields could send arbitrary unmasked text. Both are now masked. Revoking screenshot review also clears the optional AI preview and local result. |
| Scoring | Four-character model quotes could be too generic. Positive model points now require at least eight visible characters with an exact source match. This verifies where a quote appeared, not the model's interpretation. |
| Performance and accessibility | Redaction is memoized across unrelated UI updates. The source disclosure uses native keyboard controls and labels its scrollable region. |
| Competition readiness | A reproducible 24-case challenge records before-and-after failures. The browser harness covers a structured success response from a loopback provider as well as fallback. |

## Local feature verification

- Exercised all scanner tabs and demo controls, navigation anchors, evidence disclosure, clearing and preserving input, language and theme persistence, and desktop and mobile layouts in Edge.
- Uploaded PNG, JPEG and WebP QR images and English and Hindi screenshot fixtures. Checked invalid-image feedback and screenshot review and revocation. Verified the speech button sends localised warnings to the browser speech API. Audible playback depends on the device and installed voices.
- Verified reporting link destinations without placing a call. Checked the normal keyless path and, in production smoke, optional AI consent, successful response parsing and fallback against the loopback provider.
- No key is needed for on-device features. Live contextual analysis and the optional reconstructed screenshot vision pass require a server-side `OPENAI_API_KEY`.
- Fixed an active-tab click that cleared input, made OCR timeout errors actionable, and disabled Next.js generation of repository agent guidance during startup.
