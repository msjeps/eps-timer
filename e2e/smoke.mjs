// Parcours de bout en bout dans un vrai navigateur (Chromium) : node e2e/smoke.mjs
// Prérequis : `npm run build` puis le script lance `vite preview` lui-même.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const PORT = 4179;
const BASE = `http://localhost:${PORT}/`;
const SHOTS = process.env.SHOTS_DIR || 'e2e/screenshots';
mkdirSync(SHOTS, { recursive: true });

const server = spawn('npx', ['vite', 'preview', '--port', String(PORT), '--strictPort'], { stdio: 'pipe', detached: true });
const stopServer = () => {
  try {
    process.kill(-server.pid);
  } catch {
    /* déjà arrêté */
  }
};
await new Promise((resolve, reject) => {
  const t = setTimeout(() => reject(new Error('preview ne démarre pas')), 15000);
  server.stdout.on('data', (d) => {
    if (String(d).includes(String(PORT))) {
      clearTimeout(t);
      resolve();
    }
  });
});

let failures = 0;
const results = [];
async function check(name, fn) {
  try {
    await fn();
    results.push(`OK   ${name}`);
  } catch (e) {
    failures++;
    results.push(`ÉCHEC ${name} : ${e.message.split('\n')[0]}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const browser = await chromium.launch();
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

await check('accueil : 6 modes, version, pied de page', async () => {
  await page.goto(BASE);
  await page.waitForSelector('.carte-mode');
  assert((await page.locator('.carte-mode').count()) === 6, '6 cartes attendues');
  assert(await page.getByText('Version 0.2').isVisible(), 'version absente');
  assert(await page.getByText('https://outils-eps.fr par Nathalie Prenois').isVisible(), 'pied de page absent');
  assert(await page.evaluate(() => document.body.classList.contains('mode-sombre')), 'thème sombre par défaut');
  await page.screenshot({ path: `${SHOTS}/accueil.png` });
});

await check('thème clair / sombre', async () => {
  await page.getByRole('button', { name: 'Passer en mode clair' }).click();
  assert(!(await page.evaluate(() => document.body.classList.contains('mode-sombre'))), 'mode clair non appliqué');
  await page.getByRole('button', { name: 'Passer en mode sombre' }).click();
});

await check('chronomètre : départ, tours, pause, réinitialisation', async () => {
  await page.getByRole('button', { name: /Chronomètre/ }).click();
  await page.getByRole('button', { name: 'Démarrer' }).click();
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: 'Tour', exact: true }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Tour', exact: true }).click();
  assert((await page.locator('.liste-tours li').count()) === 2, '2 tours attendus');
  await page.getByRole('button', { name: 'Pause' }).click();
  const a = await page.locator('.chrono-temps').textContent();
  await page.waitForTimeout(500);
  const b = await page.locator('.chrono-temps').textContent();
  assert(a === b, `le temps bouge en pause (${a} / ${b})`);
  assert(a >= '00:01.70' && a <= '00:02.50', `temps inattendu ${a}`);
  await page.screenshot({ path: `${SHOTS}/chrono.png` });
  await page.getByRole('button', { name: 'Réinitialiser' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Réinitialiser' }).click();
  assert((await page.locator('.chrono-temps').textContent()) === '00:00.00', 'remise à zéro');
  await page.getByRole('button', { name: 'Retour' }).click();
});

async function setTimer(sec, prep) {
  await page.evaluate(() => (window.location.hash = '#/minuteur'));
  await page.waitForSelector('#duree-h');
  await page.fill('#duree-h', '0');
  await page.press('#duree-h', 'Enter');
  await page.fill('#duree-m', '0');
  await page.press('#duree-m', 'Enter');
  await page.fill('#duree-s', String(sec));
  await page.press('#duree-s', 'Enter');
  await page.fill('#prepa-m', '0');
  await page.press('#prepa-m', 'Enter');
  await page.fill('#prepa-s', String(prep));
  await page.press('#prepa-s', 'Enter');
}

await check('minuteur : préparation → effort → fin de séance', async () => {
  await setTimer(3, 2);
  await page.screenshot({ path: `${SHOTS}/minuteur-reglages.png`, fullPage: true });
  await page.getByRole('button', { name: 'Démarrer' }).click();
  await page.waitForSelector('.seance');
  assert((await page.locator('.badge-phase').textContent()) === 'Préparation', 'préparation attendue');
  await page.screenshot({ path: `${SHOTS}/seance-preparation.png` });
  await page.waitForFunction(() => document.querySelector('.badge-phase')?.textContent === 'Effort', null, { timeout: 4000 });
  await page.screenshot({ path: `${SHOTS}/seance-effort.png` });
  await page.waitForSelector('text=Séance terminée', { timeout: 6000 });
  await page.screenshot({ path: `${SHOTS}/seance-fin.png` });
  await page.getByRole('button', { name: 'Terminer' }).click();
  assert(page.url().endsWith('#/minuteur'), 'retour au minuteur');
});

await check('séance : fond coloré par phase, pause, suivant, plein écran, arrêt confirmé', async () => {
  await setTimer(30, 5);
  await page.getByRole('button', { name: 'Démarrer' }).click();
  await page.waitForSelector('.seance');
  const bg = () => page.locator('.seance').evaluate((el) => getComputedStyle(el).backgroundColor);
  const bgPrepa = await bg();
  await page.getByRole('button', { name: 'Pause' }).click();
  const t1 = await page.locator('.seance-temps').textContent();
  await page.waitForTimeout(1300);
  const t2 = await page.locator('.seance-temps').textContent();
  assert(t1 === t2, 'le temps bouge en pause');
  assert((await page.locator('.badge-phase').textContent()).startsWith('Pause'), 'badge pause');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.badge-phase').textContent()) === 'Pause · Effort', 'suivant en pause → effort en pause');
  assert((await page.locator('.seance-temps').textContent()) === '00:30', 'durée complète');
  await page.waitForTimeout(400); // fin du fondu de couleur (0,3 s)
  assert((await bg()) !== bgPrepa, `le fond ne change pas entre préparation et effort (${bgPrepa})`);
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await page.getByRole('button', { name: 'Plein écran' }).click();
  assert(!(await page.locator('.seance-commandes').isVisible()), 'commandes masquées');
  await page.screenshot({ path: `${SHOTS}/seance-plein-ecran.png` });
  await page.mouse.click(600, 400);
  await page.mouse.click(600, 400);
  assert(await page.locator('.seance-commandes').isVisible(), 'commandes revenues après double toucher');
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Continuer' }).click();
  assert(await page.locator('.seance').isVisible(), 'annuler garde la séance');
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Arrêter' }).click();
  assert(page.url().endsWith('#/minuteur'), 'retour au minuteur après arrêt');
});

await check('reprise après fermeture brutale (rechargement)', async () => {
  await setTimer(40, 0);
  await page.getByRole('button', { name: 'Démarrer' }).click();
  await page.waitForTimeout(2200);
  await page.reload();
  await page.waitForSelector('text=Reprendre la séance interrompue ?');
  await page.getByRole('button', { name: 'Reprendre' }).click();
  await page.waitForSelector('.seance');
  const t = await page.locator('.seance-temps').textContent();
  assert(t === '00:38' || t === '00:37', `temps restant après reprise : ${t}`);
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Arrêter' }).click();
  await page.reload();
  assert(!(await page.getByText('Reprendre la séance interrompue ?').isVisible()), 'plus de reprise après arrêt');
});

await check('tablette Lenovo en paysage (1920×1200) et smartphone en portrait', async () => {
  const tab = await browser.newContext({ viewport: { width: 1920, height: 1200 }, deviceScaleFactor: 1 });
  const p = await tab.newPage();
  await p.goto(BASE + '#/minuteur');
  await p.getByRole('button', { name: 'Démarrer' }).click();
  await p.waitForSelector('.seance');
  await p.waitForTimeout(300);
  await p.screenshot({ path: `${SHOTS}/tablette-paysage.png` });
  const box = await p.locator('.seance-temps').boundingBox();
  assert(box && box.height > 400, `chiffres trop petits sur tablette (${box?.height}px)`);
  await tab.close();
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 });
  const q = await phone.newPage();
  await q.goto(BASE + '#/minuteur');
  await q.getByRole('button', { name: 'Démarrer' }).click();
  await q.waitForSelector('.seance');
  await q.screenshot({ path: `${SHOTS}/smartphone-portrait.png` });
  // La séance est en position fixe : on vérifie que chaque élément tient dans la largeur.
  const outside = await q.evaluate(() =>
    Array.from(document.querySelectorAll('.seance *'))
      .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
      .map((el) => el.className || el.tagName),
  );
  assert(outside.length === 0, `éléments coupés sur smartphone : ${outside.join(', ')}`);
  await phone.close();
});

await check('aucune erreur JavaScript', async () => {
  assert(errors.length === 0, errors.join(' | '));
});

await browser.close();
stopServer();
console.log(results.join('\n'));
console.log(failures === 0 ? '\nTous les parcours sont OK.' : `\n${failures} parcours en échec.`);
process.exit(failures === 0 ? 0 : 1);
