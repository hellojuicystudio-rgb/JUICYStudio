import { existsSync, readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

const dist = resolve('dist');
const pages = ['index.html', 'castro.html'];
const failures = [];

for (const page of pages) {
  const htmlPath = resolve(dist, page);

  if (!existsSync(htmlPath)) {
    failures.push('Build não gerou ' + page);
    continue;
  }

  const html = readFileSync(htmlPath, 'utf8');

  if (/\.\.\/src\/|(?:src|href)=["'][^"']*\/src\//.test(html)) {
    failures.push(page + ' ainda referencia arquivos-fonte que não são publicados');
  }

  const references = [...html.matchAll(/(?:src|href)=["']([^"']+)["']/g)]
    .map((match) => match[1])
    .filter((value) => !/^(?:https?:|data:|#|\/\/)/i.test(value));

  for (const reference of references) {
    const assetPath = resolve(dirname(htmlPath), decodeURIComponent(reference.split(/[?#]/)[0]));
    if (!assetPath.startsWith(dist) || !existsSync(assetPath)) {
      failures.push(page + ' referencia um arquivo ausente: ' + reference);
    }
  }
}

if (failures.length) {
  for (const failure of failures) console.error('FAIL: ' + failure);
  process.exitCode = 1;
} else {
  console.log('Build verificado: index.html, castro.html e todos os assets locais existem.');
}
