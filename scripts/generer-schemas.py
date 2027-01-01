#!/usr/bin/env python3
"""Animations SVG des fiches de tests VMA et VMI (public/schemas/).

Usage : python3 scripts/generer-schemas.py
Même présentation que 30-15-ift.svg (écrit à la main, non régénéré ici).
Animations SMIL : elles fonctionnent dans une balise <img>, sans JavaScript.
"""
from pathlib import Path
from xml.sax.saxutils import escape

SORTIE = Path(__file__).resolve().parent.parent / 'public' / 'schemas'

FOND, SOL, BLANC, GRIS = '#0f1a30', '#1d2d4e', '#fff', '#b8c4da'
ORANGE, JAUNE, VERT = '#ff6a2b', '#f4b942', '#3ecf8e'


def nb(x):
    return f'{x:.4f}'.rstrip('0').rstrip('.') or '0'


def texte(x, y, t, taille=14, couleur=GRIS, gras=False, ancre='middle', dedans=''):
    g = ' font-weight="700"' if gras else ''
    return f'<text x="{nb(x)}" y="{nb(y)}" fill="{couleur}" font-size="{taille}"{g} text-anchor="{ancre}">{escape(t)}{dedans}</text>'


def paliers(attr, dur, etapes):
    """Changement net de valeur aux instants donnés : [(t_en_s, valeur), ...], le premier à t = 0."""
    temps = ';'.join(nb(t / dur) for t, _ in etapes)
    valeurs = ';'.join(str(v) for _, v in etapes)
    return (f'<animate attributeName="{attr}" dur="{nb(dur)}s" repeatCount="indefinite" calcMode="discrete" '
            f'keyTimes="{temps}" values="{valeurs}"/>')


def visible(dur, intervalles):
    """Opacité à 1 pendant les intervalles [(début, fin), ...] (secondes d'animation)."""
    etapes = [(0, 0)]
    for debut, fin in intervalles:
        if debut <= etapes[-1][0]:
            etapes[-1] = (etapes[-1][0], 1)
        else:
            etapes.append((debut, 1))
        if fin < dur:
            etapes.append((fin, 0))
    return paliers('opacity', dur, etapes)


def legende(dur, intervalles, t, couleur=ORANGE, y=358):
    return texte(360, y, t, 20, couleur, True, dedans=visible(dur, intervalles)).replace('<text ', '<text opacity="0" ', 1)


def bip(x, y, dur, instants, mot='BIP', duree=0.6, r=24):
    inter = [(t, min(t + duree, dur)) for t in instants]
    return (f'<g opacity="0"><circle cx="{x}" cy="{y}" r="{r}" fill="{BLANC}"/>'
            f'{texte(x, y + 6, mot, 16, FOND, True)}{visible(dur, inter)}</g>')


def deplacement(attr, dur, points):
    """Déplacement à vitesse constante entre les points [(t, position), ...], de t = 0 à t = dur."""
    temps = ';'.join(nb(t / dur) for t, _ in points)
    valeurs = ';'.join(nb(v) for _, v in points)
    return (f'<animate attributeName="{attr}" dur="{nb(dur)}s" repeatCount="indefinite" calcMode="linear" '
            f'keyTimes="{temps}" values="{valeurs}"/>')


def svg(nom, titre, sous_titre, aria, corps, bas):
    contenu = '\n'.join([
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 420" font-family="sans-serif" role="img" aria-label="{escape(aria)}">',
        f'<rect width="720" height="420" fill="{FOND}"/>',
        texte(360, 34, titre, 24, BLANC, True),
        texte(360, 58, sous_titre),
        *corps,
        texte(360, 396, bas),
        '</svg>',
    ])
    (SORTIE / f'{nom}.svg').write_text(contenu, encoding='utf-8')


