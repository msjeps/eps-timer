/**
 * Classeur Excel (.xlsx) d'une seule feuille, sans bibliothèque : un zip non compressé.
 * Contrairement au CSV, l'encodage et les types (nombre, durée, date) sont écrits dans
 * le fichier : le tableur n'a rien à deviner, quels que soient ses réglages.
 * Module pur (ni React ni DOM).
 */

export const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';

/** Formats, dans l'ordre des styles du fichier (0 : sans format, 1 : titre en gras). */
const FORMATS = { date: 'dd/mm/yyyy hh:mm', duree: '[mm]:ss', centiemes: '[mm]:ss.00', dixieme: '0.0', centieme: '0.00', dixiemes: '[mm]:ss.0' };

export type Cellule = string | number | null | { n: number; format: keyof typeof FORMATS } | { titre: string };

/** Durée en millisecondes (une durée Excel est une fraction de jour). */
export const duree = (ms: number, format: 'duree' | 'centiemes' | 'dixiemes' = 'duree'): Cellule => ({ n: ms / 86_400_000, format });

/** Date et heure locales, à la minute. */
export const dateHeure = (d: Date): Cellule => ({
  n: Date.UTC(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes()) / 86_400_000 + 25_569,
  format: 'date',
});

const xml = (s: string) =>
  s
    // Caractères interdits en XML : le fichier entier deviendrait illisible.
    .replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g, '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

function cellule(c: Cellule, ref: string): string {
  if (c === null || c === '') return '';
  if (typeof c === 'number') return `<c r="${ref}"><v>${c}</v></c>`;
  if (typeof c === 'object' && 'n' in c) return `<c r="${ref}" s="${Object.keys(FORMATS).indexOf(c.format) + 2}"><v>${c.n}</v></c>`;
  const titre = typeof c === 'object';
  // Texte « en ligne » : jamais interprété comme une formule.
  return `<c r="${ref}" t="inlineStr"${titre ? ' s="1"' : ''}><is><t xml:space="preserve">${xml(titre ? c.titre : c)}</t></is></c>`;
}

const NS = 'http://schemas.openxmlformats.org';
const ENTETE = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';

function parties(feuille: string, lignes: readonly (readonly Cellule[])[], largeurs: readonly number[]): [string, string][] {
  const cols = largeurs.map((l, i) => `<col min="${i + 1}" max="${i + 1}" width="${l}" customWidth="1"/>`).join('');
  const rangees = lignes
    .map((l, y) => `<row r="${y + 1}">${l.map((c, x) => cellule(c, `${String.fromCharCode(65 + x)}${y + 1}`)).join('')}</row>`)
    .join('');
  const formats = Object.values(FORMATS);
  const type = (part: string, t: string) => `<Override PartName="/xl/${part}" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.${t}+xml"/>`;
  const rel = (id: number, t: string, cible: string) => `<Relationship Id="rId${id}" Type="${NS}/officeDocument/2006/relationships/${t}" Target="${cible}"/>`;
  return [
    [
      '[Content_Types].xml',
      `<Types xmlns="${NS}/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/>${type('workbook.xml', 'sheet.main')}${type('worksheets/sheet1.xml', 'worksheet')}${type('styles.xml', 'styles')}</Types>`,
    ],
    ['_rels/.rels', `<Relationships xmlns="${NS}/package/2006/relationships">${rel(1, 'officeDocument', 'xl/workbook.xml')}</Relationships>`],
    [
      'xl/workbook.xml',
      `<workbook xmlns="${NS}/spreadsheetml/2006/main" xmlns:r="${NS}/officeDocument/2006/relationships"><sheets><sheet name="${xml(feuille)}" sheetId="1" r:id="rId1"/></sheets></workbook>`,
    ],
    [
      'xl/_rels/workbook.xml.rels',
      `<Relationships xmlns="${NS}/package/2006/relationships">${rel(1, 'worksheet', 'worksheets/sheet1.xml')}${rel(2, 'styles', 'styles.xml')}</Relationships>`,
    ],
    [
      'xl/styles.xml',
      `<styleSheet xmlns="${NS}/spreadsheetml/2006/main"><numFmts count="${formats.length}">${formats.map((f, i) => `<numFmt numFmtId="${164 + i}" formatCode="${xml(f)}"/>`).join('')}</numFmts><fonts count="2"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font></fonts><fills count="2"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="${formats.length + 2}"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>${formats.map((_, i) => `<xf numFmtId="${164 + i}" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>`).join('')}</cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`,
    ],
    ['xl/worksheets/sheet1.xml', `<worksheet xmlns="${NS}/spreadsheetml/2006/main"><cols>${cols}</cols><sheetData>${rangees}</sheetData></worksheet>`],
  ];
}

function crc32(octets: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < octets.length; i++) {
    c ^= octets[i]!;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

/** Suite de champs petit-boutistes de 2 ou 4 octets. */
function champs(...valeurs: [number, 2 | 4][]): number[] {
  return valeurs.flatMap(([v, taille]) => Array.from({ length: taille }, (_, i) => (v >>> (8 * i)) & 0xff));
}

function zip(fichiers: [string, string][]): Uint8Array<ArrayBuffer> {
  const utf8 = new TextEncoder();
  const morceaux: ArrayLike<number>[] = [];
  const repertoire: ArrayLike<number>[] = [];
  let position = 0;
  let tailleRepertoire = 0;
  for (const [nom, contenu] of fichiers) {
    const n = utf8.encode(nom);
    const d = utf8.encode(ENTETE + contenu);
    // Version 2.0, noms en UTF-8, sans compression, date fixe (01/01/1980).
    const commun: [number, 2 | 4][] = [[20, 2], [0x800, 2], [0, 2], [0, 2], [0x21, 2], [crc32(d), 4], [d.length, 4], [d.length, 4], [n.length, 2], [0, 2]];
    const local = champs([0x04034b50, 4], ...commun);
    const central = champs([0x02014b50, 4], [20, 2], ...commun, [0, 2], [0, 2], [0, 2], [0, 4], [position, 4]);
    morceaux.push(local, n, d);
    repertoire.push(central, n);
    position += local.length + n.length + d.length;
    tailleRepertoire += central.length + n.length;
  }
  const fin = champs([0x06054b50, 4], [0, 2], [0, 2], [fichiers.length, 2], [fichiers.length, 2], [tailleRepertoire, 4], [position, 4], [0, 2]);
  const tout = [...morceaux, ...repertoire, fin];
  const sortie = new Uint8Array(position + tailleRepertoire + fin.length);
  let i = 0;
  for (const m of tout) {
    sortie.set(m, i);
    i += m.length;
  }
  return sortie;
}

/** `largeurs` : largeur des colonnes, en caractères (26 au plus : A à Z). */
export function xlsx(feuille: string, lignes: readonly (readonly Cellule[])[], largeurs: readonly number[]): Uint8Array<ArrayBuffer> {
  return zip(parties(feuille, lignes, largeurs));
}
