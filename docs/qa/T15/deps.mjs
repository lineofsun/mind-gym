import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
export const qa = path.dirname(fileURLToPath(import.meta.url));
export const root = path.resolve(qa, '../../..');
export const modules = path.join(root, 'web/node_modules');
export async function dependency(name, entry = 'dist/index.js') {
  const direct = path.join(modules, name, entry);
  if (fs.existsSync(direct)) return import(pathToFileURL(direct));
  const store = path.join(modules, '.pnpm');
  const prefix = name.replace('/', '+') + '@';
  const installed = fs.readdirSync(store).filter(n => n.startsWith(prefix)).sort().at(-1);
  if (!installed) throw new Error(`Missing installed dependency ${name}`);
  const packageRoot = path.join(store, installed, 'node_modules', name);
  let target = path.join(packageRoot, entry);
  if (!fs.existsSync(target)) {
    const pkg = JSON.parse(fs.readFileSync(path.join(packageRoot, 'package.json'), 'utf8'));
    target = path.join(packageRoot, pkg.main);
  }
  return import(pathToFileURL(target));
}
