// Hors connexion et mises à jour dans Chromium : node e2e/pwa.mjs (après `npm run build`).
// Petit serveur maison (sous /eps-timer/, cache HTTP 10 min comme GitHub Pages) qu'on peut couper.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const PORT = 4181;
const BASE = `http://localhost:${PORT}/eps-timer/`;
const SHOTS = process.env.SHOTS_DIR || 'e2e/screenshots';
mkdirSync(SHOTS, { recursive: true });
const site = mkdtempSync(join(tmpdir(), 'eps-timer-'));
cpSync('dist', site, { recursive: true });

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg', '.webmanifest': 'application/manifest+json' };
let server = null;
/** Fichiers demandés au serveur (hors pages et sw.js). */
const served = [];
const start = () =>
  new Promise((resolve) => {
    server = createServer((req, res) => {
      const path = normalize(decodeURIComponent(new URL(req.url, BASE).pathname)).replace(/^\/eps-timer\//, '');
      try {
        const body = readFileSync(join(site, path || 'index.html'));
        if (req.url.includes('?v=')) served.push(path);
        res.writeHead(200, { 'content-type': TYPES[extname(path || 'index.html')] ?? 'application/octet-stream', 'cache-control': 'max-age=600' });
        res.end(body);
      } catch {
        res.writeHead(404);
        res.end();
      }
    }).listen(PORT, resolve);
  });
const stop = () =>
  new Promise((resolve) => {
    server.closeAllConnections();
    server.close(resolve);
  });

let failures = 0;
async function check(name, fn) {
  try {
    await fn();
    console.log(`OK   ${name}`);
  } catch (e) {
    failures++;
    console.log(`ÉCHEC ${name} : ${e.message.split('\n')[0]}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

await start();
const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
const ready = () => page.getByText('Prête à fonctionner hors connexion.').waitFor({ timeout: 10000 });
const goOffline = async () => {
  await stop();
  await ctx.setOffline(true);
};
const goOnline = async () => {
  await start();
  await ctx.setOffline(false);
};

await check('première visite : tout est mis en cache', async () => {
  await page.goto(BASE);
  await ready();
  const manifest = await page.evaluate(async () => (await fetch('./manifest.webmanifest')).json());
  assert(manifest.icons.length === 3 && manifest.start_url === './', 'manifeste incomplet');
  await page.screenshot({ path: `${SHOTS}/accueil-hors-ligne.png`, fullPage: true });
});

await check('sans réseau : rechargement, 12 voix, logo, modes, enregistrement, séance', async () => {
  await goOffline();
  await page.reload();
  await ready();
  const bad = await page.evaluate(async () => {
    const ids = ['preparation', 'trois', 'deux', 'un', 'go', 'effort', 'recuperation', 'repos', 'transition', 'atelier-suivant', 'derniere-serie', 'fin-de-seance'];
    const out = [];
    for (const f of [...ids.map((i) => `voix/${i}.mp3`), 'logo-outils-eps.png', 'icon-maskable-512.png']) {
      const r = await fetch(`./${f}`).catch(() => null);
      if (!r || !r.ok) out.push(f);
    }
    return out;
  });
  assert(bad.length === 0, `absents hors ligne : ${bad.join(', ')}`);
  await page.goto(BASE + '#/tabata');
  await page.reload();
  await page.getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.getByRole('dialog').getByRole('textbox').fill('Tabata hors ligne');
  await page.getByRole('dialog').getByRole('button', { name: 'Enregistrer' }).click();
  await page.goto(BASE + '#/programmes');
  await page.reload();
  await page.getByText('Tabata hors ligne').waitFor({ timeout: 4000 });
  await page.getByRole('button', { name: 'Démarrer' }).first().click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Arrêter' }).click();
});

await check('caches vidés par une autre appli : signalé hors ligne, réparé en ligne', async () => {
  await page.goto(BASE);
  await ready();
  await page.evaluate(async () => {
    for (const k of await caches.keys()) await caches.delete(k);
    await caches.open('autre-appli-v1');
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.getByText('Pas prête hors connexion').waitFor({ timeout: 5000 });
  await page.screenshot({ path: `${SHOTS}/accueil-pas-prete.png`, fullPage: true });
  await goOnline();
  await ready();
  await goOffline();
  await page.reload();
  await ready();
  await goOnline();
});

await check('mise à jour : proposée, bloquée pendant une séance, puis appliquée sans perte', async () => {
  // Simule une nouvelle publication : page modifiée, empreinte et nom de cache changés.
  const html = readFileSync(join(site, 'index.html'), 'utf8').replace('<title>EPS TIMER</title>', '<title>EPS TIMER nouvelle</title>');
  writeFileSync(join(site, 'index.html'), html);
  const sw = readFileSync(join(site, 'sw.js'), 'utf8');
  const rev = createHash('sha256').update(html).digest('hex').slice(0, 12);
  const id = (await page.evaluate(() => caches.keys())).find((n) => n.startsWith('eps-timer-')).slice('eps-timer-'.length);
  assert(sw.includes(`"${id}"`), 'nom de cache introuvable dans sw.js');
  const next = sw.replace(/("url":"index\.html","rev":")\w+/, `$1${rev}`).replace(`"${id}"`, '"nouvelleversion"');
  writeFileSync(join(site, 'sw.js'), next);
  served.length = 0;
  await page.goto(BASE + '#/minuteur');
  await page.getByRole('button', { name: 'Démarrer' }).click();
  await page.waitForSelector('.seance');
  await page.evaluate(() => (window.location.hash = '#/'));
  await page.getByRole('button', { name: 'Revenir à la séance' }).waitFor();
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.getByText('Nouvelle version prête').waitFor({ timeout: 10000 });
  const button = page.getByRole('button', { name: 'Mettre à jour', exact: true });
  assert(await button.isDisabled(), 'mise à jour possible pendant une séance');
  assert((await page.title()) === 'EPS TIMER', 'la page a changé toute seule');
  await page.getByRole('button', { name: 'Revenir à la séance' }).click();
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Arrêter' }).click();
  await page.evaluate(() => (window.location.hash = '#/'));
  await page.screenshot({ path: `${SHOTS}/accueil-mise-a-jour.png`, fullPage: true });
  await Promise.all([page.waitForEvent('load'), button.click()]);
  await page.waitForFunction(() => document.title === 'EPS TIMER nouvelle', null, { timeout: 5000 });
  await ready();
  const names = await page.evaluate(() => caches.keys());
  assert(names.filter((n) => n.startsWith('eps-timer-')).length === 1, `anciens caches : ${names}`);
  assert(names.includes('autre-appli-v1'), 'le cache d’une voisine a été supprimé');
  assert(served.join() === 'index.html', `téléchargés à la mise à jour : ${served}`);
  await goOffline();
  await page.goto(BASE + '#/programmes');
  await page.reload();
  await page.getByText('Tabata hors ligne').waitFor({ timeout: 4000 });
  assert((await page.title()) === 'EPS TIMER nouvelle', 'nouvelle version absente hors ligne');
  await goOnline();
});

await check('page périmée servie pendant une mise à jour : refusée, l’ancienne version reste', async () => {
  const html = readFileSync(join(site, 'index.html'), 'utf8');
  const sw = readFileSync(join(site, 'sw.js'), 'utf8');
  // Publication annoncée avec une page différente, mais le serveur livre encore une page périmée.
  writeFileSync(join(site, 'sw.js'), sw.replace(/("url":"index\.html","rev":")\w+/, '$1000000000000').replace('"nouvelleversion"', '"troisieme"'));
  writeFileSync(join(site, 'index.html'), html.replace('nouvelle', 'périmée'));
  await page.goto(BASE);
  await ready();
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));
  await page.waitForTimeout(2000);
  assert(!(await page.getByText('Nouvelle version prête').isVisible()), 'une page périmée a été acceptée');
  await goOffline();
  await page.reload();
  await ready();
  assert((await page.title()) === 'EPS TIMER nouvelle', 'version précédente perdue');
  await goOnline();
  writeFileSync(join(site, 'index.html'), html);
  writeFileSync(join(site, 'sw.js'), sw);
});

await check('fichier effacé appli ouverte : « Prête » disparaît dès le retour à l’accueil', async () => {
  await page.goto(BASE);
  await ready();
  await goOffline();
  await page.evaluate(async () => {
    for (const k of await caches.keys()) await (await caches.open(k)).delete(new URL('voix/go.mp3', location.href).href);
    location.hash = '#/sons';
  });
  await page.evaluate(() => (location.hash = '#/'));
  await page.getByText('Pas prête hors connexion').waitFor({ timeout: 5000 });
  await goOnline();
  await ready();
});

await check('deux onglets : chacun garde les programmes de l’autre', async () => {
  const two = await ctx.newPage();
  await two.goto(BASE + '#/programmes');
  await page.goto(BASE + '#/bibliotheque');
  // La liste se charge après la page : compter trop tôt donnerait 0.
  await two.locator('.carte-programme').first().waitFor({ timeout: 5000 });
  const before = await two.locator('.carte-programme').count();
  await page.getByRole('button', { name: /^Ajouter « /  }).first().click();
  await two.waitForFunction((n) => document.querySelectorAll('.carte-programme').length === n + 1, before, { timeout: 5000 });
  await two.getByRole('button', { name: /en favori/ }).first().click();
  await two.reload();
  await two.locator('.carte-programme').nth(before).waitFor({ timeout: 4000 });
  await two.close();
});

await check('iPhone non installé : consignes d’installation et d’export', async () => {
  const phone = await browser.newContext({
    viewport: { width: 390, height: 844 },
    userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  });
  const p = await phone.newPage();
  await p.goto(BASE);
  await p.getByRole('heading', { name: 'Installer sur iPhone ou iPad' }).waitFor({ timeout: 5000 });
  await p.screenshot({ path: `${SHOTS}/accueil-iphone.png`, fullPage: true });
  await p.getByRole('button', { name: 'Fermer l’encart d’installation' }).click();
  await p.reload();
  await p.getByRole('heading', { name: 'EPS TIMER' }).waitFor();
  assert((await p.getByRole('heading', { name: 'Installer sur iPhone ou iPad' }).count()) === 0, 'encart revenu après fermeture');
  await phone.close();
});

await check('première installation coupée par le réseau : reprise au retour', async () => {
  const other = await browser.newContext();
  const p = await other.newPage();
  const logo = join(site, 'logo-outils-eps.png');
  const saved = readFileSync(logo);
  rmSync(logo); // un fichier manque : l'installation doit échouer entièrement
  await p.goto(BASE);
  await p.getByText('Pas prête hors connexion').waitFor({ timeout: 10000 });
  writeFileSync(logo, saved);
  await p.evaluate(() => window.dispatchEvent(new Event('online')));
  await p.getByText('Prête à fonctionner hors connexion.').waitFor({ timeout: 10000 });
  await other.close();
});

await check('bouton « Rechercher une mise à jour »', async () => {
  await page.goto(BASE);
  await ready();
  await page.getByRole('button', { name: 'Rechercher une mise à jour' }).click();
  await page.getByText('L’appli est à jour.').waitFor({ timeout: 5000 });
  await page.screenshot({ path: `${SHOTS}/accueil-recherche-maj.png`, fullPage: true });
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Rechercher une mise à jour' }).click();
  await page.getByRole('dialog').getByText('L’appli est à jour.').waitFor({ timeout: 5000 });
});

await check('aucune erreur JavaScript', async () => {
  assert(errors.length === 0, errors.join(' | '));
});

await browser.close();
await stop();
console.log(failures === 0 ? '\nHors connexion : tout est OK.' : `\n${failures} parcours en échec.`);
process.exit(failures === 0 ? 0 : 1);
