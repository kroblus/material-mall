import { readFileSync } from 'node:fs';
import { resolve, sep } from 'node:path';
import { gzipSync } from 'node:zlib';

const budgetKiB = Number(process.env.MAIN_JS_GZIP_BUDGET_KIB || 350);
const buildDirectory = resolve('build', 'client');
const indexHtml = readFileSync(resolve(buildDirectory, 'index.html'), 'utf8');

const initialScripts = [...indexHtml.matchAll(/<script\b[^>]*>/g)]
  .map(([tag]) => ({
    type: tag.match(/\btype=["']([^"']+)["']/)?.[1],
    source: tag.match(/\bsrc=["']([^"']+)["']/)?.[1],
  }))
  .filter(({ type, source }) => type === 'module' && source)
  .map(({ source }) => source);

const modulePreloads = [...indexHtml.matchAll(/<link\b[^>]*>/g)]
  .map(([tag]) => ({
    relation: tag.match(/\brel=["']([^"']+)["']/)?.[1],
    source: tag.match(/\bhref=["']([^"']+)["']/)?.[1],
  }))
  .filter(({ relation, source }) => relation?.split(/\s+/).includes('modulepreload') && source)
  .map(({ source }) => source);

const initialModules = [...new Set([...initialScripts, ...modulePreloads])];

if (initialModules.length === 0) {
  throw new Error('No initial JavaScript modules were found in build/client/index.html.');
}

const gzipBytes = initialModules.reduce((total, source) => {
  const absolutePath = resolve(buildDirectory, source.replace(/^\/+/, ''));
  if (!absolutePath.startsWith(`${buildDirectory}${sep}`)) {
    throw new Error(`Initial script resolves outside build directory: ${source}`);
  }
  return total + gzipSync(readFileSync(absolutePath)).byteLength;
}, 0);

const gzipKiB = gzipBytes / 1024;
console.log(`Initial JS gzip: ${gzipKiB.toFixed(2)} KiB / ${budgetKiB.toFixed(2)} KiB`);
console.log(`Initial modules: ${initialModules.join(', ')}`);

if (gzipKiB > budgetKiB) {
  throw new Error(`Initial JS gzip exceeds the ${budgetKiB.toFixed(2)} KiB budget.`);
}
