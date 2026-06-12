import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const failures = [];

const readText = (path) => readFileSync(resolve(root, path), 'utf8');
const readJson = (path) => JSON.parse(readText(path));

const expect = (condition, message) => {
  if (!condition) failures.push(message);
};

const expectText = (path, pattern, message) => {
  const text = readText(path);
  expect(pattern.test(text), `${path}: ${message}`);
};

const packageJson = readJson('package.json');
expect(packageJson.engines?.node === '24.x', 'package.json: engines.node must stay pinned to 24.x');
expect(packageJson.scripts?.build === 'react-router build', 'package.json: build must use React Router build');
expect(packageJson.scripts?.['check:bundle-budget'], 'package.json: bundle budget check script is required');
expect(packageJson.scripts?.['test:e2e'], 'package.json: Playwright smoke script is required');

const vercelConfig = readJson('vercel.json');
expect(vercelConfig.outputDirectory === 'build/client', 'vercel.json: outputDirectory must be build/client');
expect(
  Array.isArray(vercelConfig.rewrites)
    && vercelConfig.rewrites.some((rewrite) => rewrite.source === '/(.*)' && rewrite.destination === '/index.html'),
  'vercel.json: SPA fallback rewrite to /index.html is required',
);

expectText('server/Dockerfile', /FROM eclipse-temurin:17-jdk AS build/, 'Docker build stage must use Java 17 JDK');
expectText('server/Dockerfile', /FROM eclipse-temurin:17-jre/, 'Docker runtime stage must use Java 17 JRE');
expectText('server/Dockerfile', /COPY --from=build \/app\/target\/\*\.jar app\.jar/, 'Docker runtime must copy the packaged API jar');
expectText('server/Dockerfile', /EXPOSE 8080/, 'Docker image must expose the API port');
expectText(
  'server/Dockerfile',
  /ENTRYPOINT \["java", "-jar", "app\.jar", "--spring\.profiles\.active=production"\]/,
  'Docker entrypoint must force the production Spring profile',
);

expectText('server/src/main/resources/application.yml', /ddl-auto:\s*validate/, 'Hibernate ddl-auto must remain validate');
expectText('server/src/main/resources/application.yml', /store-type:\s*jdbc/, 'Spring Session must use JDBC storage');
expectText('server/src/main/resources/application.yml', /http-only:\s*true/, 'session cookie must stay HttpOnly');
expectText('server/src/main/resources/application.yml', /same-site:\s*lax/, 'session cookie SameSite policy must stay explicit');
expectText(
  'server/src/main/resources/application.yml',
  /allowed-origins:\s*\$\{APP_ALLOWED_ORIGINS:http:\/\/localhost:3000\}/,
  'development CORS must keep an explicit origin allow-list default',
);

expectText('server/src/main/resources/application-production.yml', /url:\s*\$\{JDBC_DATABASE_URL\}/, 'production database URL must be required');
expectText('server/src/main/resources/application-production.yml', /username:\s*\$\{JDBC_DATABASE_USERNAME\}/, 'production database username must be required');
expectText('server/src/main/resources/application-production.yml', /password:\s*\$\{JDBC_DATABASE_PASSWORD\}/, 'production database password must be required');
expectText('server/src/main/resources/application-production.yml', /baseline-on-migrate:\s*false/, 'production Flyway baseline-on-migrate must be false');
expectText('server/src/main/resources/application-production.yml', /secure:\s*true/, 'production session cookie must be Secure');
expectText(
  'server/src/main/resources/application-production.yml',
  /domain:\s*\$\{SESSION_COOKIE_DOMAIN:\.example\.com\}/,
  'production session cookie must default to the shared example.com parent domain',
);
expectText(
  'server/src/main/resources/application-production.yml',
  /allowed-origins:\s*\$\{APP_ALLOWED_ORIGINS:https:\/\/shop\.example\.com\}/,
  'production CORS must default to the storefront origin only',
);

for (const variable of [
  'JDBC_DATABASE_URL',
  'JDBC_DATABASE_USERNAME',
  'JDBC_DATABASE_PASSWORD',
  'APP_ALLOWED_ORIGINS',
  'SESSION_COOKIE_DOMAIN',
  'APP_WECHAT_PAY_ENABLED',
  'WECHAT_PAY_API_V3_KEY',
  'SMTP_HOST',
]) {
  expectText('server/README.md', new RegExp(`\\\`${variable}\\\``), `server README must document ${variable}`);
}

if (failures.length > 0) {
  console.error('Deployment configuration check failed:');
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log('Deployment configuration is aligned with the production baseline.');
