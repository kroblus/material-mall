# Project Structure

Online Stone is organized as a commercial marketplace codebase with one React Router
frontend and one Spring Boot API. The structure favors clear ownership, small shared
layers, and gradual migration paths over large disruptive rewrites.

## Top-Level Layout

```text
.
|-- docs/architecture/          Architecture notes and project conventions
|-- public/                     Static assets and locale JSON files
|-- scripts/                    Local and CI quality gates
|-- server/                     Spring Boot API, Flyway schema, API tests
|-- src/                        React Router frontend
|-- tests/e2e/                  Playwright browser tests
|-- .github/workflows/          CI pipelines
|-- package.json                Frontend scripts and dependency manifest
`-- vercel.json                 Static SPA deployment configuration
```

Generated output such as `build/`, `.react-router/`, `test-results/`,
`playwright-report/`, logs, and dependency caches must stay out of source ownership.

## Frontend Layout

```text
src/
|-- admin/                      Admin, merchant, and delivery management surfaces
|-- api/                        Browser API client modules and DTO contracts
|-- components/                 Shared React components with current legacy ownership
|-- features/                   New domain-first frontend features
|-- pages/                      Current route screens, migrated gradually
|-- redux/                      Current Redux slices; future app state moves under app ownership
|-- routes.ts                   React Router route module manifest
|-- routes/                     Route shells and route guards
|-- shared/                     Cross-cutting code with no business owner
`-- types/                      Ambient TypeScript declarations
```

New work should prefer `src/features/<domain>/` for domain-specific UI, hooks, and
helpers. Existing route screens can remain in `src/pages` until they are touched for
meaningful changes, then be split into feature modules with route files importing the
feature entry point.

Use `src/shared` only for code that is genuinely reusable across domains. Shared code
must not depend on admin pages, route screens, or feature internals.

Avoid recreating generic catch-all folders such as `src/utils`, `src/constants`,
`src/data`, or `src/router`. They make ownership unclear and are guarded by
`npm run check:structure`.

## Backend Layout

```text
server/
|-- scripts/                    Local database reset and seed scripts
|-- src/main/java/.../api       HTTP controllers
|-- src/main/java/.../config    Framework, payment, and security configuration
|-- src/main/java/.../dto       Request/response and service DTOs
|-- src/main/java/.../entity    JPA entities
|-- src/main/java/.../repository Persistence boundaries
|-- src/main/java/.../security  Authorization helpers
|-- src/main/java/.../service   Business orchestration and scheduled jobs
|-- src/main/resources/db       Flyway migrations
`-- src/test/java/...           Unit, API security, and integration tests
```

Controllers should stay thin and delegate authorization-sensitive behavior to services
or security helpers. Schema changes belong in Flyway migrations first; Hibernate must
validate instead of owning production DDL.

## Quality Gates

`npm run check:structure` verifies the intended top-level and frontend ownership
boundaries. Update `scripts/check-project-structure.mjs` whenever the intended
structure evolves.

`npm run check:backend-structure` verifies the Spring package baseline,
package declarations, Flyway migration placement, production DDL safety, and
required backend package documentation. See `docs/architecture/backend-structure.md`.

`npm run check:i18n` verifies locale key parity and rejects obvious corrupted copy,
including repeated question marks and Unicode replacement characters in translation
values. When localized copy cannot be safely recovered, use the English base text as
a temporary fallback and leave the key available for later translation.

## Migration Rules

1. Add new domain UI under `src/features/<domain>`.
2. Keep reusable primitives under `src/shared/{config,lib,hooks,ui}`.
3. Do not introduce new root-level generated files or ad hoc folders.
4. Move legacy files only when tests can cover the touched surface.
5. Update the structure and i18n quality gates when the intended conventions evolve.
