# Online Stone API

Spring Boot API for the Online Stone storefront.

## Development

The API uses Flyway as the schema owner. Hibernate runs with `ddl-auto=validate`.

Environment variables:

| Variable | Development default | Production |
| --- | --- | --- |
| `JDBC_DATABASE_URL` | `jdbc:mysql://localhost:3306/mall?serverTimezone=UTC` | Required |
| `JDBC_DATABASE_USERNAME` | `root` | Required |
| `JDBC_DATABASE_PASSWORD` | `123456` | Required |
| `APP_ALLOWED_ORIGINS` | `http://localhost:3000` | `https://shop.example.com` |
| `SESSION_COOKIE_DOMAIN` | Browser default | `.example.com` |
| `SESSION_COOKIE_SECURE` | `false` | Forced to `true` by the production profile |
| `PAYMENT_RECONCILIATION_CRON` | Every minute | Optional WeChat Pay query and timeout-close override |
| `PAYMENT_NOTIFICATION_PROCESSING_CRON` | Every 5 seconds | Optional verified callback inbox worker override |
| `PAYMENT_PROFIT_SHARING_CRON` | Every 30 seconds | Optional platform commission dispatch and query override |
| `PAYMENT_PROFIT_SHARING_DELAY_SECONDS` | `30` | Earliest commission dispatch after payment completion |
| `PAYMENT_SUBSIDY_CRON` | Every 15 seconds | Optional platform-coupon subsidy retry override |
| `PAYMENT_REFUND_CRON` | Every minute | Optional merchant-group refund orchestration override |
| `APP_FRONTEND_URL` | `http://localhost:3000` | `https://shop.example.com` |
| `APP_MAIL_ENABLED` | `false` | `true` |
| `APP_MAIL_FROM` | `no-reply@example.com` | Verified sender address |
| `SMTP_HOST`, `SMTP_PORT` | `localhost`, `1025` | Required SMTP endpoint |
| `SMTP_USERNAME`, `SMTP_PASSWORD` | Empty | Provider credentials |
| `SMTP_AUTH`, `SMTP_STARTTLS` | `false`, `false` | Provider-specific settings |
| `MANAGEMENT_HEALTH_MAIL_ENABLED` | `false` | Enable after SMTP is configured if mail should affect API health |
| `APP_WECHAT_PAY_ENABLED` | `false` | Set `true` after all WeChat Pay credentials below are configured |
| `WECHAT_PAY_MERCHANT_ID` | Empty | Platform merchant ID |
| `WECHAT_PAY_APP_ID` | Empty | App ID bound to the platform merchant ID |
| `WECHAT_PAY_MERCHANT_SERIAL_NUMBER` | Empty | Merchant API certificate serial number |
| `WECHAT_PAY_MERCHANT_PRIVATE_KEY_PATH` | Empty | Mounted merchant API private-key PEM path |
| `WECHAT_PAY_PUBLIC_KEY_ID` | Empty | WeChat Pay public-key ID |
| `WECHAT_PAY_PUBLIC_KEY_PATH` | Empty | Mounted WeChat Pay public-key PEM path |
| `WECHAT_PAY_PLATFORM_MERCHANT_NAME` | Empty | Legal platform merchant name encrypted before profit sharing |
| `WECHAT_PAY_API_V3_KEY` | Empty | APIv3 decryption key |
| `WECHAT_PAY_NOTIFY_URL` | `https://api.example.com/api/payments/wechat/notify` | Public HTTPS callback URL without query parameters |
| `WECHAT_PAY_DEVICE_ID` | `ONLINE_STONE_WEB` | Web checkout device identifier |
| `SERVER_FORWARD_HEADERS_STRATEGY` | `framework` | Preserve buyer IP behind a trusted reverse proxy for H5 checkout |

For local email-flow testing without an SMTP inbox, set `APP_MAIL_LOG_LINKS=true`. This prints development auth links
to the API log. The production profile always disables link logging.

To rebuild the local demo database:

