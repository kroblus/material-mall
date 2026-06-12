import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import process from 'node:process';

const root = process.cwd();
const sourceBase = 'server/src/main/java/ru/kroblus/my_mall';
const testBase = 'server/src/test/java/ru/kroblus/my_mall';
const basePackage = 'ru.kroblus.my_mall';
const failures = [];

const toPath = (path) => resolve(root, path);
const exists = (path) => existsSync(toPath(path));
const isDirectory = (path) => exists(path) && statSync(toPath(path)).isDirectory();
const fail = (message) => failures.push(message);

const requiredDirectories = [
  'server/scripts',
  sourceBase,
  `${sourceBase}/api`,
  `${sourceBase}/api/admin`,
  `${sourceBase}/api/auth`,
  `${sourceBase}/api/catalog`,
  `${sourceBase}/api/commerce`,
  `${sourceBase}/api/delivery`,
  `${sourceBase}/api/engagement`,
  `${sourceBase}/api/merchant`,
  `${sourceBase}/api/notification`,
  `${sourceBase}/api/payment`,
  `${sourceBase}/api/refund`,
  `${sourceBase}/api/settlement`,
  `${sourceBase}/api/user`,
  `${sourceBase}/config`,
  `${sourceBase}/dto`,
  `${sourceBase}/dto/request`,
  `${sourceBase}/dto/response`,
  `${sourceBase}/dto/validation`,
  `${sourceBase}/entity`,
  `${sourceBase}/exception`,
  `${sourceBase}/repository`,
  `${sourceBase}/security`,
  `${sourceBase}/service`,
  `${sourceBase}/service/admin`,
  `${sourceBase}/service/auth`,
  `${sourceBase}/service/catalog`,
  `${sourceBase}/service/commerce`,
  `${sourceBase}/service/delivery`,
  `${sourceBase}/service/engagement`,
  `${sourceBase}/service/merchant`,
  `${sourceBase}/service/notification`,
  `${sourceBase}/service/payment`,
  `${sourceBase}/service/payout`,
  `${sourceBase}/service/refund`,
  `${sourceBase}/service/settlement`,
  `${sourceBase}/service/user`,
  'server/src/main/resources/db/migration',
  `${testBase}/api`,
  `${testBase}/api/delivery`,
  `${testBase}/api/payment`,
  `${testBase}/config`,
  `${testBase}/integration`,
  `${testBase}/security`,
  `${testBase}/service`,
  `${testBase}/service/admin`,
  `${testBase}/service/commerce`,
  `${testBase}/service/delivery`,
  `${testBase}/service/merchant`,
  `${testBase}/service/notification`,
  `${testBase}/service/payment`,
  `${testBase}/service/payout`,
  `${testBase}/service/refund`,
  `${testBase}/service/settlement`,
  `${testBase}/service/user`,
];

const requiredFiles = [
  'docs/architecture/backend-structure.md',
  'server/.dockerignore',
  'server/Dockerfile',
  'server/README.md',
  'server/pom.xml',
  'server/src/main/resources/application.yml',
  'server/src/main/resources/application-production.yml',
  'server/src/main/resources/db/migration/V1__baseline_schema.sql',
  'server/scripts/reset-schema.sql',
  'server/scripts/reset-e2e-database.sql',
  'server/scripts/seed-demo-data.sql',
  `${sourceBase}/package-info.java`,
  `${sourceBase}/api/package-info.java`,
  `${sourceBase}/api/admin/package-info.java`,
  `${sourceBase}/api/auth/package-info.java`,
  `${sourceBase}/api/catalog/package-info.java`,
  `${sourceBase}/api/commerce/package-info.java`,
  `${sourceBase}/api/delivery/package-info.java`,
  `${sourceBase}/api/engagement/package-info.java`,
  `${sourceBase}/api/merchant/package-info.java`,
  `${sourceBase}/api/notification/package-info.java`,
  `${sourceBase}/api/payment/package-info.java`,
  `${sourceBase}/api/refund/package-info.java`,
  `${sourceBase}/api/settlement/package-info.java`,
  `${sourceBase}/api/user/package-info.java`,
  `${sourceBase}/config/package-info.java`,
  `${sourceBase}/dto/package-info.java`,
  `${sourceBase}/dto/request/package-info.java`,
  `${sourceBase}/dto/response/package-info.java`,
  `${sourceBase}/dto/validation/package-info.java`,
  `${sourceBase}/entity/package-info.java`,
  `${sourceBase}/exception/package-info.java`,
  `${sourceBase}/repository/package-info.java`,
  `${sourceBase}/security/package-info.java`,
  `${sourceBase}/service/package-info.java`,
  `${sourceBase}/service/admin/package-info.java`,
  `${sourceBase}/service/auth/package-info.java`,
  `${sourceBase}/service/catalog/package-info.java`,
  `${sourceBase}/service/commerce/package-info.java`,
  `${sourceBase}/service/delivery/package-info.java`,
  `${sourceBase}/service/engagement/package-info.java`,
  `${sourceBase}/service/merchant/package-info.java`,
  `${sourceBase}/service/notification/package-info.java`,
  `${sourceBase}/service/payment/package-info.java`,
  `${sourceBase}/service/payout/package-info.java`,
  `${sourceBase}/service/refund/package-info.java`,
  `${sourceBase}/service/settlement/package-info.java`,
  `${sourceBase}/service/user/package-info.java`,
];

