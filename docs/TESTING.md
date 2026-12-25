# Testing Guide

## Test Suites

- **Unit tests (`tests/unit/`)**:
  - `xmlParser.test.ts` — RSS 2.0, Atom 1.0, CDATA, media thumbnails, XXE/DOCTYPE stripping, date validation
  - `urlUtils.test.ts` — tracking param removal, trailing slash normalization, SSRF blocking
  - `sanitizer.test.ts` — script/HTML stripping, entity-encoded XSS protection, word-boundary truncation
  - `classifier.test.ts` — weighted keyword classification, entity detection, content type detection
  - `deduplicator.test.ts` — duplicate detection, story clustering, time-decay ranking, breaking news thresholds
- **Integration tests (`tests/integration/`)**:
  - `auth.test.ts` — PBKDF2-SHA256 password hashing/verification & HMAC-SHA256 session tokens
- **End-to-End tests (`tests/e2e/app.spec.ts`)**:
  - Desktop & mobile layout checks (no horizontal overflow), theme persistence across reloads, navigation to Bookmarks, Settings, Status, and Admin Sign In.

## Running Tests

```powershell
npm run typecheck
npm test
npm run test:e2e
npm run feeds:verify
```

## Important Note About This Workspace

Node.js was **not installed** in the execution environment where this codebase was generated, so `npm install`, `tsc`, `vitest`, `playwright`, and live feed checks could not be executed locally here. After installing Node.js 22 LTS, run the commands above to verify everything live.
