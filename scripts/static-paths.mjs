import { readdirSync, existsSync, copyFileSync } from 'node:fs';
import path from 'node:path';

// On Windows Next may emit nested segment paths while the browser requests dotted names.
for (const relative of readdirSync('out', {recursive:true})) {
  const parts = relative.split(path.sep);
  const start = parts.findIndex(part => part.startsWith('__next.'));
  if (start < 0 || start === parts.length-1 || !relative.endsWith('.txt')) continue;
  const alias = path.join('out', ...parts.slice(0,start), parts.slice(start).join('.'));
  if (!existsSync(alias)) copyFileSync(path.join('out',relative), alias);
}
