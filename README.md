# Online Stone

Online Stone is a React Router Framework Mode SPA with a Spring Boot API in `server/`.

## Local development

Requirements:

- Node.js 24 LTS
- Java 17
- MySQL 8

Useful commands:

```powershell
npm install
npm run start:client
npm run start:server
```

`npm run start:client` serves the React Router development app at `http://localhost:3000` and proxies `/api` requests to
`http://localhost:8080`. `npm run dev` opens both processes in separate PowerShell windows.

## Verification

```powershell
npm audit --audit-level=low
npm run typecheck
npm run check:structure
npm run check:backend-structure
npm run check:deployment
npm run check:i18n
npm test
npm run build
npm run check:bundle-budget
npm run test:e2e
Set-Location server
.\mvnw.cmd test
```

`npm run test:e2e` runs the lightweight browser checks and starts the React Router development server automatically.

For a local four-role browser smoke without touching the development `mall` database:

1. Run `server/scripts/reset-e2e-database.sql` with a local MySQL administrator.
2. Start the API on port `8081` with `JDBC_DATABASE_URL=jdbc:mysql://127.0.0.1:3306/mall_e2e?serverTimezone=UTC`.
3. Run `server/scripts/seed-demo-data.sql` against `mall_e2e`.
4. Set `E2E_FULLSTACK=true` and `E2E_API_PROXY_TARGET=http://127.0.0.1:8081`.
5. Run `npm run test:e2e:fullstack`.

CI runs the same seeded role checks against an ephemeral MySQL service and a real packaged API.

## Deployment

The frontend builds as a static SPA in `build/client` and can be deployed to Vercel. `vercel.json` keeps
client-side routes working after a direct page load.
Set `VITE_API_BASE_URL=https://api.example.com` for the production frontend.

Build the API container from `server/`:

```powershell
docker build -t online-stone-api .
```

The API uses Flyway migrations, JDBC-backed Spring sessions, CSRF protection, and an exact CORS allow-list.
See `server/README.md` for required environment variables and database initialization.

The repository includes the local transaction foundation for WeChat Pay: merchant onboarding status, payment
attempts, immutable cart snapshots, coupon and inventory reservations, timeout cleanup, commission settings, a
callback endpoint, idempotent reserved-stock consumption, and paid-order delivery-package creation. Paid merchant
groups also produce settlement, profit-sharing, platform-subsidy, and refund work-order ledgers for the merchant and
administrator dashboards.

The API contains production-boundary adapters for WeChat Pay request signing, certificate/public-key callback
verification, AES-256-GCM notification decryption, reconciliation, profit sharing, subsidy dispatch, and grouped
refunds. Keep `APP_WECHAT_PAY_ENABLED=false` until the platform account, sub-merchant onboarding, certificates,
APIv3 key, SMTP credentials, and approved `shop.example.com` / `api.example.com` domains are configured with real
environment variables.
