# Frontend Features

New domain-specific frontend work should start here.

Recommended shape:

```text
src/features/<domain>/
├── api/        Feature-specific API adapters when `src/api` is too broad
├── components/ Feature-owned UI
├── hooks/      Feature-owned hooks
├── lib/        Feature-owned pure helpers
├── model/      Types, selectors, and state helpers
└── index.ts    Small public entry point for route modules
```

Current route screens still live in `src/pages` and management surfaces in `src/admin`.
Move them into feature folders gradually when the related business area is changed and
covered by tests.
