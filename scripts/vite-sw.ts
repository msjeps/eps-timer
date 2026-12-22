/**
 * Greffon Vite maison (pas de dépendance) : après la construction, écrit dans
 * dist/sw.js la liste de tous les fichiers à garder hors connexion, avec leur
 * empreinte. Le nom du cache change dès qu'un seul fichier change.
 */
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import type { Plugin } from 'vite';

const hash = (data: string | Buffer) => createHash('sha256').update(data).digest('hex').slice(0, 12);

function listFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((d) => {
    if (d.name.startsWith('.')) return [];
    const p = join(dir, d.name);
    return d.isDirectory() ? listFiles(p) : [p];
  });
}

export function serviceWorker(): Plugin {
  let outDir = 'dist';
  return {
    name: 'eps-timer-sw',
    apply: 'build',
    configResolved(c) {
      outDir = join(c.root, c.build.outDir);
    },
    closeBundle() {
      const swPath = join(outDir, 'sw.js');
      const code = readFileSync(swPath, 'utf8');
      const entries = listFiles(outDir)
        .filter((p) => p !== swPath)
        .map((p) => {
          const data = readFileSync(p);
          return { url: relative(outDir, p).split(sep).join('/'), rev: hash(data), size: data.length };
        })
        .sort((a, b) => a.url.localeCompare(b.url));
      if (!code.includes('__PRECACHE_MANIFEST__') || !code.includes('__BUILD_ID__')) {
        throw new Error('sw.js : repères de remplacement introuvables');
      }
      const list = JSON.stringify(entries);
      const out = code
        .replace(/__PRECACHE_MANIFEST__/g, () => list)
        .replace(/__BUILD_ID__/g, () => JSON.stringify(hash(list + code)));
      writeFileSync(swPath, out);
    },
  };
}