1. Run `scripts/reset-schema.sql` against the `mall` database.
2. Start the API once so Flyway applies `db/migration/V1__baseline_schema.sql`.
3. Run `scripts/seed-demo-data.sql`.

Seeded accounts use password `password`:

- `admin@example.com`
- `merchant@example.com`
- `merchant2@example.com`
- `buyer@example.com`
- `driver@example.com`

## Build

```powershell
npm run check:backend-structure
.\mvnw.cmd test
.\mvnw.cmd package
```

`npm run check:backend-structure` runs from the repository root and verifies the backend package baseline,
package declarations, Flyway migration placement, production DDL safety, and required package documentation.

The test suite includes a Testcontainers MySQL `8.4` integration test. When Docker is available, it starts with an
empty temporary database, applies Flyway, lets Hibernate validate the mapped entities, and checks the payment,
refund, inventory-reservation, and JDBC-session schema indexes. Local runs without Docker skip that integration test;
CI rejects a skipped container migration test.

For isolated local browser smoke tests, run `scripts/reset-e2e-database.sql`, start the API against `mall_e2e`, and
then apply `scripts/seed-demo-data.sql` to that database. This keeps role-session Playwright runs away from the normal
development `mall` schema.

Run the packaged API:

```powershell
java -jar .\target\my-mall-0.0.1-SNAPSHOT.jar --spring.profiles.active=production
```

Or build a container:

```powershell
docker build -t online-stone-api .
```

## WeChat Pay boundary

The database and service layer include payment attempts, immutable cart snapshots, coupon reservations, inventory
reservations, reconciled timeout release, the `POST /api/me/payments/wechat` orchestration boundary, and the public
`POST /api/payments/wechat/notify` callback.
The callback is exempt from browser CSRF checks but always passes through `WechatPaymentNotificationVerifier`.
After verification, it stores a deduplicated inbox record and returns immediately. A scheduled worker completes the
payment through the same locked, idempotent order-creation path used by reconciliation.
When `APP_WECHAT_PAY_ENABLED=false`, the unavailable adapters reject payment traffic. When enabled, the official
WeChat Pay Java SDK signs and validates `/v3/combine-transactions/native` and `/v3/combine-transactions/h5` requests,
verifies callback signatures, and decrypts AES-256-GCM notification resources. Each approved merchant must also have
a real `wechatSubMerchantId`; the demo seed uses placeholders that must never be used in production.

Verified success notifications are queued idempotently, then consume reserved inventory once, redeem reserved coupons,
create an order from the payment snapshot, and split delivery packages by merchant. Failed inbox processing remains
pending with an error message for retry. Each paid merchant group also
creates a `PENDING` profit-sharing record with persisted commission and platform-subsidy allocations. Merchants can
inspect the ledger with `GET /api/merchant/settlements`.

The scheduled reconciliation worker queries pending combined payments once a minute. Verified paid attempts complete
through the same idempotent path as callbacks. Expired unpaid attempts are closed remotely before local inventory and
coupon reservations are released; remote failures stay pending and are audited for retry.

The scheduled profit-sharing worker dispatches the persisted platform commission after the payment safety delay,
polls asynchronous provider results, and retains remote failures for audited retry. Zero-commission orders use the
provider finish-order operation so the secondary merchant funds are still released.

Platform coupon allocations are declared as sub-order subsidy amounts during checkout. The scheduled subsidy worker
retries provider subsidy creation idempotently before the related commission record is eligible for dispatch.

Administrators can request a full merchant-group refund with
`POST /api/admin/refunds/merchant-groups/{merchantOrderGroupId}` and inspect work orders with
`GET /api/admin/refunds`. The scheduled refund worker returns a completed platform commission when needed, applies the
user refund, returns a completed platform-coupon subsidy when needed, and polls the provider refund until it reaches a
terminal state. Remote failures retain their stable provider references for audited retry. Provider abnormal and
closed states are preserved for manual review. Partial product-return work orders remain a later iteration.

Certificates, keys, merchant
identifiers, notify URLs, and SMTP credentials must be injected as environment variables; never commit them to the
repository.
