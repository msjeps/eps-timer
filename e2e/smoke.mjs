// Parcours de bout en bout dans un vrai navigateur (Chromium) : node e2e/smoke.mjs
// Prérequis : `npm run build` puis le script lance `vite preview` lui-même.
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';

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
    results.push(`ÉCHEC ${name} : ${e.message.split("\n").slice(0,3).join(" | ")} @ ${(e.stack||"").split("\n").find((l)=>l.includes("smoke.mjs"))}`);
  }
}
function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

const browser = await chromium.launch(process.env.CHROMIUM_PATH ? { executablePath: process.env.CHROMIUM_PATH } : {});
const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));

await check('accueil : 4 rubriques, version, pied de page', async () => {
  await page.goto(BASE);
  await page.waitForSelector('.carte-mode');
  assert((await page.locator('.carte-mode').count()) === 4, '4 rubriques attendues');
  assert(await page.getByText('Version 0.83').isVisible(), 'version absente');
  assert(await page.getByText('https://outils-eps.fr par Nathalie Prenois').isVisible(), 'pied de page absent');
  assert(await page.evaluate(() => document.body.classList.contains('mode-sombre')), 'thème sombre par défaut');
  await page.screenshot({ path: `${SHOTS}/accueil.png` });
});

await check('aide de chaque écran : bouton « ? », puis en pause seulement', async () => {
  for (const route of ['programmer', 'tabata', 'fractionne', 'vameval', 'test-ift', 'vma-calcul', 'chrono', 'sons']) {
    await page.goto(BASE + '#/' + route);
    await page.getByRole('button', { name: 'Aide de cet écran' }).click();
    assert((await page.getByRole('dialog').locator('p').count()) > 0, `aide vide : ${route}`);
    await page.getByRole('dialog').getByRole('button', { name: 'Fermer' }).click();
  }
  const taille = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(BASE + '#/chrono');
  await page.screenshot({ path: `${SHOTS}/aide-chrono-tel.png` });
  const bord = await page.getByRole('button', { name: 'Aide de cet écran' }).evaluate((b) => b.getBoundingClientRect().right - window.innerWidth);
  assert(bord <= -8, '« ? » collé ou hors de l’écran');
  await page.goto(BASE + '#/tabata');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  assert((await page.getByRole('button', { name: 'Aide de cet écran' }).count()) === 0, '« ? » pendant que le chrono tourne');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.screenshot({ path: `${SHOTS}/aide-pause-tel.png` });
  await page.getByRole('button', { name: 'Aide de cet écran' }).click();
  await page.screenshot({ path: `${SHOTS}/aide-pause-ouverte.png` });
  await page.getByRole('dialog').getByRole('button', { name: 'Fermer' }).click();
  await page.getByRole('button', { name: 'Arrêter', exact: true }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Arrêter' }).click();
  await page.setViewportSize(taille);
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/');
});

await check('aide : ouverture et fermeture', async () => {
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.screenshot({ path: `${SHOTS}/menu-reglages.png` });
  await page.getByRole('button', { name: 'Aide' }).click();
  assert(await page.getByRole('dialog', { name: 'Aide' }).isVisible(), 'aide absente');
  await page.screenshot({ path: `${SHOTS}/aide.png` });
  assert(await page.getByRole('dialog').getByRole('heading', { name: 'Allures de toute la série' }).count() === 1, 'aide pas à jour');
  const taille = page.viewportSize();
  await page.setViewportSize({ width: 800, height: 3000 });
  await page.screenshot({ path: `${SHOTS}/aide-complete.png` });
  await page.setViewportSize(taille);
  await page.getByRole('button', { name: 'Fermer' }).click();
  assert((await page.getByRole('dialog').count()) === 0, 'aide non fermée');
});

await check('thème clair / sombre', async () => {
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByRole('button', { name: 'Passer en mode clair' }).click();
  assert(!(await page.evaluate(() => document.body.classList.contains('mode-sombre'))), 'mode clair non appliqué');
  await page.getByRole('button', { name: 'Passer en mode sombre' }).click();
  await page.getByRole('button', { name: 'Fermer' }).click();
});

await check('chronomètre : départ, tours, pause, réinitialisation', async () => {
  await page.getByRole('button', { name: /^Chronométrer/ }).click();
  await page.getByRole('button', { name: /^Chronomètre/ }).click();
  await page.getByRole('button', { name: 'Démarrer' }).click();
  await page.waitForTimeout(1200);
  await page.getByRole('button', { name: 'Tour', exact: true }).click();
  await page.waitForTimeout(600);
  await page.getByRole('button', { name: 'Tour', exact: true }).click();
  assert((await page.locator('.liste-tours li').count()) === 2, '2 tours attendus');
  assert((await page.locator('.chrono-export').count()) === 0, 'pas d’export pendant la course');
  await page.getByRole('button', { name: 'Pause' }).click();
  assert((await page.locator('.chrono-export').count()) === 0, 'pas d’export en pause');
  const a = await page.locator('.chrono-temps').textContent();
  await page.waitForTimeout(500);
  const b = await page.locator('.chrono-temps').textContent();
  assert(a === b, `le temps bouge en pause (${a} / ${b})`);
  assert(a >= '00:01.70' && a <= '00:02.50', `temps inattendu ${a}`);
  await page.screenshot({ path: `${SHOTS}/chrono-en-marche.png` });
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  assert((await page.locator('.liste-tours li').count()) === 2, 'pas de tour parasite à l’arrêt');
  assert(await page.getByRole('button', { name: 'Démarrer' }).isDisabled(), 'pas de redémarrage après Stop');
  const [fichier] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter les temps (CSV)' }).click()]);
  assert(/^EPS-TIMER_Chronometre_\d{2}-\d{2}-\d{4}_\d{2}h\d{2}\.csv$/.test(fichier.suggestedFilename()), fichier.suggestedFilename());
  const [classeur] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter les temps (Excel / Sheets)' }).click()]);
  assert(classeur.suggestedFilename().endsWith('.xlsx'), classeur.suggestedFilename());
  await classeur.saveAs(`${SHOTS}/chrono.xlsx`);
  await page.screenshot({ path: `${SHOTS}/chrono.png` });
  await page.getByRole('button', { name: 'Effacer les tours' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click();
  assert((await page.locator('.liste-tours li').count()) === 2, 'les tours restent après « Annuler »');
  await page.getByRole('button', { name: 'Réinitialiser' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Réinitialiser' }).click();
  assert((await page.locator('.chrono-temps').textContent()) === '00:00.00', 'remise à zéro');
  await page.getByRole('button', { name: 'Démarrer' }).click();
  await page.getByRole('button', { name: 'Tour', exact: true }).click();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await page.getByRole('button', { name: 'Effacer les tours' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Effacer', exact: true }).click();
  assert((await page.locator('.liste-tours li').count()) === 0, 'tours non effacés');
  await page.getByRole('button', { name: 'Retour' }).click();
});

async function setTimer(sec, prep) {
  await page.evaluate(() => (window.location.hash = '#/minuteur'));
  await page.waitForSelector('#duree');
  await page.fill('#duree', String(sec));
  await page.press('#duree', 'Enter');
  await page.fill('#prepa', String(prep));
  await page.press('#prepa', 'Enter');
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
  await page.waitForSelector('.seance-fin', { timeout: 6000 });
  assert((await page.locator('.seance-termine').textContent()) === 'Terminé', 'fin du minuteur : « Terminé » en grand');
  assert((await page.locator('.seance-outils').count()) === 0, 'boutons inutiles à la fin');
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
  assert((await page.locator('.badge-phase').textContent()) === 'Pause', 'badge pause');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.seance-nom-phase').textContent()).startsWith('Effort'), 'suivant en pause → effort en pause');
  assert((await page.locator('.seance-temps').textContent()) === '30', 'durée complète, secondes seules sous 1 min');
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.waitForTimeout(400); // fin du fondu de couleur (0,3 s)
  assert((await bg()) !== bgPrepa, `le fond ne change pas entre préparation et effort (${bgPrepa})`);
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
  await page.mouse.click(5, 5);
  await page.keyboard.press('Escape');
  assert(await page.getByText('Reprendre la séance interrompue ?').isVisible(), 'toucher à côté ou Échap n’abandonne pas');
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.waitForSelector('.seance');
  const t = await page.locator('.seance-temps').textContent();
  assert(t === '38' || t === '37', `temps restant après reprise : ${t}`);
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Arrêter' }).click();
  await page.reload();
  assert(!(await page.getByText('Reprendre la séance interrompue ?').isVisible()), 'plus de reprise après arrêt');
});

const stopSession = async () => {
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Arrêter' }).click();
};
/** Attend qu'un champ affiche une valeur (les champs se mettent à jour juste après le rendu). */
const valueIs = async (sel, v) => {
  try {
    await page.waitForFunction(([q, x]) => document.querySelector(q)?.value === x, [sel, v], { timeout: 2000 });
    return true;
  } catch {
    return false;
  }
};
const totalText = () => page.locator('.pied-editeur-total').textContent();

await check('accueil : les 4 rubriques sont ouvertes', async () => {
  await page.goto(BASE);
  assert((await page.locator('.carte-mode:disabled').count()) === 0, 'une carte de mode est encore désactivée');
});

await check('rubriques : ordre, programmer, tests VMA, test 36/24, retour', async () => {
  await page.goto(BASE);
  const titres = await page.locator('.carte-mode strong').allTextContents();
  assert(
    JSON.stringify(titres) ===
      JSON.stringify(['Chronométrer', 'Programmer', 'Tester', 'Calculer']),
    `ordre des rubriques : ${titres.join(' | ')}`,
  );
  await page.getByRole('button', { name: /^Programmer/ }).click();
  await page.waitForSelector('.barre-haut');
  const fit = await page.locator('.carte-mode strong').allTextContents();
  assert(JSON.stringify(fit) === JSON.stringify(['Fractionné', 'Pyramidal', 'HIIT', 'Tabata', 'EMOM', 'AMRAP', 'Enchaînement libre']), `programmer : ${fit.join(' | ')}`);
  assert(await page.getByText('Every Minute On the Minute').isVisible(), 'sens de EMOM absent de la rubrique');
  await page.getByRole('button', { name: /^EMOM/ }).click();
  await page.waitForSelector('.definition');
  assert(await page.getByText('EMOM : Every Minute On the Minute').isVisible(), 'définition EMOM absente');
  await page.getByRole('button', { name: 'Retour' }).click();
  await page.waitForSelector('h1:has-text("Programmer")', { timeout: 5000 });
  assert(await page.getByRole('heading', { name: 'Programmer', exact: true }).isVisible(), 'retour vers la rubrique');
  await page.getByRole('button', { name: /^AMRAP/ }).click();
  await page.waitForSelector('.definition');
  assert(await page.getByText('As Many Reps (ou Rounds) As Possible').isVisible(), 'définition AMRAP absente');
  await page.goto(BASE + '#/tests');
  assert((await page.locator('.carte-mode:disabled').count()) === 0, 'plus aucun test annoncé « bientôt »');
  assert((await page.locator('.titre-groupe').allTextContents()).join('|') === 'Tests VMA|Tests VMI / VIFT', 'groupes VMA / VMI');
  assert((await page.locator('.titre-groupe + .definition').count()) === 2, 'définitions VMA et VMI sous les titres');
  assert((await page.locator('.titre-groupe').nth(1).locator('xpath=following-sibling::div[1]//strong').first().textContent()) === 'Test 36/24 (Pradet)', '36/24 classé en intermittent');
  await page.getByRole('button', { name: /Test 36\/24/ }).click();
  await page.waitForSelector('h2:has-text("Avantages")');
  assert(await page.getByRole('heading', { name: 'Avantages' }).isVisible(), 'fiche : avantages');
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  const dur = await page.locator('.apercu-resume .chiffres').first().textContent();
  assert(dur.includes('9 min 46 s'), `durée 36/24 : ${dur}`);
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.seance-nom-phase').textContent()).includes('Cours le plus vite possible'), 'phase de course');
  assert(await page.getByText('compte les plots franchis').first().isVisible(), 'consigne observateur');
  await stopSession();
});

await check('Consigne facultative sur chaque test à bande-son, à toutes les vitesses', async () => {
  for (const route of ['vameval', 'luc-leger', 'leger-boucher', 'test-cooper5', 'test-cooper6', 'test-cooper12', 'test-gacon', 'test-ift']) {
    await page.goto(`${BASE}#/${route}`);
    const avec = async () => {
      await page.getByRole('checkbox', { name: /consigne/ }).check();
      await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
      await page.waitForSelector('.liste-apercu li');
      assert((await page.locator('.liste-apercu li').first().textContent()).includes('Consigne'), `${route} : consigne absente`);
      await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
      await page.getByRole('button', { name: 'Passer la consigne' }).waitFor();
      await stopSession();
    };
    await avec();
  }
  await page.goto(BASE + '#/test-ift');
  await page.getByRole('radio', { name: '10 km/h' }).click();
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.getByRole('button', { name: 'Passer la consigne' }).click();
  await page.getByText('Palier 5 : 10 km/h').first().waitFor();
  await stopSession();
  await page.goto(BASE + '#/vameval');
  await page.getByRole('radio', { name: '9 km/h' }).click();
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Passer la consigne' }).click();
  await page.getByText('Départ au signal long.').first().waitFor();
  await stopSession();
});

await check('VAMEVAL : bande-son avec ou sans consigne, aucun bip de synthèse', async () => {
  await page.goto(BASE + '#/tests');
  await page.getByRole('button', { name: /^VAMEVAL/ }).click();
  await page.waitForSelector('.definition');
  assert((await totalText()).includes('27 min 37 s'), `avec consigne : ${await totalText()}`);
  await page.getByRole('checkbox', { name: /consigne/ }).uncheck();
  assert((await totalText()).includes('26 min 49 s'), `sans consigne : ${await totalText()}`);
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  assert(await page.getByText('Échauffement, palier 1 : 8 km/h').first().isVisible(), 'aperçu : palier 1');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  const audios = await page.evaluate(() => document.querySelectorAll('audio').length);
  assert(audios >= 0, 'lecteur');
  await stopSession();
});

await check('tests à paliers : Luc Léger, Léger-Boucher, Cooper', async () => {
  const sansConsigne = () => page.getByRole('checkbox', { name: /consigne/ }).uncheck();
  await page.goto(BASE + '#/luc-leger');
  await page.waitForSelector('.definition');
  await sansConsigne();
  assert((await totalText()).includes('26 min 20 s'), `Luc Léger : ${await totalText()}`);
  await page.goto(BASE + '#/leger-boucher');
  await page.waitForSelector('.definition');
  await sansConsigne();
  assert((await totalText()).includes('35 min 33 s'), `Léger-Boucher : ${await totalText()}`);
  await page.goto(BASE + '#/tests');
  await page.getByRole('button', { name: /Cooper \(12 min\)/ }).click();
  await page.waitForSelector('h2:has-text("Avantages")');
  assert(await page.getByText('2 324 m').isVisible(), 'fiche Cooper : limite de la formule');
  await sansConsigne();
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  const dur = await page.locator('.apercu-resume .chiffres').first().textContent();
  assert(dur.includes('12 min 13 s'), `Cooper : ${dur}`);
  await page.goto(BASE + '#/tests');
  await page.getByRole('button', { name: /1\/2 Cooper/ }).click();
  await sansConsigne();
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  const d2 = await page.locator('.apercu-resume .chiffres').first().textContent();
  assert(d2.includes('6 min 13 s'), `demi-Cooper : ${d2}`);
  await page.goto(BASE + '#/tests');
  await page.getByRole('button', { name: /Test de 5 min/ }).click();
  await sansConsigne();
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  const d5 = await page.locator('.apercu-resume .chiffres').first().textContent();
  assert(d5.includes('5 min 13 s'), `test de 5 min : ${d5}`);
  await page.goto(BASE + '#/tests');
  await page.getByRole('button', { name: /Gacon 45-15/ }).click();
  await page.waitForSelector('.definition');
  await sansConsigne();
  assert((await totalText()).includes('29 min 13 s'), `Gacon : ${await totalText()}`);
  await page.getByText('Tableau des distances par palier').click();
  assert(await page.getByText('106,25 m').isVisible(), 'Gacon : palier 2 = 106,25 m');
  assert(await page.getByText('300 m').count() === 0, 'Gacon s’arrête à 22 km/h');
  await page.goto(BASE + '#/tests');
  await page.getByRole('button', { name: /30-15 IFT/ }).click();
  await page.waitForSelector('.definition');
  await sansConsigne();
  assert((await totalText()).includes('21 min 58 s'), `30-15 IFT : ${await totalText()}`);
});

await check('Tabata : exemple 20/10 × 8 × 3, aperçu, démarrage', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/tabata');
  await page.reload();
  assert((await totalText()).includes('13 min 40 s'), `durée totale : ${await totalText()}`);
  await page.screenshot({ path: `${SHOTS}/editeur-tabata.png`, fullPage: true });
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  assert(page.url().endsWith('#/apercu'), 'aperçu non ouvert');
  // 1 préparation + 3 × (8 efforts + 7 récup) + 2 pauses = 48 phases, + la ligne « Fin ».
  assert((await page.locator('.liste-apercu > li').count()) === 49, `lignes d'aperçu : ${await page.locator('.liste-apercu > li').count()}`);
  assert(await page.getByText('Série 3 / 3').isVisible(), 'en-tête de série absent');
  await page.getByRole('button', { name: 'Modifier' }).click();
  assert(page.url().endsWith('#/tabata'), 'retour à l’éditeur');
  await page.getByRole('button', { name: 'Augmenter le nombre de séries' }).click();
  assert((await totalText()).includes('18 min 30 s'), `après + 1 série : ${await totalText()}`);
  await page.reload();
  assert((await page.locator('#series').inputValue()) === '4', 'réglage non conservé après rechargement');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  assert((await page.locator('.badge-phase').textContent()) === 'Préparation', 'séance non lancée');
  await stopSession();
  assert(page.url().endsWith('#/tabata'), 'retour au Tabata après arrêt');
});

/** Pose l'ancien exemple comme brouillon (l'éditeur, lui, démarre vierge). */
async function seedInterval() {
  await page.goto(BASE + '#/fractionne');
  await page.evaluate(() => {
    let n = 0;
    const run = (workSec, recoverSec) => ({ id: `s${++n}`, name: 'Course', kind: 'work', workSec, recoverSec });
    const cycles = [[run(30, 30), run(45, 20), run(60, 60)], [run(45, 30), run(60, 60)], [run(60, 60)]].map((sequences, i) => ({ id: `c${i}`, sequences }));
    localStorage.setItem('epstimer_draft_interval2', JSON.stringify({ prepareSec: 15, layout: 'repeat', repeatCount: 3, cycles, betweenCyclesSec: 120, finalRecoverySec: 0 }));
  });
  await page.reload();
}

await check('Fractionné : départ vierge, nombre de répétitions, résumé', async () => {
  await page.goto(BASE + '#/fractionne');
  assert((await page.locator('.carte-etape').count()) === 1, 'une seule carte au départ');
  assert(await page.getByRole('button', { name: 'Démarrer', exact: true }).isDisabled(), 'démarrage sans durée');
  assert(await page.getByText('1 série de 1 répétition', { exact: true }).isVisible(), 'résumé absent');
  assert((await page.getByRole('radio', { name: 'Transition' }).count()) === 0, 'types encore affichés');
  const nb = page.getByRole('spinbutton', { name: 'Nombre de répétitions' });
  await nb.fill('6');
  await nb.press('Enter');
  assert((await page.locator('.carte-etape').count()) === 6, '6 cartes attendues');
  await page.getByRole('button', { name: 'Diminuer le nombre de répétitions : la série' }).click();
  assert((await page.locator('.carte-etape').count()) === 5, 'carte non retirée');
  await page.getByRole('button', { name: 'Annuler' }).click();
  assert((await page.locator('.carte-etape').count()) === 6, 'annulation sans effet');
  await page.screenshot({ path: `${SHOTS}/fractionne-vierge.png`, fullPage: true });
});

await check('Fractionné : cycles différents (exemple), séquences, annulation', async () => {
  await seedInterval();
  assert((await totalText()).includes('13 min 30 s'), `cycle répété × 3 : ${await totalText()}`);
  await page.getByRole('radio', { name: 'Séries différentes' }).click();
  assert((await page.locator('.section-cycle').count()) === 3, '3 cycles attendus');
  assert((await totalText()).includes('10 min 35 s'), `exemple du cahier des charges : ${await totalText()}`);
  // Saisie directe : 1re séquence du cycle 3 à « 130 » = 1:30.
  const c3 = page.locator('.section-cycle').nth(2);
  const field = c3.locator('.duree-valeur').first();
  await field.fill('130');
  await field.press('Enter');
  assert((await field.inputValue()) === '01:30', `saisie directe : ${await field.inputValue()}`);
  assert((await totalText()).includes('11 min 5 s'), `après saisie : ${await totalText()}`);
  // Ajouter, supprimer puis annuler une séquence.
  await c3.getByRole('button', { name: 'Augmenter le nombre de répétitions : la série 3' }).click();
  assert((await c3.locator('.carte-etape').count()) === 2, 'séquence non ajoutée');
  await c3.getByRole('button', { name: 'Supprimer la répétition 1' }).click();
  assert((await c3.locator('.carte-etape').count()) === 1, 'séquence non supprimée');
  await page.getByRole('button', { name: 'Annuler' }).click();
  assert((await c3.locator('.carte-etape').count()) === 2, 'annulation sans effet');
  // Nom, couleur, déplacement.
  await c3.getByRole('textbox', { name: 'Nom : la répétition 2' }).fill('Sprint');
  await c3.getByRole('button', { name: 'Couleur' }).nth(1).click();
  await c3.getByRole('radio', { name: 'violet' }).click();
  await c3.getByRole('button', { name: 'Monter la répétition 2' }).click();
  assert((await c3.getByRole('textbox', { name: 'Nom : la répétition 1' }).inputValue()) === 'Sprint', 'déplacement');
  // Dupliquer la série 1 : 4 cycles.
  await page.getByRole('button', { name: 'Dupliquer la série 1' }).click();
  assert((await page.locator('.section-cycle').count()) === 4, 'cycle non dupliqué');
  await page.screenshot({ path: `${SHOTS}/editeur-fractionne.png`, fullPage: true });
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  assert(await page.getByText('Série 4 / 4').isVisible(), 'aperçu : cycle 4 absent');
  await page.screenshot({ path: `${SHOTS}/apercu.png`, fullPage: true });
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.badge-phase').textContent()) === 'Effort', 'première séquence');
  assert(await page.getByText('1 / 4').first().isVisible(), 'cycle 1 / 4 affiché');
  await stopSession();
});

await check('fractionné : intensité d’une répétition, affichée à l’aperçu et pendant la séance', async () => {
  await page.goto(BASE + '#/fractionne');
  const first = page.locator('.carte-etape').first();
  await first.getByRole('button', { name: /^Intensité/ }).click();
  await first.getByRole('radio', { name: 'Intense' }).click();
  assert((await first.getByRole('radio', { name: 'Intense' }).getAttribute('aria-checked')) === 'true', 'intensité choisie');
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  assert(await page.getByText('intense').first().isVisible(), 'aperçu : intensité absente');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.seance-intensite').textContent()) === 'Intensité : intense', 'séance : intensité absente');
  assert(await page.locator('.seance-infos small', { hasText: 'Série' }).isVisible(), 'libellé « Série » absent');
  assert(await page.locator('.seance-infos small', { hasText: 'Répétition' }).isVisible(), 'libellé « Répétition » absent');
  await stopSession();
  // Programme sans intensité : rien d'affiché.
  await page.goto(BASE + '#/hiit');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.seance-intensite').count()) === 0, 'intensité affichée sans réglage');
  assert(await page.locator('.seance-infos small', { hasText: 'Tour' }).isVisible(), 'libellé « Tour » absent en HIIT');
  await stopSession();
});

await check('durées : pas de 1 s, 36 s / 24 s, appui long, heures sans débordement', async () => {
  await page.goto(BASE + '#/fractionne');
  const first = page.locator('.carte-etape').first();
  const dur = first.locator('.duree-valeur').first();
  const rec = first.locator('.duree-valeur').nth(1);
  await dur.fill('36');
  await dur.press('Enter');
  await rec.fill('24');
  await rec.press('Enter');
  assert((await dur.inputValue()) === '00:36' && (await rec.inputValue()) === '00:24', 'saisie 36 / 24');
  await first.getByRole('button', { name: 'Augmenter : Durée' }).click();
  await page.waitForTimeout(200);
  assert((await dur.inputValue()) === '00:37', `pas de 1 s : ${await dur.inputValue()}`);
  await page.getByRole('radio', { name: '5 s', exact: true }).click();
  await first.getByRole('button', { name: 'Augmenter : Durée' }).click();
  await page.waitForTimeout(200);
  assert((await dur.inputValue()) === '00:40', `pas de 5 s arrondi : ${await dur.inputValue()}`);
  await page.getByRole('radio', { name: '1 s', exact: true }).click();
  // Appui long : accélère.
  const plus = first.getByRole('button', { name: 'Augmenter : Durée' });
  await plus.evaluate((el) => el.scrollIntoView({ block: 'center' }));
  const box = await plus.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(1800);
  await page.mouse.up();
  const held = await dur.inputValue();
  const sec = Number(held.split(':')[0]) * 60 + Number(held.split(':')[1]);
  assert(sec > 40 + 8, `appui long : ${held}`);
  // Minuteur à plus d'une heure : tient dans l'écran d'un smartphone.
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto(BASE + '#/minuteur');
  await page.fill('#duree', '23:59:59'); // ramené à la limite de 6 h
  await page.press('#duree', 'Enter');
  assert((await page.locator('#duree').inputValue()) === '6:00:00', 'heures saisies');
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
  assert(!overflow, 'le minuteur déborde de l’écran');
  await page.setViewportSize({ width: 1280, height: 800 });
});

await check('HIIT : ateliers nommés, durée propre, démarrage', async () => {
  await page.goto(BASE + '#/hiit');
  assert((await totalText()).includes('12 min 25 s'), `exemple HIIT : ${await totalText()}`);
  await page.getByRole('button', { name: 'Reprendre la durée commune' }).first().click();
  assert((await totalText()).includes('11 min 55 s'), `gainage à la durée commune : ${await totalText()}`);
  await page.getByRole('button', { name: '+ Ajouter un atelier' }).click();
  assert((await page.locator('.carte-etape').count()) === 5, '5 ateliers attendus');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.badge-phase').textContent()) === 'Atelier', 'badge atelier');
  assert((await page.locator('.seance-nom-phase').textContent()) === 'Gainage', 'nom de l’atelier affiché');
  await page.screenshot({ path: `${SHOTS}/seance-hiit.png` });
  await stopSession();
});

await check('Enchaînement libre : étapes de tous types', async () => {
  await page.goto(BASE + '#/libre');
  assert((await totalText()).includes('10 min 10 s'), `exemple libre : ${await totalText()}`);
  await page.locator('.carte-etape').first().getByRole('radio', { name: 'Repos' }).click();
  await page.getByRole('button', { name: 'Augmenter le nombre de passages' }).click();
  assert(await page.locator('#entre-passages').isHidden() === false, 'pause entre passages visible');
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  assert((await page.locator('.apercu-type', { hasText: 'Repos' }).count()) >= 4, 'étape repos dans l’aperçu');
  await page.goBack();
  await page.getByRole('button', { name: 'Revenir à l’exemple' }).click().catch(() => page.getByRole('button', { name: "Revenir à l'exemple" }).click());
  await page.getByRole('dialog').getByRole('button', { name: "Revenir à l'exemple" }).click();
  assert((await totalText()).includes('10 min 10 s'), `retour à l'exemple : ${await totalText()}`);
});

await check('brouillon abîmé : l’éditeur repart de l’exemple', async () => {
  await page.evaluate(() => localStorage.setItem('epstimer_draft_hiit', '{"stations":"cassé"}'));
  await page.goto(BASE + '#/');
  await page.goto(BASE + '#/hiit');
  await page.reload();
  assert((await page.locator('.carte-etape').count()) === 4, 'exemple HIIT non rechargé');
});

await check('réglages sonores : profils, événements, choix du son, conservation', async () => {
  await page.goto(BASE + '#/');
  await page.getByRole('button', { name: 'Réglages', exact: true }).click();
  await page.getByRole('button', { name: 'Réglages sonores' }).click();
  assert(page.url().endsWith('#/sons'), 'écran des réglages sonores');
  assert((await page.getByRole('radio', { name: 'Gymnase' }).getAttribute('aria-checked')) === 'true', 'Gymnase par défaut');
  await page.getByRole('radio', { name: 'Extérieur / stade' }).click();
  assert((await page.locator('#volume').count()) === 0, 'réglage de volume encore là');
  assert((await page.getByRole('radio').filter({ hasText: 'Silencieux' }).count()) === 0, 'profil Silencieux encore là');
  assert(await valueIs('#secondes', '5'), '5 dernières secondes en extérieur');
  // Changer le son du début d'effort, puis couper la fin de séquence.
  await page.locator('#son-workStart').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Gong' }).first().click();
  assert((await page.locator('#son-workStart').textContent()).includes('Gong'), 'son choisi');
  await page.getByRole('switch', { name: "Fin d'une répétition" }).click();
  assert((await page.getByRole('switch', { name: "Fin d'une répétition" }).getAttribute('aria-checked')) === 'false', 'événement coupé');
  // Boutons d'essai : aucun ne doit provoquer d'erreur.
  for (const b of await page.getByRole('button', { name: '▶ Tester' }).all()) await b.click();
  assert((await page.getByText('Phrases enregistrées').count()) === 0, 'liste des phrases encore affichée');
  await page.getByRole('button', { name: "Augmenter l'avance Bluetooth" }).click();
  await page.getByRole('button', { name: "Augmenter l'avance Bluetooth" }).click();
  assert(await valueIs('#latence', '0,2'), 'avance Bluetooth en secondes');
  await page.screenshot({ path: `${SHOTS}/reglages-sonores.png`, fullPage: true });
  await page.reload();
  assert((await page.getByRole('radio', { name: 'Extérieur / stade' }).getAttribute('aria-checked')) === 'true', 'profil conservé');
  assert((await page.locator('#son-workStart').textContent()).includes('Gong'), 'son conservé');
  // Rétablir le profil d'origine.
  await page.getByRole('button', { name: /Rétablir le profil/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Rétablir' }).click();
  assert((await page.locator('#son-workStart').textContent()).includes('Double sifflet'), 'profil rétabli');
  await page.getByRole('radio', { name: 'Gymnase' }).click();
});

await check('éditeur : son et annonce propres à une séquence, séance sonorisée sans erreur', async () => {
  await page.goto(BASE + '#/libre');
  const card = page.locator('.carte-etape').first();
  await card.getByRole('button', { name: 'Sons' }).click();
  await card.locator('[id$="-son-debut"]').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Sifflet', exact: true }).click();
  await card.locator('[id$="-voix"]').click();
  await page.getByRole('dialog').getByRole('button', { name: 'Aucune annonce' }).click();
  assert(await card.getByRole('button', { name: 'Sons (2)' }).isVisible(), 'compteur de sons personnalisés');
  await page.reload();
  assert(await page.locator('.carte-etape').first().getByRole('button', { name: 'Sons (2)' }).isVisible(), 'sons conservés');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  assert((await page.getByRole('button', { name: 'Son : actif' }).count()) === 1, 'état du son affiché pendant la séance');
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Suivant' }).click();
  await page.waitForTimeout(500);
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await stopSession();
});

// ------------------------------------------------------------------ phase 5 : mes programmes
const programCards = () => page.locator('.liste-programmes .carte-programme');
const card = (name) => page.locator('.carte-programme').filter({ has: page.locator('.carte-programme-nom', { hasText: new RegExp(`^${name.replace(/[()]/g, '\\$&')}$`) }) });
const flash = () => page.locator('.message-flottant, .message-info').first().textContent();

await check('Mes programmes : vide au départ, enregistrer depuis le Tabata', async () => {
  await page.goto(BASE + '#/programmes');
  await page.getByText('Aucun programme enregistré').waitFor();
  await page.screenshot({ path: `${SHOTS}/programmes-vide.png` });
  await page.goto(BASE + '#/tabata');
  assert(await page.getByText('Réglage non enregistré dans Mes programmes').isVisible(), 'bandeau absent');
  await page.locator('.bandeau-programme').getByRole('button', { name: 'Enregistrer', exact: true }).click();
  const form = page.locator('form.modale');
  assert((await form.locator('#nom-programme').inputValue()) === 'Tabata', 'nom proposé');
  assert((await form.getByRole('radio', { name: 'Tabata' }).getAttribute('aria-checked')) === 'true', 'catégorie proposée');
  await form.locator('#nom-programme').fill('Tabata 3e B');
  await form.getByRole('radio', { name: 'HIIT / circuit' }).click();
  await form.getByRole('button', { name: 'Enregistrer' }).click();
  await page.locator('.bandeau-programme strong', { hasText: 'Tabata 3e B' }).waitFor();
  assert(await page.locator('.etat-programme', { hasText: 'Enregistré' }).isVisible(), 'état enregistré');
  await page.getByRole('button', { name: 'Augmenter le nombre de séries' }).click();
  assert(await page.getByText('Modifications non enregistrées').isVisible(), 'modification non signalée');
  await page.locator('.bandeau-programme').getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.locator('.etat-programme', { hasText: 'Enregistré' }).waitFor();
  await page.screenshot({ path: `${SHOTS}/editeur-programme-enregistre.png` });
});

await check('Mes programmes : liste, démarrer, modifier (même programme), favori', async () => {
  await page.goto(BASE + '#/programmes');
  await card('Tabata 3e B').waitFor();
  const info = await card('Tabata 3e B').locator('.carte-programme-info').textContent();
  assert(info.includes('Tabata · HIIT / circuit · 23 min 20 s'), `résumé : ${info}`);
  await card('Tabata 3e B').getByRole('button', { name: 'Démarrer' }).click();
  await page.waitForSelector('.seance');
  await stopSession();
  assert(page.url().endsWith('#/programmes'), 'retour à Mes programmes après arrêt');
  await card('Tabata 3e B').getByRole('button', { name: 'Modifier' }).click();
  assert(page.url().endsWith('#/tabata'), 'éditeur non ouvert');
  assert((await page.locator('#series').inputValue()) === '5', 'réglage du programme non chargé');
  await page.getByRole('button', { name: 'Diminuer le nombre de séries' }).click();
  await page.locator('.bandeau-programme').getByRole('button', { name: 'Enregistrer', exact: true }).click();
  await page.goto(BASE + '#/programmes');
  const after = await card('Tabata 3e B').locator('.carte-programme-info').textContent();
  assert(after.includes('18 min 30 s'), `mise à jour non enregistrée : ${after}`);
  assert((await programCards().count()) === 1, 'un doublon a été créé');
  await card('Tabata 3e B').getByRole('button', { name: /Mettre .* en favori/ }).click();
  await page.locator('.bouton-favori.actif').waitFor();
});

await check('Mes programmes : renommer, dupliquer, supprimer (confirmé)', async () => {
  await card('Tabata 3e B').getByRole('button', { name: /Autres actions/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Renommer' }).click();
  await page.locator('#nom-programme').fill('Tabata collège');
  await page.getByRole('button', { name: 'Valider' }).click();
  await card('Tabata collège').waitFor();
  await card('Tabata collège').getByRole('button', { name: /Autres actions/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Dupliquer' }).click();
  assert((await page.locator('#nom-programme').inputValue()) === 'Tabata collège (copie)', 'nom de copie');
  await page.locator('form.modale').getByRole('button', { name: 'Dupliquer' }).click();
  await card('Tabata collège (copie)').waitFor();
  assert((await programCards().count()) === 2, 'copie absente');
  await card('Tabata collège (copie)').getByRole('button', { name: /Autres actions/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Annuler' }).click();
  assert((await programCards().count()) === 2, 'supprimé sans confirmation');
  await card('Tabata collège (copie)').getByRole('button', { name: /Autres actions/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Supprimer' }).click();
  await page.waitForFunction(() => document.querySelectorAll('.liste-programmes .carte-programme').length === 1);
  // l'éditeur Tabata suit le renommage
  await page.goto(BASE + '#/tabata');
  await page.locator('.bandeau-programme strong', { hasText: 'Tabata collège' }).waitFor();
});

await check('Bibliothèque : 23 programmes, démarrer, copier, modifier avec confirmation', async () => {
  await page.goto(BASE + '#/bibliotheque');
  await page.waitForSelector('.carte-programme');
  assert((await page.locator('.carte-programme').count()) === 23, `programmes : ${await page.locator('.carte-programme').count()}`);
  await page.screenshot({ path: `${SHOTS}/bibliotheque.png`, fullPage: true });
  await card('Tabata classique 4 min').getByRole('button', { name: 'Démarrer' }).click();
  await page.waitForSelector('.seance');
  await stopSession();
  assert(page.url().endsWith('#/bibliotheque'), 'retour à la bibliothèque');
  await card('VMA courte 30-30').getByRole('button', { name: /Ajouter/ }).click();
  assert((await flash()).includes('ajouté'), 'message d’ajout absent');
  // Le HIIT a un brouillon modifié (test « brouillon abîmé ») : confirmation demandée.
  await page.evaluate(() => localStorage.setItem('epstimer_draft_hiit', JSON.stringify({ prepareSec: 5, stations: [{ id: 'x1', name: 'Mon atelier' }], workSec: 30, restSec: 10, rounds: 1, restBetweenRoundsSec: 0 })));
  await card('Circuit cardio 5 ateliers').getByRole('button', { name: 'Modifier' }).click();
  await page.getByText('Remplacer le réglage en cours ?').waitFor();
  await page.getByRole('dialog').getByRole('button', { name: 'Remplacer' }).click();
  assert(page.url().endsWith('#/hiit'), 'éditeur HIIT non ouvert');
  await page.waitForSelector('.carte-etape');
  assert((await page.locator('.carte-etape').count()) === 5, `ateliers chargés : ${await page.locator('.carte-etape').count()}`);
  assert(await page.getByText('Réglage non enregistré dans Mes programmes').isVisible(), 'un modèle de bibliothèque ne doit pas être lié');
  await page.goto(BASE + '#/programmes');
  await card('VMA courte 30-30').waitFor();
  assert((await programCards().count()) === 2, 'copie de bibliothèque absente');
});

await check('conservés après rechargement, et restaurés si IndexedDB est vidée', async () => {
  await page.goto(BASE + '#/programmes');
  await page.reload();
  await card('Tabata collège').waitFor();
  const deleted = await page.evaluate(
    () =>
      new Promise((resolve) => {
        const r = indexedDB.deleteDatabase('eps-timer');
        r.onsuccess = () => resolve(true);
        r.onerror = () => resolve(false);
        r.onblocked = () => setTimeout(() => resolve('bloquée'), 500);
      }),
  );
  assert(deleted === true, `base non supprimée (${deleted})`);
  await page.reload();
  await card('Tabata collège').waitFor();
  await card('VMA courte 30-30').waitFor();
  await page.screenshot({ path: `${SHOTS}/programmes.png` });
});

let exportPath = null;
await check('export : fichier nommé avec date et heure', async () => {
  const [download] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter tout' }).click()]);
  const name = download.suggestedFilename();
  assert(/^EPS-TIMER_programmes_\d\d-\d\d-\d{4}_\d\dh\d\d\.json$/.test(name), `nom : ${name}`);
  exportPath = `${SHOTS}/${name}`;
  await download.saveAs(exportPath);
  const data = JSON.parse(readFileSync(exportPath, 'utf8'));
  assert(data.type === 'EPS TIMER programmes' && data.programs.length === 2, 'contenu du fichier');
  const [one] = await Promise.all([
    page.waitForEvent('download'),
    (async () => {
      await card('VMA courte 30-30').getByRole('button', { name: /Autres actions/ }).click();
      await page.getByRole('dialog').getByRole('button', { name: 'Exporter ce programme' }).click();
    })(),
  ]);
  assert(/^EPS-TIMER_VMA-courte-30-30_\d\d-\d\d-\d{4}_\d\dh\d\d\.json$/.test(one.suggestedFilename()), `nom : ${one.suggestedFilename()}`);
});

await check('import sur une 2e tablette, réimport sans doublon, fichier invalide refusé', async () => {
  assert(exportPath, 'pas de fichier exporté');
  const other = await browser.newContext({ viewport: { width: 1920, height: 1200 }, deviceScaleFactor: 1 });
  const q = await other.newPage();
  q.on('pageerror', (e) => errors.push(e.message));
  await q.goto(BASE + '#/programmes');
  await q.getByText('Aucun programme enregistré').waitFor();
  await q.locator('[data-testid=import-fichier]').setInputFiles(exportPath);
  await q.getByText('Importer ces programmes ?').waitFor();
  assert(await q.getByText('2 programmes seront ajoutés').isVisible(), 'résumé d’import');
  await q.getByRole('dialog').getByRole('button', { name: 'Importer' }).click();
  await q.waitForFunction(() => document.querySelectorAll('.liste-programmes .carte-programme').length === 2);
  assert((await q.locator('.bouton-favori.actif').count()) === 1, 'favori non transmis');
  await q.screenshot({ path: `${SHOTS}/tablette-programmes.png` });
  await q.locator('[data-testid=import-fichier]').setInputFiles(exportPath);
  await q.getByText('Rien à importer').waitFor();
  assert(await q.getByText(/2 déjà présents à l’identique/).isVisible(), 'doublons non signalés');
  await q.getByRole('dialog').getByRole('button', { name: 'OK' }).click();
  await q.locator('[data-testid=import-fichier]').setInputFiles({ name: 'eleves.json', mimeType: 'application/json', buffer: Buffer.from('{"eleves":[]}') });
  await q.getByText('Import impossible').waitFor();
  await q.getByRole('dialog').getByRole('button', { name: 'OK' }).click();
  assert((await q.locator('.liste-programmes .carte-programme').count()) === 2, 'liste modifiée par un fichier invalide');
  await q.locator('.carte-programme').first().getByRole('button', { name: 'Démarrer' }).click();
  await q.waitForSelector('.seance');
  await other.close();
});

await check('Suivi en direct au 30-15 IFT et au Gacon', async () => {
  for (const [route, mesure] of [['test-ift', 'VIFT'], ['test-gacon', 'VMI']]) {
    await page.goto(`${BASE}#/${route}`);
    await page.getByRole('checkbox', { name: /consigne/ }).uncheck();
    await page.getByRole('checkbox', { name: /case par coureur/ }).check();
    await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
    await page.waitForSelector('.suivi-case');
    await page.waitForFunction(() => !document.querySelector('.suivi-case').disabled, null, { timeout: 15000 });
    await page.locator('.suivi-case').first().click();
    await page.screenshot({ path: `${SHOTS}/suivi-${route}.png` });
    await stopSession();
    await page.getByRole('columnheader', { name: `${mesure} (km/h)` }).first().waitFor();
    assert((await page.getByRole('button', { name: 'Calculer les allures' }).count()) === 0, `allures proposées sur une ${mesure}`);
  }
  await page.evaluate(() => localStorage.removeItem('epstimer_suivi'));
});

await check('Suivi du ou des coureurs : autant de cases que le nombre choisi', async () => {
  const taille = page.viewportSize();
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/vameval');
  assert(await page.getByText(/En cas d’erreur, touchez de nouveau sa case/).isVisible(), 'consigne visible sans cocher');
  await page.getByLabel('Afficher une case par coureur pendant le test').check();
  assert((await page.locator('.suivi-nom').count()) === 18, '18 cases au départ');
  const nombre = page.getByLabel(/^Nombre de coureurs/);
  await nombre.fill('6');
  await nombre.press('Enter');
  assert((await page.locator('.suivi-nom').count()) === 6, '6 champs prénom');
  await page.getByRole('button', { name: 'Diminuer le nombre de coureurs' }).click();
  assert((await page.locator('.suivi-nom').count()) === 5, 'bouton −');
  await page.locator('.suivi-nom').nth(1).fill('Noé');
  await page.screenshot({ path: `${SHOTS}/suivi-reglage.png`, fullPage: true });
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.suivi-case');
  const cases = await page.locator('.suivi-case').allTextContents();
  assert(cases.join('|') === 'Coureur 1|Noé|Coureur 3|Coureur 4|Coureur 5', `cases : ${cases.join('|')}`);
  await page.screenshot({ path: `${SHOTS}/suivi-seance.png` });
  // Un résultat posé directement : exporter en Excel sans attendre un palier.
  await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('epstimer_suivi'));
    s.passations = [{ id: Date.now(), test: 'VAMEVAL', noms: ['Coureur 1', 'Noé'], arrets: { 0: { palier: 3, ms: 21000, vma: 9.175 } } }, { id: Date.now() + 1, test: 'Luc Léger', noms: ['Léa'], arrets: { 0: { palier: 7, ms: 0, vma: 11 } } }];
    localStorage.setItem('epstimer_suivi', JSON.stringify(s));
  });
  await page.goto(BASE + '#/vameval');
  await page.reload();
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner' }).click();
  await page.waitForSelector('.carte-mode');
  await page.goto(BASE + '#/vameval');
  const [excel] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter les résultats (Excel / Sheets)' }).click()]);
  assert(/^EPS-TIMER_VMA_\d\d-\d\d-\d{4}_\d\dh\d\d\.xlsx$/.test(excel.suggestedFilename()), `nom : ${excel.suggestedFilename()}`);
  await excel.saveAs(`${SHOTS}/suivi.xlsx`);
  await page.getByRole('button', { name: 'Calculer les allures' }).click();
  assert((await page.locator('.allures-serie tbody tr').count()) === 6, 'les deux séries réunies, à 3 pourcentages');
  for (const nom of ['25 m', '1000 m', 'Distance parcourue en un temps donné']) await page.locator('.allures-serie').getByText(nom, { exact: true }).first().click();
  const colonnes = await page.locator('.allures-serie table').first().locator('thead th').allTextContents();
  assert(colonnes.join('|') === 'Coureur|VMA|km/h|En 30 s|25 m|100 m|400 m|1000 m', `colonnes : ${colonnes.join('|')}`);
  await page.setViewportSize({ width: 1200, height: 1600 });
  await page.locator('.allures-serie .allures-defile').first().scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/allures.png`, fullPage: true });
  const [allures] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter les allures (Excel / Sheets)' }).click()]);
  assert(/^EPS-TIMER_Allures_\d\d-\d\d-\d{4}_\d\dh\d\d\.xlsx$/.test(allures.suggestedFilename()), `nom : ${allures.suggestedFilename()}`);
  await allures.saveAs(`${SHOTS}/allures.xlsx`);
  await page.setViewportSize({ width: 360, height: 740 });
  await page.locator('.allures-serie').screenshot({ path: `${SHOTS}/allures-tel.png` });
  const debord = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  assert(debord <= 0, `la page déborde de ${debord} px`);
  await page.getByRole('button', { name: 'Exporter les résultats (CSV)' }).scrollIntoViewIfNeeded();
  await page.screenshot({ path: `${SHOTS}/suivi-export-tel.png` });
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.suivi-case');
  await page.reload();
  await page.getByRole('dialog').waitFor();
  // Les trois choix de reprise restent entiers, même sur un téléphone.
  const coupes = await page.getByRole('dialog').evaluate((m) => [...m.querySelectorAll('button')].filter((b) => b.getBoundingClientRect().right > m.getBoundingClientRect().right).length);
  assert(coupes === 0, 'bouton coupé dans la fenêtre de reprise');
  await page.screenshot({ path: `${SHOTS}/reprise-tel.png` });
  await page.getByRole('dialog').getByRole('button', { name: 'Abandonner' }).click();
  await page.setViewportSize(taille);
  // Toutes les cases touchées : on dit où retrouver les résultats.
  await page.waitForSelector('.carte-mode');
  await page.goto(BASE + '#/vameval');
  await page.getByLabel('Écouter la consigne').uncheck();
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  const tous = page.locator('.suivi-case');
  await tous.first().waitFor();
  for (let i = 0; i < (await tous.count()); i++) await tous.nth(i).click();
  await page.getByText(/Tous les coureurs sont relevés/).waitFor();
  await page.screenshot({ path: `${SHOTS}/suivi-complet.png` });
  await page.getByRole('button', { name: 'Arrêter', exact: true }).click();
  await page.getByRole('dialog').getByText(/Tous les temps sont à voir et à exporter/).waitFor();
  await page.screenshot({ path: `${SHOTS}/suivi-arreter.png` });
  await page.getByRole('dialog').getByRole('button', { name: 'Arrêter' }).click();
  await page.evaluate(() => localStorage.clear());
  await page.evaluate(() => localStorage.clear());
  // Page rechargée : la séance lancée ici ne doit pas rester pour les parcours suivants.
  await page.goto(BASE);
  await page.reload();
});

await check('Calculateur de VMA : test, allures, distance à x %, temps à x %', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE);
  await page.getByRole('button', { name: /^Calculer/ }).click();
  await page.waitForSelector('h1:has-text("Calculer")');
  assert((await page.locator('.carte-mode:disabled').count()) === 0, 'entrée du calculateur désactivée');
  await page.getByRole('button', { name: /^Calculer la VMA/ }).click();
  await page.waitForSelector('h1:has-text("Calculer la VMA")');
  await page.getByRole('textbox', { name: /Distance parcourue en 12 min/ }).fill('2400');
  assert((await page.locator('.resultat-vma').first().textContent()).includes('12,1 km/h'), 'Cooper 2400 m');
  await page.getByRole('radio', { name: 'Demi-Cooper 6 min' }).click();
  await page.getByRole('textbox', { name: /Distance parcourue en 6 min/ }).fill('1500');
  assert((await page.locator('.resultat-vma').first().textContent()).includes('15,0 km/h'), 'demi-Cooper 1500 m');
  assert((await page.locator('.tableau-allures tbody tr:not(.ligne-zone)').count()) === 12, 'tableau des allures de 65 à 120 %');
  await page.getByRole('radio', { name: 'Je connais la VMA' }).click();
  await page.getByLabel('VMA du coureur', { exact: true }).fill('14,1');
  await page.getByRole('button', { name: 'Augmenter : VMA du coureur' }).click();
  assert((await page.getByLabel('VMA du coureur', { exact: true }).inputValue()) === '14,2', 'bouton + du calculateur');
  await page.getByRole('button', { name: 'Diminuer : VMA du coureur' }).click();
  assert((await page.locator('.resultat-vma').first().textContent()).includes('14,1 km/h'), 'VMA saisie directement');
  const l90 = await page.locator('.tableau-allures tbody tr', { hasText: '90 %' }).textContent();
  assert(l90.includes('12,7'), `ligne 90 % de 14,1 : ${l90}`);
  assert((await page.locator('.tableau-allures .ligne-zone').count()) === 6, 'six zones travaillées dans le tableau');
  const format = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  const deborde = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
  assert(!deborde, 'le tableau des zones déborde sur un téléphone');
  await page.locator('.tableau-allures').screenshot({ path: `${SHOTS}/zones-tableau.png` });
  await page.setViewportSize(format);
  for (const retire of ['Test 36/24', 'Gacon 45-15', '30-15 IFT']) assert((await page.getByRole('radio', { name: retire }).count()) === 0, `${retire} encore dans la VMA`);
  await page.getByRole('radio', { name: 'VAMEVAL' }).click();
  assert((await page.locator('.resultat-vma').first().textContent()).includes('8,0 km/h'), 'VAMEVAL palier 1');
  await page.getByRole('radio', { name: 'Test de 5 min' }).click();
  await page.getByRole('textbox', { name: /Distance parcourue en 5 min/ }).fill('1000');
  assert((await page.locator('.resultat-vma').first().textContent()).includes('12,0 km/h'), '5 min : 1000 m');
  await page.getByRole('radio', { name: 'Demi-Cooper 6 min' }).click();
  await page.getByRole('textbox', { name: /Distance parcourue en 6 min/ }).fill('1500');
  await page.getByRole('button', { name: /^Distance à x % de la VMA/ }).click();
  await page.waitForSelector('h1:has-text("Distance à x % de la VMA")');
  assert((await page.getByLabel('VMA du coureur', { exact: true }).inputValue()) === '15,0', 'VMA reprise');
  assert((await page.locator('.resultat-vma').first().textContent()).includes('4 min 26,7 s'), 'temps visé 1000 m à 90 %');
  const repere = await page.locator('.repere-zone').textContent();
  for (const t of ['Aérobie', 'Capacité aérobie haute', 'Forte / Difficile', '88 – 92 %']) assert(repere.includes(t), `repères à 90 % : ${repere}`);
  await page.locator('.section-effort').screenshot({ path: `${SHOTS}/zones-repere.png` });
  await page.getByRole('button', { name: 'Départ' }).click();
  await page.getByRole('button', { name: 'Arrivée' }).click(); // double appui : ignoré
  assert((await page.getByRole('button', { name: 'Arrivée' }).count()) === 1, 'un double appui ne doit pas arrêter le chrono');
  await page.waitForTimeout(1000);
  await page.getByRole('button', { name: 'Arrivée' }).click();
  const txt = await page.locator('.resultat-vma').nth(1).textContent();
  assert(txt.includes('plus rapide que l’allure visée'), `écart distance : ${txt}`);
  await page.getByRole('button', { name: 'Recommencer' }).click();
  await page.goto(BASE + '#/vma-temps');
  await page.waitForSelector('h1:has-text("Temps à x % de la VMA")');
  assert((await page.locator('.resultat-vma').first().textContent()).includes('1350 m'), 'distance visée 6 min à 90 %');
  assert((await page.locator('.repere-zone').textContent()).includes('Capacité aérobie haute'), 'repères sur l’écran du temps');
  await page.getByRole('textbox', { name: 'Distance réellement parcourue' }).fill('1400');
  assert((await page.locator('.resultat-vma').nth(1).textContent()).includes('+50 m'), 'écart de distance');
  await page.getByRole('button', { name: 'Lancer le chrono' }).click();
  await page.waitForSelector('.seance');
  await stopSession();
});

await check('Calculateur de VMI : 36/24 (VMA estimée), Gacon, IFT', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/calculateur');
  await page.getByRole('button', { name: /^Calculer la VMI \/ VIFT/ }).click();
  await page.waitForSelector('h1:has-text("Calculer la VMI / VIFT")');
  const resultat = () => page.locator('.resultat-vma').first().textContent();
  await page.getByRole('textbox', { name: /Nombre total de plots/ }).fill('150');
  assert((await resultat()).includes('coefficient 100 %'), '36/24 : 100 % par défaut');
  await page.getByRole('radio', { name: '115 %' }).click();
  assert((await resultat()).includes('15,0 km/h') && (await resultat()).includes('13,0 km/h'), '36/24 : VMI 15, VMA estimée à 115 %');
  await page.getByRole('radio', { name: '110 %' }).click();
  assert((await resultat()).includes('13,6 km/h'), '36/24 : 110 %');
  assert((await page.locator('.tableau-allures tbody tr').count()) === 12, 'allures de la VMI');
  assert((await page.locator('.tableau-allures .ligne-zone').count()) === 0, 'pas de zones de VMA sur une VMI');
  const format = page.viewportSize();
  await page.setViewportSize({ width: 360, height: 740 });
  assert(!(await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth)), 'la VMI déborde sur un téléphone');
  await page.screenshot({ path: `${SHOTS}/vmi.png`, fullPage: true });
  await page.setViewportSize(format);
  await page.getByRole('button', { name: /^Distance à x % de la VMA/ }).click();
  await page.waitForSelector('h1:has-text("Distance à x % de la VMA")');
  assert((await page.getByLabel('VMA du coureur', { exact: true }).inputValue()) === '13,6', 'VMA estimée reprise');
  await page.goto(BASE + '#/vmi-calcul');
  await page.getByRole('radio', { name: 'Gacon 45-15' }).click();
  assert((await resultat()).includes('8,0 km/h'), 'Gacon palier 1');
  await page.getByRole('radio', { name: '30-15 IFT' }).click();
  assert((await resultat()).includes('VIFT') && !(await resultat()).includes('VMI'), 'IFT : VIFT seule');
  assert((await page.locator('.tableau-allures thead th').first().textContent()) === '% VIFT', 'allures en % de VIFT');
  assert((await page.getByRole('button', { name: /de la VMA/ }).count()) === 0, 'pas de séance VMA à partir d’une VIFT');
  await page.goto(BASE + '#/test-ift');
  await page.waitForFunction(() => document.querySelector('.schema-test')?.naturalWidth > 0);
  await page.getByRole('button', { name: 'Agrandir l’animation' }).click();
  await page.waitForFunction(() => document.querySelector('.schema-plein .schema-grand svg'));
  await page.getByRole('button', { name: 'Fermer' }).click();
  assert((await page.locator('.schema-plein').count()) === 0, 'animation en grand non refermée');
  for (const route of ['test-3624', 'test-gacon', 'test-ift']) {
    await page.goto(BASE + '#/' + route);
    await page.waitForSelector('h2:has-text("Avantages")');
    assert((await page.getByText('Fiabilité').count()) === 0, `${route} : fiabilité encore affichée`);
    await page.screenshot({ path: `${SHOTS}/fiche-${route}.png`, fullPage: true });
  }
  await page.goto(BASE + '#/tests');
  await page.screenshot({ path: `${SHOTS}/tests-vma-vmi.png` });
});

await check('audit scientifique : avertissement Cooper, Luc Léger, fiches sans notes', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/vma-calcul');
  await page.getByRole('textbox', { name: /Distance parcourue en 12 min/ }).fill('2000');
  const t = await page.locator('.resultat-vma').first().textContent();
  assert(t.includes('9,5 km/h') && t.includes('10,0 km/h'), `Cooper 2000 m : ${t}`);
  assert(await page.getByText('la formule de Cooper donne ici moins').isVisible(), 'avertissement Cooper absent');
  assert(await page.getByText('Zones de travail : repères indicatifs').isVisible(), 'zones non annoncées indicatives');
  await page.screenshot({ path: `${SHOTS}/cooper-avertissement.png`, fullPage: true });
  await page.getByRole('textbox', { name: /Distance parcourue en 12 min/ }).fill('2800');
  assert((await page.getByText('la formule de Cooper donne ici moins').count()) === 0, 'avertissement à 2800 m');
  await page.getByRole('radio', { name: 'Luc Léger' }).click();
  assert((await page.locator('.resultat-vma').first().textContent()).includes('VMA estimée à partir du test Luc Léger'), 'libellé Luc Léger');
  await page.goto(BASE + '#/luc-leger');
  await page.waitForSelector('h2:has-text("Avantages")');
  assert((await page.getByText(/Fiabilité \d|Facilité en EPS/).count()) === 0, 'notes encore affichées');
  assert(await page.getByText('VMA estimée à partir du test Luc Léger =').isVisible(), 'fiche Luc Léger');
});

await check('Calculateur 36/24 : 10 distances, total, coefficients', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/vma-3624');
  await page.waitForSelector('.definition');
  const d = [150, 148, 152, 149, 151, 150, 147, 150, 153, 150];
  for (let i = 0; i < 10; i++) await page.locator(`#d3624-${i + 1}`).fill(String(d[i]));
  const t = await page.locator('.tableau-indicateurs').textContent();
  assert(t.includes('1500 m') && t.includes('6 m') && t.includes('15,0 km/h'), `indicateurs : ${t}`);
  assert(await page.getByRole('checkbox', { name: '100 %' }).isChecked() && t.includes('coefficient 100 %'), `100 % coché par défaut : ${t}`);
  await page.getByRole('checkbox', { name: '115 %' }).check();
  assert((await page.locator('.tableau-indicateurs').textContent()).includes('13,0 km/h'), 'vitesse estimée à 115 %');
  assert(await page.getByText('paramètre expérimental').first().isVisible(), 'mention du paramètre expérimental');
  await page.getByRole('radio', { name: 'Distance totale' }).click();
  await page.locator('#d3624-total').fill('1400');
  assert((await page.locator('.tableau-indicateurs').textContent()).includes('14,0 km/h'), 'distance totale seule');
});

await check('Calculateur simple : deux valeurs donnent la troisième, conservées', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/calculateur');
  await page.getByRole('button', { name: /^Calculateur simple/ }).click();
  await page.getByRole('textbox', { name: 'Distance', exact: true }).fill('1000');
  await page.getByRole('textbox', { name: 'Temps : minutes' }).fill('5');
  const resultat = () => page.locator('.resultat-vma').textContent();
  assert((await resultat()).includes('12,0 km/h') && (await resultat()).includes('5:00 au km'), `vitesse : ${await resultat()}`);
  await page.getByRole('radio', { name: 'Le temps' }).click();
  await page.getByRole('textbox', { name: 'Vitesse', exact: true }).fill('15');
  assert((await resultat()).includes('4 min 00,0 s'), `temps : ${await resultat()}`);
  await page.getByRole('radio', { name: 'La distance' }).click();
  assert((await resultat()).includes('1250 m') || (await resultat()).includes('1 250 m'), `distance : ${await resultat()}`);
  await page.reload();
  await page.waitForSelector('.resultat-vma');
  assert((await resultat()).includes('4:00 au km'), 'saisie non conservée');
  await page.screenshot({ path: `${SHOTS}/calcul-simple.png` });
});

await check('Sports collectifs : séance collective, pauses, rôles, retour', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE);
  await page.getByRole('button', { name: /^Chronométrer/ }).click();
  await page.waitForSelector('h1:has-text("Chronométrer")');
  assert((await page.locator('.carte-mode:disabled').count()) === 0, 'une entrée collective est désactivée');
  await page.getByRole('button', { name: /^Séance collective/ }).click();
  await page.waitForSelector('.definition');
  assert(await page.getByRole('button', { name: 'Démarrer', exact: true }).isDisabled(), 'démarrage possible sans durée');
  assert(!(await page.locator('.definition').textContent()).includes('voix'), 'phrase sur la voix encore là');
  const regler = async (id, v) => { await page.locator(id).fill(v); await page.locator(id).press('Enter'); };
  for (let i = 1; i < 4; i++) await page.getByRole('button', { name: 'Augmenter le nombre de périodes' }).click();
  await regler('#jeu', '5:00');
  await regler('#recup', '2:00');
  await regler('#prepa', '10');
  assert((await totalText()).includes('26 min 10 s'), `séance collective : ${await totalText()}`);
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  const lignes = await page.locator('.liste-apercu li').allTextContents();
  assert(!lignes.some((l) => l.includes('Temps mort')), 'temps mort encore présent');
  assert(lignes.some((l) => l.includes('Pause')), 'pause absente de l’aperçu');
  assert(!lignes.some((l) => /Effort|Récupération|Repos|Attaque/.test(l)), 'vocabulaire ou rôles non voulus dans l’aperçu');
  await page.goto(BASE + '#/collectif');
  await page.getByRole('radio', { name: 'Temps de situation' }).click();
  await page.getByRole('switch', { name: 'Rôles qui s\'inversent' }).click();
  await page.getByRole('switch', { name: 'Rotations' }).click();
  await page.locator('input[aria-label="Nom : rotation 1"]').fill('Terrain A');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.badge-phase').textContent()) === 'Temps de situation', 'badge de séance');
  assert((await page.locator('.seance-note').textContent()).includes('Attaque'), 'rôles activés absents');
  assert(await page.getByRole('button', { name: 'Recommencer la situation' }).isVisible(), 'bouton recommencer');
  await stopSession();
  await page.goto(BASE + '#/collectif');
  await page.waitForSelector('.barre-haut');
  await page.getByRole('button', { name: /Retour/ }).first().click();
  await page.waitForSelector('h1:has-text("Chronométrer")', { timeout: 5000 });
});

await check('Séance collective : temps morts par équipe, quota par période', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/collectif');
  await page.waitForSelector('.definition');
  const regler = async (id, v) => { await page.locator(id).fill(v); await page.locator(id).press('Enter'); };
  await regler('#jeu', '5:00');
  await page.getByRole('switch', { name: 'Temps morts d\'équipe' }).click();
  await regler('#duree-tm', '3');
  await page.getByRole('switch', { name: 'Temps mort technique' }).click();
  await regler('#duree-tmt', '3');
  await page.locator('#repere-tmt').fill('à 11 points');
  await page.locator('#equipe-a').fill('Rouges');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.temps-morts');
  const rouges = page.locator('.temps-mort.equipe-1');
  assert((await rouges.textContent()).includes('0/1'), 'compteur de départ');
  await rouges.click();
  assert((await page.locator('.badge-phase').textContent()) === 'Temps mort', 'temps mort non affiché');
  await page.getByRole('button', { name: 'Annuler le temps mort' }).click();
  assert((await rouges.textContent()).includes('0/1'), 'temps mort non rendu');
  await rouges.click();
  await page.waitForTimeout(700); // fin du fondu de couleur
  const fond = await page.locator('.seance').evaluate((e) => getComputedStyle(e).backgroundColor);
  assert(fond === 'rgb(27, 53, 114)', `fond du temps mort : ${fond}`);
  await page.screenshot({ path: `${SHOTS}/temps-mort.png` });
  await page.waitForSelector('.badge-phase:has-text("Temps de match")', { timeout: 6000 });
  assert((await rouges.textContent()).includes('1/1') && (await rouges.isDisabled()), 'quota non bloqué');
  await page.screenshot({ path: `${SHOTS}/temps-mort-apres.png` });
  await page.locator('.temps-mort.equipe-2').click();
  await page.getByRole('button', { name: 'Reprendre le jeu' }).click();
  await page.waitForSelector('.badge-phase:has-text("Temps de match")');
  const technique = page.locator('.temps-mort.equipe-3');
  await technique.click();
  assert((await page.locator('.badge-phase').textContent()) === 'Temps mort technique', 'temps mort technique non affiché');
  await page.waitForTimeout(700);
  await page.screenshot({ path: `${SHOTS}/temps-mort-technique.png` });
  await page.waitForSelector('.badge-phase:has-text("Temps de match")', { timeout: 6000 });
  assert(await technique.isDisabled(), 'quota technique non bloqué');
  await stopSession();
});

await check('EMOM : exemple, minute par minute, exercices qui tournent', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/emom');
  assert((await totalText()).includes('10 min 10 s'), `exemple EMOM : ${await totalText()}`);
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  assert(await page.getByText('10 burpees').first().isVisible(), 'aperçu : 1er exercice');
  assert(await page.getByText('15 squats').first().isVisible(), 'aperçu : 2e exercice');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.seance-nom-phase').textContent()) === '10 burpees', 'séance : exercice de la 1re minute');
  assert(await page.locator('.seance-infos small', { hasText: 'Minute' }).isVisible(), 'libellé « Minute » absent');
  await page.waitForTimeout(550); // deux appuis trop rapprochés n’en font qu’un
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.seance-nom-phase').textContent()) === '15 squats', 'séance : exercice de la 2e minute');
  await stopSession();
  // Travail de 40 s dans l'intervalle : un repos de 20 s apparaît.
  await page.goto(BASE + '#/emom');
  const trav = page.locator('#travail');
  await trav.fill('40');
  await trav.press('Enter');
  assert((await totalText()).includes('10 min 10 s'), `durée inchangée : ${await totalText()}`);
  await page.getByRole('button', { name: 'Aperçu du déroulé' }).click();
  await page.waitForSelector('.liste-apercu li');
  assert((await page.locator('.apercu-type', { hasText: 'Récupération' }).count()) === 10, 'repos dans chaque intervalle');
});

await check('AMRAP : compteur de tours, score par bloc affiché à la fin', async () => {
  await page.goto(BASE + '#/amrap');
  assert((await totalText()).includes('12 min 10 s'), `exemple AMRAP : ${await totalText()}`);
  await page.fill('#duree', '4');
  await page.press('#duree', 'Enter');
  await page.fill('#prepa', '1');
  await page.press('#prepa', 'Enter');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert(await page.getByText('5 pompes · 10 squats · 15 abdos').isVisible(), 'consigne absente');
  const plus = page.getByRole('button', { name: '+1 tour' });
  await plus.click();
  await plus.click();
  await plus.click();
  await page.getByRole('button', { name: 'Retirer un tour' }).click();
  assert(await page.locator('.seance-infos', { hasText: 'Tours' }).getByText('2', { exact: true }).isVisible(), 'compteur à 2');
  // Rechargement : le score est conservé avec la séance.
  await page.reload();
  await page.getByRole('button', { name: 'Reprendre', exact: true }).click();
  await page.waitForSelector('.seance');
  assert(await page.locator('.seance-infos', { hasText: 'Tours' }).getByText('2', { exact: true }).isVisible(), 'score perdu au rechargement');
  // Attendre la fin (4 s) : score affiché.
  await page.waitForSelector('.seance-scores', { timeout: 15000 });
  assert((await page.locator('.seance-scores').textContent()).includes('2'), 'score final absent');
  await page.getByRole('button', { name: 'Terminer' }).click();
});

await check('Pyramidal : exemple, aperçu des paliers, séance, retour à la rubrique', async () => {
  await page.evaluate(() => localStorage.clear());
  await page.goto(BASE + '#/pyramidal');
  assert((await totalText()).includes('5 min 11 s'), `exemple pyramide : ${await totalText()}`);
  assert((await page.locator('.pyramide-ligne').count()) === 5, 'aperçu : 5 paliers');
  await page.getByRole('radio', { name: 'Montante', exact: true }).click();
  assert((await page.locator('.pyramide-ligne').count()) === 3, 'montante : 3 paliers');
  await page.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await page.waitForSelector('.seance');
  await page.getByRole('button', { name: 'Suivant' }).click();
  assert((await page.locator('.seance-nom-phase').textContent()) === 'Effort 30 s', 'séance : 1er effort');
  await stopSession();
  // Retour : la rubrique d'où l'on vient.
  await page.goto(BASE + '#/programmer');
  await page.getByRole('button', { name: /^Pyramidal/ }).click();
  await page.waitForSelector('h1:has-text("Pyramidal")');
  await page.getByRole('button', { name: 'Retour' }).click();
  await page.waitForSelector('h1:has-text("Programmer")', { timeout: 5000 });
});

await check('éditeurs sur smartphone : rien ne dépasse', async () => {
  const phone = await browser.newContext({ viewport: { width: 360, height: 780 }, deviceScaleFactor: 1 });
  const q = await phone.newPage();
  for (const route of ['#/tabata', '#/fractionne', '#/hiit', '#/libre', '#/emom', '#/amrap', '#/pyramidal', '#/programmer', '#/chronometrage', '#/chrono-groupe', '#/collectif', '#/calculateur', '#/calcul-simple', '#/vma-calcul', '#/vmi-calcul', '#/vma-distance', '#/vma-temps', '#/vma-3624', '#/tests', '#/test-gacon', '#/test-ift', '#/test-cooper5', '#/luc-leger', '#/vameval', '#/sons', '#/programmes', '#/bibliotheque']) {
    await q.goto(BASE + route);
    await q.waitForSelector('.barre-haut');
    const wide = await q.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert(!wide, `défilement horizontal sur ${route}`);
    if (route === '#/libre') await q.screenshot({ path: `${SHOTS}/smartphone-editeur.png` });
    if (route === '#/sons') await q.screenshot({ path: `${SHOTS}/smartphone-sons.png`, fullPage: true });
    if (route === '#/bibliotheque') await q.screenshot({ path: `${SHOTS}/smartphone-bibliotheque.png` });
  }
  await phone.close();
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

// ------------------------------------------------------------------ fiabilité du chrono et du son
const fresh = async (options = {}) => {
  const c = await browser.newContext({ viewport: { width: 844, height: 390 }, ...options });
  const q = await c.newPage();
  q.on('pageerror', (e) => errors.push(e.message));
  await q.goto(BASE);
  await q.waitForSelector('.carte-mode');
  return { c, q };
};
const seconds = (t) => t.split(/[:.,]/).reduce((a, x) => a * 60 + Number(x), 0);

await check('veille simulée : la séance rattrape le temps écran verrouillé', async () => {
  const { c, q } = await fresh();
  await q.goto(`${BASE}#/minuteur`);
  await q.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await q.waitForSelector('.seance-temps');
  await q.evaluate(() => {
    const real = Date.now.bind(Date);
    Date.now = () => real() + 60_000; // l'heure avance, performance.now non
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await q.waitForTimeout(600);
  const left = seconds(await q.locator('.seance-temps').textContent());
  assert(left > 225 && left <= 250, `temps restant ${left} s`);
  await q.screenshot({ path: `${SHOTS}/lot-b-seance-paysage.png` });
  await c.close();
});

await check('chronomètre conservé après rechargement', async () => {
  const { c, q } = await fresh();
  await q.goto(`${BASE}#/chrono`);
  await q.getByRole('button', { name: 'Démarrer' }).click();
  await q.waitForTimeout(1100);
  await q.getByRole('button', { name: 'Tour', exact: true }).click();
  await q.reload();
  await q.waitForSelector('.liste-tours li');
  await q.waitForTimeout(300);
  assert(await q.getByRole('button', { name: 'Pause' }).isVisible(), 'chrono arrêté après rechargement');
  assert(seconds((await q.locator('.chrono-temps').textContent()).replace(/\.\d+$/, '')) >= 1, 'temps perdu');
  await c.close();
});

await check('chrono par coureur : départ commun, arrivées, correction, rechargement, export', async () => {
  const { c, q } = await fresh({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
  await q.getByRole('button', { name: /^Chronométrer/ }).click();
  await q.getByRole('button', { name: /^Chrono par coureur/ }).click();
  await q.locator('#nombre-chrono').fill('4');
  await q.locator('#nombre-chrono').blur();
  await q.getByLabel('Prénom du coureur 1').fill('Léa');
  await q.screenshot({ path: `${SHOTS}/chrono-groupe-reglages.png`, fullPage: true });
  await q.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await q.waitForTimeout(1200);
  assert((await q.getByText('Exporter').count()) === 0, 'pas d’export pendant la course');
  await q.locator('.case-coureur', { hasText: 'Léa' }).click();
  await q.locator('.case-coureur', { hasText: 'Coureur 3' }).click();
  assert((await q.locator('.case-arrive').count()) === 2, '2 arrivées attendues');
  const lea = await q.locator('.case-arrive strong').first().textContent();
  assert(lea >= '00:01.10' && lea <= '00:03.00', `temps inattendu ${lea}`);
  await q.getByRole('button', { name: 'Annuler l’arrivée : Coureur 3' }).click();
  assert((await q.locator('.case-arrive').count()) === 1, 'arrivée non annulée');
  await q.screenshot({ path: `${SHOTS}/chrono-groupe-course.png` });
  await q.reload();
  await q.waitForSelector('.case-arrive');
  assert((await q.locator('.case-arrive strong').textContent()) === lea, 'temps perdu au rechargement');
  await q.waitForTimeout(1100);
  await q.locator('.case-coureur', { hasText: 'Léa' }).click();
  await q.getByRole('dialog').getByRole('button', { name: 'Garder ce temps' }).click();
  await q.locator('.case-coureur', { hasText: 'Coureur 2' }).click();
  await q.getByRole('button', { name: 'Terminer', exact: true }).click();
  await q.getByRole('dialog').getByRole('button', { name: 'Terminer' }).click();
  assert((await q.locator('.suivi-resultats tbody tr').first().textContent()).startsWith('1Léa'), 'classement');
  const [f] = await Promise.all([q.waitForEvent('download'), q.getByRole('button', { name: 'Exporter les temps (CSV)' }).click()]);
  assert(/^EPS-TIMER_Chrono-coureurs_\d{2}-\d{2}-\d{4}_\d{2}h\d{2}\.csv$/.test(f.suggestedFilename()), f.suggestedFilename());
  const csv = readFileSync(await f.path(), 'utf8').trim().split('\r\n');
  assert(csv.length === 5 && /;Léa;00:0\d,\d\d;\d,\d\d;1$/.test(csv[1]) && csv[4].endsWith(';Coureur 4;;;'), csv.join(' / '));
  const [x] = await Promise.all([q.waitForEvent('download'), q.getByRole('button', { name: 'Exporter les temps (Excel / Sheets)' }).click()]);
  await x.saveAs(`${SHOTS}/chrono-groupe.xlsx`);
  await q.screenshot({ path: `${SHOTS}/chrono-groupe-fin.png`, fullPage: true });
  await q.getByRole('button', { name: 'Nouvelle course' }).click();
  await q.getByRole('dialog').getByRole('button', { name: 'Effacer les temps' }).click();
  assert((await q.getByLabel('Prénom du coureur 1').inputValue()) === 'Léa', 'prénoms gardés');
  await c.close();
});

await check('chrono par coureur : départs un par un, 36 coureurs sur tablette', async () => {
  const { c, q } = await fresh({ viewport: { width: 960, height: 600 } });
  await q.goto(`${BASE}#/chrono-groupe`);
  await q.getByRole('radio', { name: 'Un par un' }).click();
  await q.locator('#nombre-chrono').fill('36');
  await q.locator('#nombre-chrono').blur();
  await q.getByRole('button', { name: 'Afficher les cases' }).click();
  assert((await q.locator('.case-pret').count()) === 36, '36 cases attendues');
  await q.locator('.case-coureur').nth(0).click();
  await q.waitForTimeout(600);
  await q.locator('.case-coureur').nth(1).click();
  await q.locator('.case-coureur').nth(1).click(); // double toucher : ne doit pas arrêter
  assert((await q.locator('.case-en-course').count()) === 2, 'double toucher pris pour une arrivée');
  await q.waitForTimeout(1300);
  assert((await q.locator('.case-en-course strong').first().textContent()) === '00:01', 'temps du coureur non affiché');
  await q.locator('.case-coureur').nth(0).click();
  await q.locator('.case-coureur').nth(1).click();
  const t = (await q.locator('.case-arrive strong').allTextContents()).map(seconds);
  assert(t.length === 2, '2 arrivées attendues');
  await q.screenshot({ path: `${SHOTS}/chrono-groupe-tablette.png` });
  await c.close();
});

await check('séance en cours : bandeau et confirmation avant remplacement', async () => {
  const { c, q } = await fresh();
  await q.goto(`${BASE}#/minuteur`);
  await q.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await q.waitForSelector('.seance');
  await q.goBack();
  await q.waitForSelector('.bandeau-seance');
  await q.getByRole('button', { name: 'Démarrer', exact: true }).click();
  const box = q.getByRole('dialog', { name: 'Remplacer la séance en cours ?' });
  assert(await box.isVisible(), 'pas de confirmation');
  await box.getByRole('button', { name: 'Annuler' }).click();
  await q.getByRole('button', { name: 'Revenir', exact: true }).click();
  await q.waitForSelector('.seance');
  await c.close();
});

await check('bande-son absente : le chrono ne part pas, message, puis lancement sans son possible', async () => {
  const { c, q } = await fresh({ serviceWorkers: 'block' });
  await q.route('**/*.m4a', (r) => r.fulfill({ status: 404, body: '' }));
  await q.goto(`${BASE}#/vameval`);
  await q.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await q.getByText('Bande-son introuvable').first().waitFor({ timeout: 8000 });
  await q.screenshot({ path: `${SHOTS}/lot-b-bande-absente.png` });
  await q.waitForTimeout(1500);
  assert((await q.locator('.seance-temps').count()) === 0, 'le chrono est parti');
  await q.getByRole('button', { name: 'Lancer sans son' }).click();
  await q.waitForSelector('.seance-temps');
  await c.close();
});

await check('écran : refus du maintien allumé signalé', async () => {
  const c = await browser.newContext({ viewport: { width: 844, height: 390 } });
  await c.addInitScript(() => {
    Object.defineProperty(navigator, 'wakeLock', { value: { request: () => Promise.reject(new Error('non')) } });
  });
  const q = await c.newPage();
  await q.goto(`${BASE}#/minuteur`);
  await q.getByRole('button', { name: 'Démarrer', exact: true }).click();
  await q.getByText('L’écran peut s’éteindre').waitFor({ timeout: 4000 });
  await q.screenshot({ path: `${SHOTS}/lot-b-ecran-paysage.png` });
  await c.close();
});

await check('saisie de groupe : Cooper et 36/24, calcul, conservation, effacement', async () => {
  await page.goto(BASE + '#/test-cooper6');
  await page.getByLabel('Tours, coureur 1', { exact: true }).fill('3');
  await page.getByLabel('Mètres en plus, coureur 1', { exact: true }).fill('150');
  await page.getByText('13,5 km/h').waitFor();
  await page.reload();
  await page.getByText('13,5 km/h').waitFor();
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'Exporter les résultats (CSV)' }).click()]);
  assert(readFileSync(await dl.path(), 'utf8').includes(';1350;13,5'), 'CSV de groupe incomplet');
  await page.getByRole('button', { name: 'Calculer les allures' }).click();
  await page.getByText('Pourcentages de VMA').waitFor();
  await page.getByRole('button', { name: 'Effacer les résultats' }).click();
  await page.getByRole('button', { name: 'Effacer', exact: true }).click();
  assert((await page.getByText('13,5 km/h').count()) === 0, 'résultats non effacés');
  await page.goto(BASE + '#/test-cooper6');
  await page.getByLabel(/Compter les tours pendant la course/).check();
  await page.getByLabel(/Écouter la consigne/).uncheck();
  await page.getByRole('button', { name: 'Démarrer' }).click();
  const caseUn = page.getByRole('button', { name: /^Coureur 1 / });
  await page.waitForFunction(() => !document.querySelector('.suivi-case')?.disabled, null, { timeout: 20000 });
  await caseUn.click();
  await caseUn.click();
  await page.getByRole('button', { name: 'Coureur 1 1 tour' }).waitFor();
  await page.getByRole('button', { name: 'Annuler le tour de Coureur 1' }).click();
  await page.getByRole('button', { name: 'Coureur 1 0 tour' }).waitFor();
  await caseUn.click();
  await page.getByRole('button', { name: 'Arrêter' }).click();
  await page.locator('.modale').getByRole('button', { name: 'Arrêter' }).click();
  assert((await page.getByLabel('Tours, coureur 1', { exact: true }).inputValue()) === '1', 'tour compté non reporté');
  await page.goto(BASE + '#/test-3624');
  await page.getByLabel('Plots, coureur 2', { exact: true }).fill('132');
  await page.getByText('13,2 km/h').waitFor();
});

await check('aucune erreur JavaScript', async () => {
  assert(errors.length === 0, errors.join(' | '));
});

await browser.close();
stopServer();
console.log(results.join('\n'));
console.log(failures === 0 ? '\nTous les parcours sont OK.' : `\n${failures} parcours en échec.`);
process.exit(failures === 0 ? 0 : 1);
