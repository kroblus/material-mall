# Shared Frontend Layer

`src/shared` is for frontend code with no single business owner.

Allowed subfolders:

- `config/` for app-wide constants and static configuration.
- `lib/` for pure utilities and formatting helpers.
- `hooks/` for cross-domain React hooks.
- `ui/` for reusable UI primitives.

Do not import admin pages, route screens, feature modules, or Redux slices from this
layer. If a helper knows about products, payments, orders, or merchants, place it under
the matching `src/features/<domain>` folder instead.