# ------------------------------------------------------------------ Piste ovale
X1, X2, HAUT, BAS = 220, 500, 100, 300
RAYON = (BAS - HAUT) / 2
DROITE = X2 - X1
VIRAGE = 3.14159265 * RAYON
TOUR = 2 * DROITE + 2 * VIRAGE
# Départ au milieu de la ligne du bas, sens inverse des aiguilles d'une montre.
MILIEU = (X1 + X2) / 2


def chemin(tours=1):
    un = f'L{X2} {BAS} A{nb(RAYON)} {nb(RAYON)} 0 0 0 {X2} {HAUT} L{X1} {HAUT} A{nb(RAYON)} {nb(RAYON)} 0 0 0 {X1} {BAS} L{nb(MILIEU)} {BAS}'
    return f'M{nb(MILIEU)} {BAS} ' + ' '.join([un] * tours)


def point_piste(d):
    """Position à la distance d (en pixels) depuis le départ."""
    import math
    d %= TOUR
    if d <= DROITE / 2:
        return MILIEU + d, BAS
    d -= DROITE / 2
    if d <= VIRAGE:
        a = d / RAYON
        return X2 + RAYON * math.sin(a), HAUT + RAYON + RAYON * math.cos(a)
    d -= VIRAGE
    if d <= DROITE:
        return X2 - d, HAUT
    d -= DROITE
    if d <= VIRAGE:
        a = d / RAYON
        return X1 - RAYON * math.sin(a), HAUT + RAYON - RAYON * math.cos(a)
    return X1 + (d - VIRAGE), BAS


def piste():
    return (f'<path d="{chemin()}" fill="none" stroke="{SOL}" stroke-width="34"/>'
            f'<line x1="{nb(MILIEU)}" y1="{BAS - 17}" x2="{nb(MILIEU)}" y2="{BAS + 17}" stroke="{BLANC}" stroke-width="3"/>')


def plot(x, y, r=7):
    return f'<circle cx="{nb(x)}" cy="{nb(y)}" r="{r}" fill="{JAUNE}"/>'


def coureur_piste(dur, course=None, tours=1):
    """Coureur sur la piste ; `course` : durée de course avant l'arrêt (sinon toute la boucle)."""
    extra = ''
    if course is not None:
        extra = f' calcMode="linear" keyPoints="0;1;1" keyTimes="0;{nb(course / dur)};1"'
    return (f'<circle r="15" fill="{ORANGE}" stroke="{BLANC}" stroke-width="3">'
            f'<animateMotion dur="{nb(dur)}s" repeatCount="indefinite" path="{chemin(tours)}"{extra}/></circle>')


# ------------------------------------------------------------------ Piste de 400 m
# Proportions d'une piste d'athlétisme (couloir 1) : lignes droites de 84,39 m, virages de rayon 36,5 m.
# Départ habituel : la ligne d'arrivée, au bout de la ligne droite du bas, puis sens inverse des aiguilles d'une montre.
ECHELLE = 2.9  # pixels par mètre
P_RAYON, P_DROITE = 36.5 * ECHELLE, 84.39 * ECHELLE
P_HAUT = 90
P_BAS = P_HAUT + 2 * P_RAYON
P_X1, P_X2 = 360 - P_DROITE / 2, 360 + P_DROITE / 2
P_VIRAGE = 3.14159265 * P_RAYON
P_TOUR = 2 * P_DROITE + 2 * P_VIRAGE


def point_400(m):
    """Position (x, y) à m mètres de la ligne de départ."""
    import math
    d = (m * P_TOUR / 400) % P_TOUR
    if d <= P_VIRAGE:
        a = d / P_RAYON
        return P_X2 + P_RAYON * math.sin(a), P_HAUT + P_RAYON + P_RAYON * math.cos(a)
    d -= P_VIRAGE
    if d <= P_DROITE:
        return P_X2 - d, P_HAUT
    d -= P_DROITE
    if d <= P_VIRAGE:
        a = d / P_RAYON
        return P_X1 - P_RAYON * math.sin(a), P_HAUT + P_RAYON - P_RAYON * math.cos(a)
    return P_X1 + (d - P_VIRAGE), P_BAS


