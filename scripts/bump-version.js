/** @format */
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const skip = new Set(['node_modules', 'tests', 'scripts', 'telegram-relay', 'assets', 'docs', '.git', '.idea']);

function modules(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return skip.has(name) ? [] : modules(path);
    return name.endsWith('.js') ? ['./' + relative(root, path).split(sep).join('/')] : [];
  });
}

const now = new Date();
const pad = (n) => String(n).padStart(2, '0');
const version = `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}`;

const imports = Object.fromEntries(modules(root).sort().map((file) => [file, `${file}?v=${version}`]));
const importMap = JSON.stringify({ imports }, null, 2).replace(/\n/g, '\n    ');

const htmlPath = join(root, 'index.html');
const html = readFileSync(htmlPath, 'utf8')
  .replace(/<script type="importmap">[\s\S]*?<\/script>/, `<script type="importmap">\n    ${importMap}\n    </script>`)
  .replace(/(style-calc\.css|js_App-calc\.js)\?v=\w+/g, `$1?v=${version}`);
writeFileSync(htmlPath, html);
console.log(`version ${version}: ${Object.keys(imports).length} modules + style-calc.css`);
