# Backend Structure

The Spring Boot API is kept under `server/` and follows a layered baseline today.
The baseline is intentionally conservative because payment, inventory, delivery,
and notification flows share transactional boundaries that should not be split by
package moves alone.

## Source Layout

```text
server/
|-- Dockerfile
|-- README.md
|-- scripts/
|   |-- reset-schema.sql
|   |-- reset-e2e-database.sql
|   `-- seed-demo-data.sql
|-- src/main/java/ru/kroblus/my_mall/
|   |-- api/                 HTTP controllers only, named *Api
|   |   |-- admin/            Administrator dashboard, settings, and platform coupons
|   |   |-- auth/             Session, registration, verification, and recovery endpoints
|   |   |-- catalog/          Category and product catalog endpoints
|   |   |-- commerce/         Cart, checkout, and order endpoints
|   |   |-- delivery/         Delivery package, courier, tracking, and invite endpoints
|   |   |-- engagement/       Review, favorite, and browsing-history endpoints
|   |   |-- merchant/         Merchant profile, coupon, and inventory endpoints
|   |   |-- notification/     Current-user notification inbox endpoints
|   |   |-- payment/          Payment, WeChat callback, and payment-admin endpoints
|   |   |-- refund/           Merchant-group refund endpoints
|   |   |-- settlement/       Merchant and admin settlement-ledger endpoints
|   |   `-- user/             User profile and user-management endpoints
|   |-- config/              Spring, serialization, security, payment configuration
|   |-- dto/
|   |   |-- request/          Inbound request contracts
|   |   |-- response/         Outbound response contracts and view models
|   |   `-- validation/       Bean-validation annotations and validators
|   |-- entity/              JPA persistence model
|   |-- exception/           API exception types and exception handlers
|   |-- repository/          Spring Data repositories only, named *Repository
|   |-- security/            Authorization helpers and session-facing policy
|   `-- service/             Transactional use cases, jobs, and provider adapters
|       |-- admin/            Administrator-facing settings and dashboard services
|       |-- auth/             Auth token, invitation token, and mail services
|       |-- catalog/          Category and product catalog services
|       |-- commerce/         Cart, order, coupon, and reservation services
|       |-- delivery/         Delivery assignment, tracking, and retention services
|       |-- engagement/       Review, favorite, and history services
|       |-- merchant/         Merchant profile, approval, and storefront services
|       |-- notification/     User notification creation and inbox state
|       |-- payment/          Payment orchestration and WeChat payment adapters
|       |-- payout/           Profit-sharing, subsidy, and payout maintenance
|       |-- refund/           Merchant-group refund orchestration
|       |-- settlement/       Merchant settlement ledger orchestration
|       `-- user/             User account, profile, role, and password services
|-- src/main/resources/
|   |-- application.yml
|   |-- application-production.yml
|   `-- db/migration/         Flyway migrations
`-- src/test/java/ru/kroblus/my_mall/
    |-- api/
    |   |-- delivery/
    |   `-- payment/
    |-- config/
    |-- integration/
    |-- security/
    `-- service/
        |-- admin/
        |-- commerce/
        |-- delivery/
        |-- merchant/
        |-- notification/
        |-- payment/
        |-- payout/
        |-- refund/
        |-- settlement/
        `-- user/
```

## Ownership Rules

Controllers stay thin. They adapt HTTP input, call services, and return DTOs.
Session and role checks should live in services or `security/`, not in React or
client-provided identifiers.
The root `api/` package is reserved for `package-info.java`; controller classes
belong in a domain subpackage such as `api/commerce` or `api/payment`.

Services own business transactions and provider orchestration. A service can
coordinate several repositories, payment adapters, notifications, and audit
events, but it should expose a use-case method rather than leaking persistence
details to controllers.
The root `service/` package is reserved for `package-info.java`; service classes
belong in a domain subpackage such as `service/commerce` or `service/payment`.

Repositories are persistence boundaries only. Keep query methods explicit and
avoid putting business decisions in repository default methods.

Entities model database state. API responses should use DTOs rather than
returning entities directly.

Flyway owns schema changes. Production must validate Hibernate mappings instead
of letting Hibernate mutate tables.

## Future Domain Packages

New large backend features should prefer domain subpackages inside the existing
layers instead of creating new top-level buckets. Recommended package names:

```text
api/{admin,auth,catalog,commerce,delivery,engagement,merchant,notification,payment,refund,settlement,user}
service/{admin,auth,catalog,commerce,delivery,engagement,merchant,notification,payment,payout,refund,settlement,user}
```

Do not introduce `controller`, `rest`, `dao`, `model`, `util`, or `utils` as
parallel top-level packages. If a helper is truly shared, keep it in the narrowest
existing package first; introduce a dedicated package only when two or more
domains need the same stable abstraction.

Move one domain at a time. A package migration is complete only when imports,
tests, package declarations, and `npm run check:backend-structure` all pass.

## Quality Gate

`npm run check:backend-structure` verifies:

- required backend directories and package documentation exist;
- Java package declarations match their filesystem paths;
- API classes under `api/` are named `*Api`;
- repositories under `repository/` are named `*Repository`;
- root `api/` and `service/` packages contain no business classes;
- legacy top-level backend packages are not recreated;
- Flyway migration and production profile files exist;
- production config does not use Hibernate `ddl-auto=update` or `create`.