def test_a_plots(nom, titre, aria, plot_m, accel, bas):
    """VAMEVAL et Léger-Boucher : piste de 400 m, un bip à chaque plot, départ à 8 km/h."""
    nb_plots = 400 // plot_m
    entre = plot_m / (8 / 3.6) / accel
    dur = entre * nb_plots
    r = nb(P_RAYON)
    trace = (f'M{nb(P_X2)} {nb(P_BAS)} A{r} {r} 0 0 0 {nb(P_X2)} {P_HAUT} L{nb(P_X1)} {P_HAUT} '
             f'A{r} {r} 0 0 0 {nb(P_X1)} {nb(P_BAS)} L{nb(P_X2)} {nb(P_BAS)}')
    corps = [f'<path d="{trace}" fill="none" stroke="{SOL}" stroke-width="28"/>',
             f'<line x1="{nb(P_X2)}" y1="{nb(P_BAS - 14)}" x2="{nb(P_X2)}" y2="{nb(P_BAS + 14)}" stroke="{BLANC}" stroke-width="4"/>',
             texte(P_X2, P_BAS - 24, 'Départ', 16, BLANC, True)]
    corps += [plot(*point_400(plot_m * i), r=6) for i in range(nb_plots)]
    # Repères de distance, à l'extérieur de la piste.
    for m, dx, dy, ancre in ((100, 22, 0, 'start'), (200, 0, -20, 'middle'), (300, -22, 0, 'end')):
        x, y = point_400(m)
        corps.append(texte(x + dx, y + dy + 5, f'{m} m', 14, GRIS, ancre=ancre))
    corps.append(texte(360, 172, f'Plots tous les {plot_m} m', 18, BLANC, True))
    corps.append(texte(360, 196, f'Piste de 400 m : {nb_plots} plots'))
    corps.append(bip(360, 232, dur, [entre * i for i in range(nb_plots)], duree=min(0.4, entre / 2)))
    corps.append(f'<circle r="13" fill="{ORANGE}" stroke="{BLANC}" stroke-width="3">'
                 f'<animateMotion dur="{nb(dur)}s" repeatCount="indefinite" calcMode="paced" path="{trace}"/></circle>')
    corps.append(texte(360, 358, 'À chaque bip, être au plot suivant', 20, ORANGE, True))
    svg(nom, titre, f'Animation accélérée {accel} fois', aria, corps, bas)


def test_distance(nom, titre, minutes, accel, tours, formule, aria):
    """Cooper, demi-Cooper, 5 minutes : la plus grande distance possible."""
    minute = 60 / accel
    course = minute * minutes
    dur = course + 5
    corps = [piste(), coureur_piste(dur, course, tours)]
    corps.append(texte(360, 176, 'Temps écoulé', 14))
    for m in range(minutes + 1):
        fin = dur if m == minutes else minute * (m + 1)
        t = texte(360, 214, f'{m} min', 34, BLANC, True, dedans=visible(dur, [(minute * m, fin)]))
        corps.append(t.replace('<text ', '<text opacity="0" ', 1))
    corps.append(bip(360, 252, dur, [0] + [minute * m for m in range(1, minutes)], duree=0.6, r=22))
    corps.append(bip(360, 252, dur, [course - (5 - i) * 0.4 for i in range(5)], '•', duree=0.2, r=16))
    corps.append(bip(360, 252, dur, [course], 'FIN', duree=5, r=28))
    corps.append(legende(dur, [(0, course - 2)], 'Courir le plus loin possible'))
    corps.append(legende(dur, [(course - 2, course)], '5 bips courts : c’est bientôt fini', JAUNE))
    corps.append(legende(dur, [(course, dur)], 'Bip long : on relève la distance', VERT))
    svg(nom, titre, f'Animation accélérée {accel} fois', aria, corps, formule)