const forbiddenDirectories = [
  `${sourceBase}/controller`,
  `${sourceBase}/controllers`,
  `${sourceBase}/dao`,
  `${sourceBase}/mapper`,
  `${sourceBase}/model`,
  `${sourceBase}/rest`,
  `${sourceBase}/util`,
  `${sourceBase}/utils`,
];

const walk = (directory, result = []) => {
  if (!existsSync(directory)) return result;

  for (const entry of readdirSync(directory)) {
    const entryPath = join(directory, entry);
    const entryStat = statSync(entryPath);
    if (entryStat.isDirectory()) {
      walk(entryPath, result);
    } else {
      result.push(entryPath);
    }
  }

  return result;
};

const expectedPackageFor = (filePath, basePath) => {
  const directory = relative(basePath, filePath).split(sep).slice(0, -1).filter(Boolean);
  return [basePackage, ...directory].join('.');
};

const assertJavaPackages = (basePath) => {
  const absoluteBase = toPath(basePath);
  for (const filePath of walk(absoluteBase).filter((file) => file.endsWith('.java'))) {
    const source = readFileSync(filePath, 'utf8');
    const match = source.match(/^\s*package\s+([A-Za-z0-9_.]+)\s*;/m);
    const displayPath = relative(root, filePath).replaceAll(sep, '/');
    if (!match) {
      fail(`Missing Java package declaration: ${displayPath}`);
      continue;
    }

    const expectedPackage = expectedPackageFor(filePath, absoluteBase);
    if (match[1] !== expectedPackage) {
      fail(`Package mismatch in ${displayPath}: expected ${expectedPackage}, found ${match[1]}`);
    }
  }
};

const assertNaming = (directory, suffix, description) => {
  const absoluteDirectory = toPath(directory);
  for (const filePath of walk(absoluteDirectory).filter((file) => file.endsWith('.java'))) {
    const fileName = filePath.split(sep).at(-1);
    if (fileName === 'package-info.java') continue;
    if (!fileName.endsWith(suffix)) {
      fail(`${description} must end with ${suffix}: ${relative(root, filePath).replaceAll(sep, '/')}`);
    }
  }
};

const assertOnlyPackageInfoAtRoot = (directory, description) => {
  const absoluteDirectory = toPath(directory);
  if (!existsSync(absoluteDirectory)) return;

  const directJavaFiles = readdirSync(absoluteDirectory, { withFileTypes: true })
    .filter((entry) => entry.isFile() && entry.name.endsWith('.java'))
    .map((entry) => entry.name)
    .filter((fileName) => fileName !== 'package-info.java');

  if (directJavaFiles.length) {
    fail(`${description} root must only contain package-info.java; move classes into a domain subpackage: ${directJavaFiles.join(', ')}`);
  }
};

for (const directory of requiredDirectories) {
  if (!isDirectory(directory)) {
    fail(`Missing required backend directory: ${directory}`);
  }
}

for (const file of requiredFiles) {
  if (!exists(file)) {
    fail(`Missing required backend file: ${file}`);
  }
}

for (const directory of forbiddenDirectories) {
  if (exists(directory)) {
    fail(`Legacy backend package should not be recreated: ${directory}`);
  }
}

assertJavaPackages(sourceBase);
assertJavaPackages(testBase);
assertNaming(`${sourceBase}/api`, 'Api.java', 'API controller');
assertNaming(`${sourceBase}/repository`, 'Repository.java', 'Repository');
assertOnlyPackageInfoAtRoot(`${sourceBase}/api`, 'API');
assertOnlyPackageInfoAtRoot(`${sourceBase}/service`, 'Service');

const migrationFiles = walk(toPath('server/src/main/resources/db/migration'))
  .filter((file) => file.endsWith('.sql'))
  .map((file) => relative(root, file).replaceAll(sep, '/'));
for (const migrationFile of migrationFiles) {
  if (!/\/V[0-9]+__.+\.sql$/.test(migrationFile)) {
    fail(`Flyway migration must use V{number}__description.sql naming: ${migrationFile}`);
  }
}

const productionConfig = exists('server/src/main/resources/application-production.yml')
  ? readFileSync(toPath('server/src/main/resources/application-production.yml'), 'utf8')
  : '';
if (/ddl-auto\s*:\s*(update|create|create-drop)/i.test(productionConfig)) {
  fail('Production profile must not allow Hibernate ddl-auto update/create/create-drop.');
}

if (failures.length > 0) {
  console.error('Backend structure check failed:');
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log('Backend structure matches the commercial baseline.');
