import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';

const root = process.cwd();
const failures = [];

const exists = (path) => existsSync(resolve(root, path));
const isDirectory = (path) => exists(path) && statSync(resolve(root, path)).isDirectory();
const fail = (message) => failures.push(message);

for (const directory of [
  'docs/architecture',
  'scripts',
  'server/src/main/java/ru/kroblus/my_mall/api',
  'server/src/main/java/ru/kroblus/my_mall/config',
  'server/src/main/java/ru/kroblus/my_mall/dto',
  'server/src/main/java/ru/kroblus/my_mall/entity',
  'server/src/main/java/ru/kroblus/my_mall/repository',
  'server/src/main/java/ru/kroblus/my_mall/security',
  'server/src/main/java/ru/kroblus/my_mall/service',
  'server/src/main/resources/db/migration',
  'src/admin',
  'src/api',
  'src/features',
  'src/pages',
  'src/routes',
  'src/shared',
  'src/shared/config',
  'src/shared/lib',
  'tests/e2e',
]) {
  if (!isDirectory(directory)) {
    fail(`Missing required project directory: ${directory}`);
  }
}

for (const file of [
  'docs/architecture/backend-structure.md',
  'docs/architecture/project-structure.md',
  'scripts/check-backend-structure.mjs',
  'src/features/README.md',
  'src/shared/README.md',
]) {
  if (!exists(file)) {
    fail(`Missing structure documentation file: ${file}`);
  }
}

for (const legacyDirectory of [
  'src/constants',
  'src/data',
  'src/router',
  'src/utils',
]) {
  if (exists(legacyDirectory)) {
    fail(`Legacy catch-all directory should not be recreated: ${legacyDirectory}`);
  }
}

if (failures.length > 0) {
  console.error('Project structure check failed:');
  for (const failure of failures) {
    console.error(`- ${failure}`);
  }
  process.exit(1);
}

console.log('Project structure matches the commercial baseline.');