def luc_leger():
    accel = 3
    t = 20 / (8 / 3.6) / accel  # 20 m à 8 km/h
    dur = 2 * t
    corps = [f'<rect x="80" y="120" width="560" height="150" fill="{SOL}"/>']
    for x, m in ((80, '0 m'), (640, '20 m')):
        corps.append(f'<line x1="{x}" y1="112" x2="{x}" y2="278" stroke="{BLANC}" stroke-width="3"/>')
        corps.append(plot(x, 112) + plot(x, 278))
        corps.append(texte(x, 304, m))
    corps.append(bip(640, 150, dur, [t]))
    corps.append(bip(80, 150, dur, [0]))
    corps.append(f'<circle cx="80" cy="195" r="15" fill="{ORANGE}" stroke="{BLANC}" stroke-width="3">'
                 + deplacement('cx', dur, [(0, 80), (t, 640), (dur, 80)]) + '</circle>')
    corps.append(texte(360, 358, 'Bip : un pied sur la ligne, demi-tour', 20, ORANGE, True))
    svg('luc-leger', 'Luc Léger : palier 1 (8 km/h)', f'Animation accélérée {accel} fois',
        'Animation du palier 1 : allers-retours entre deux lignes distantes de 20 mètres, un bip à chaque ligne.',
        corps, '+0,5 km/h chaque minute : les bips se rapprochent.')


def test_3624():
    accel = 4
    run, walk = 36 / accel, 24 / accel
    dur = run + walk
    x0, pas = 60, 40  # un plot tous les 10 m, 40 px
    plots = 15
    couru = 12.6  # 126 m en 36 s
    corps = [f'<rect x="40" y="140" width="640" height="100" fill="{SOL}"/>']
    for i in range(plots + 1):
        x = x0 + pas * i
        corps.append(plot(x, 240))
        if i % 5 == 0:
            corps.append(texte(x, 266, f'{10 * i} m'))
    corps.append(f'<line x1="{x0}" y1="132" x2="{x0}" y2="248" stroke="{BLANC}" stroke-width="3"/>')
    corps.append(texte(x0, 122, 'Départ', 14, BLANC, True))
    # Compteur de l'observateur.
    corps.append(texte(360, 96, 'L’observateur compte les plots franchis', 14))
    instants = [run * i / couru for i in range(1, 13)]
    for n in range(13):
        debut = 0 if n == 0 else instants[n - 1]
        fin = dur if n == 12 else instants[n]
        t = texte(360, 128, f'{n} plot{"s" if n > 1 else ""}', 26, JAUNE, True, dedans=visible(dur, [(debut, fin)]))
        corps.append(t.replace('<text ', '<text opacity="0" ', 1))
    corps.append(bip(640, 172, dur, [0, run]))
    arret, replace = x0 + pas * couru, x0 + pas * 13
    corps.append(f'<circle cx="{x0}" cy="205" r="15" fill="{ORANGE}" stroke="{BLANC}" stroke-width="3">'
                 + deplacement('cx', dur, [(0, x0), (run, arret), (run + walk / 3, replace), (dur, replace)])
                 + paliers('fill', dur, [(0, ORANGE), (run, VERT)]) + '</circle>')
    corps.append(legende(dur, [(0, run)], 'Course : 36 s à fond', y=320))
    corps.append(legende(dur, [(run, dur)], 'Marche : 24 s pour se replacer au plot le plus proche', VERT, y=320))
    corps.append(texte(360, 354, '10 courses. La suivante repart de ce plot.', 16, BLANC))
    svg('36-24', 'Test 36/24 : une course sur 10', f'Animation accélérée {accel} fois',
        'Animation d’une course : 36 secondes à fond le long de plots tous les 10 mètres, puis 24 secondes de marche jusqu’au plot le plus proche.',
        corps, 'Exemple : 12 plots franchis = 120 m pour cette course.')


