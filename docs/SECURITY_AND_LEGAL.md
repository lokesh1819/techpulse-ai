# Security & Legal Compliance

## Security Controls Implemented

- **XSS Prevention**: Externally collected HTML/CDATA is converted strictly to plain text (`worker/sanitizer.ts`) and rendered via React's default escaping (zero `dangerouslySetInnerHTML`).
- **SQL Injection Prevention**: Every SQL query in `worker/` uses D1 parameterized `.bind(...)` statements.
- **XXE / XML Expansion Prevention**: `worker/xmlParser.ts` strips `<!DOCTYPE>` and `<!ENTITY>` declarations and enforces a 1.5 MB feed response cap.
- **SSRF Protection**: `worker/urlUtils.ts` enforces HTTP/HTTPS, standard ports (80/443), blocks `localhost`, loopback, RFC1918 private subnets, IPv6 private ranges, link-local / cloud metadata IPs (`169.254.169.254`), and re-validates every manual redirect hop (max 3).
- **Authentication & CSRF**: PBKDF2-SHA256 (100k iterations), HMAC-SHA256 signed `HttpOnly; Secure; SameSite=Strict` cookies, constant-time signature comparisons, Origin checks on state-changing admin endpoints, and D1 rate limiting.
- **HTTP Security Headers**: CSP, `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`, and `Strict-Transport-Security`.

## Copyright & Ethical Aggregation

- Stores **only** headlines, permitted short excerpts (≤ 360 chars), timestamps, taxonomy, and original URLs — **never** complete copyrighted articles.
- Attributes every publisher prominently and links directly to original reporting.
- Respects paywalls and provides a public takedown/copyright complaint form (`POST /api/reports`, `/copyright`, `/report`).
- Legal policy pages in `src/pages/LegalPage.tsx` are **starter templates** and should be reviewed by qualified counsel before public commercial launch.
- Advertisements (`ENABLE_ADS`) and AI summaries (`ENABLE_AI_SUMMARIES`) are **disabled by default**.