def gacon():
    accel = 6
    run, rest = 45 / accel, 15 / accel
    dur = 2 * (run + rest)
    depart, p1, p2 = 90, 520, 620  # schéma non à l'échelle
    t1, t2, t3 = run, run + rest, 2 * run + rest
    corps = [f'<rect x="{depart}" y="140" width="{660 - depart}" height="100" fill="{SOL}"/>']
    corps.append(f'<line x1="{depart}" y1="132" x2="{depart}" y2="248" stroke="{BLANC}" stroke-width="3"/>')
    corps.append(texte(depart, 122, 'Départ', 14, BLANC, True))
    for x, nom, m in ((p1, 'Plot 1', '100 m'), (p2, 'Plot 2', '106,25 m')):
        corps.append(f'<line x1="{x}" y1="140" x2="{x}" y2="240" stroke="{JAUNE}" stroke-width="2" stroke-dasharray="6 6"/>')
        corps.append(plot(x, 240))
        corps.append(texte(x, 122, nom, 14, BLANC, True))
        corps.append(texte(x, 266, m))
    corps.append(bip(305, 100, dur, [0, t2], duree=0.4, r=20))
    corps.append(bip(305, 100, dur, [t1, t3], 'BIIIP', duree=1, r=28))
    corps.append(f'<circle cx="{depart}" cy="190" r="15" fill="{ORANGE}" stroke="{BLANC}" stroke-width="3">'
                 + deplacement('cx', dur, [(0, depart), (t1, p1), (t2, p2), (t3, depart), (dur, depart)])
                 + paliers('fill', dur, [(0, ORANGE), (t1, VERT), (t2, ORANGE), (t3, VERT)]) + '</circle>')
    corps.append(legende(dur, [(0, t1)], 'Palier 1 (8 km/h) : aller, 45 s', y=320))
    corps.append(legende(dur, [(t1, t2)], 'Récupération 15 s : marcher jusqu’au plot 2', VERT, y=320))
    corps.append(legende(dur, [(t2, t3)], 'Palier 2 (8,5 km/h) : retour, 45 s', y=320))
    corps.append(legende(dur, [(t3, dur)], 'Récupération 15 s au départ', VERT, y=320))
    corps.append(texte(360, 354, 'Puis départ → plot 3, marche au plot 4, retour, etc.', 16, BLANC))
    svg('gacon', 'Gacon 45-15 : paliers 1 et 2', f'Animation accélérée {accel} fois',
        'Animation des deux premiers paliers : 45 secondes de course jusqu’au plot 1, 15 secondes de marche jusqu’au plot 2, puis retour au départ en 45 secondes.',
        corps, 'Schéma non à l’échelle : les plots sont espacés de 6,25 m.')


def main():
    SORTIE.mkdir(parents=True, exist_ok=True)
    test_a_plots('vameval', 'VAMEVAL : départ à 8 km/h',
                 'Animation : un tour de piste de 400 mètres depuis la ligne de départ, un bip à chaque plot tous les 20 mètres.',
                 20, 12, '+0,5 km/h chaque minute : les bips se rapprochent.')
    test_a_plots('leger-boucher', 'Léger-Boucher : départ à 8 km/h',
                 'Animation : un tour de piste de 400 mètres depuis la ligne de départ, un bip à chaque plot tous les 50 mètres.',
                 50, 12, '+1 km/h toutes les 2 minutes environ.')
    luc_leger()
    test_distance('cooper5', 'Test de 5 minutes', 5, 20, 3, 'Vitesse moyenne = distance × 0,012',
                  'Animation : courir 5 minutes le plus loin possible, un bip à chaque minute, puis relever la distance.')
    test_distance('cooper6', 'Demi-Cooper : 6 minutes', 6, 20, 3, 'VMA ≈ distance ÷ 100',
                  'Animation : courir 6 minutes le plus loin possible, un bip à chaque minute, puis relever la distance.')
    test_distance('cooper12', 'Cooper : 12 minutes', 12, 30, 5, 'VMA estimée = (distance − 504,9) ÷ 44,73 ÷ 3,5',
                  'Animation : courir 12 minutes le plus loin possible, un bip à chaque minute, puis relever la distance.')
    test_3624()
    gacon()


if __name__ == '__main__':
    main()
