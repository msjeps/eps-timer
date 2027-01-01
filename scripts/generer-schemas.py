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


def trace_400():
    r = nb(P_RAYON)
    return (f'M{nb(P_X2)} {nb(P_BAS)} A{r} {r} 0 0 0 {nb(P_X2)} {P_HAUT} L{nb(P_X1)} {P_HAUT} '
            f'A{r} {r} 0 0 0 {nb(P_X1)} {nb(P_BAS)} L{nb(P_X2)} {nb(P_BAS)}')


def piste_400():
    """La piste, la ligne de départ et les repères de distance à l'extérieur."""
    corps = [f'<path d="{trace_400()}" fill="none" stroke="{SOL}" stroke-width="28"/>',
             f'<line x1="{nb(P_X2)}" y1="{nb(P_BAS - 14)}" x2="{nb(P_X2)}" y2="{nb(P_BAS + 14)}" stroke="{BLANC}" stroke-width="4"/>',
             texte(P_X2, P_BAS - 24, 'Départ', 16, BLANC, True)]
    for m, dx, dy, ancre in ((100, 22, 0, 'start'), (200, 0, -20, 'middle'), (300, -22, 0, 'end')):
        x, y = point_400(m)
        corps.append(texte(x + dx, y + dy + 5, f'{m} m', 14, GRIS, ancre=ancre))
    return corps


def test_a_plots(nom, titre, aria, plot_m, accel, bas):
    """VAMEVAL et Léger-Boucher : piste de 400 m, un bip à chaque plot, départ à 8 km/h."""
    nb_plots = 400 // plot_m
    entre = plot_m / (8 / 3.6) / accel
    dur = entre * nb_plots
    trace = trace_400()
    corps = piste_400()
    corps += [plot(*point_400(plot_m * i), r=6) for i in range(nb_plots)]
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
    """Deux courses sur une piste de 400 m : 126 m en 36 s, puis marche jusqu'au plot le plus proche."""
    accel = 6
    run, walk = 36 / accel, 24 / accel
    dur = 2 * (run + walk)
    couru, replace = 126, 130  # mètres par course ; plot le plus proche
    debuts = [0, run + walk]
    trace = trace_400()
    corps = piste_400()
    corps += [plot(*point_400(10 * i), r=5) for i in range(40)]
    for c, t0 in enumerate(debuts):
        fin = t0 + run + walk
        instants = [t0 + run * 10 * i / couru for i in range(1, 13)]
        # Les plots comptés s'allument en blanc pendant la course et la marche.
        for i, t in enumerate(instants, start=1):
            x, y = point_400(c * replace + 10 * i)
            corps.append(f'<circle cx="{nb(x)}" cy="{nb(y)}" r="5" fill="{BLANC}" opacity="0">{visible(dur, [(t, fin)])}</circle>')
        for n in range(13):
            debut = t0 if n == 0 else instants[n - 1]
            suite = fin if n == 12 else instants[n]
            t = texte(360, 210, f'{n} plot{"s" if n > 1 else ""}', 34, JAUNE, True, dedans=visible(dur, [(debut, suite)]))
            corps.append(t.replace('<text ', '<text opacity="0" ', 1))
        corps.append(legende(dur, [(t0, fin)], f'Course {c + 1} sur 10', BLANC, y=156))
    corps.append(texte(360, 178, 'L’observateur compte les plots franchis', 14))
    corps.append(bip(360, 244, dur, sorted(debuts + [d + run for d in debuts]), r=22))
    # Positions en fraction de tour : course, marche, course, marche.
    points = [0, couru, replace, replace + couru, 2 * replace]
    temps = [0, run, run + walk, 2 * run + walk, dur]
    corps.append(f'<circle r="11" fill="{ORANGE}" stroke="{BLANC}" stroke-width="3">'
                 f'<animateMotion dur="{nb(dur)}s" repeatCount="indefinite" calcMode="linear" path="{trace}" '
                 f'keyPoints="{";".join(nb(m / 400) for m in points)}" keyTimes="{";".join(nb(t / dur) for t in temps)}"/>'
                 + paliers('fill', dur, [(0, ORANGE), (run, VERT), (run + walk, ORANGE), (2 * run + walk, VERT)]) + '</circle>')
    for d in debuts:
        corps.append(legende(dur, [(d, d + run)], 'Course : 36 s à fond', y=350))
        corps.append(legende(dur, [(d + run, d + run + walk)], 'Marche : 24 s pour rejoindre le plot le plus proche', VERT, y=350))
    corps.append(texte(360, 374, 'Plots tous les 10 m. La course suivante part de ce plot.', 15, BLANC))
    svg('36-24', 'Test 36/24 : piste de 400 m', f'Animation accélérée {accel} fois',
        'Animation des deux premières courses sur une piste de 400 mètres : 36 secondes à fond le long de plots tous les 10 mètres, puis 24 secondes de marche jusqu’au plot le plus proche, d’où part la course suivante.',
        corps, 'Exemple : 12 plots franchis = 120 m pour la course.')


def gacon():
    """Paliers 1 à 4 : aller au plot 1, marche au plot 2, retour ; aller au plot 3, marche au plot 4, retour."""
    accel = 8
    run, rest = 45 / accel, 15 / accel
    dur = 4 * (run + rest)
    depart = 70
    plots = [420, 490, 560, 630]  # schéma non à l'échelle
    metres = ['100 m', '106,25 m', '112,5 m', '118,75 m']
    departs = [i * (run + rest) for i in range(4)]
    fins = [d + run for d in departs]
    corps = [f'<rect x="{depart}" y="140" width="{660 - depart}" height="100" fill="{SOL}"/>']
    corps.append(f'<line x1="{depart}" y1="132" x2="{depart}" y2="248" stroke="{BLANC}" stroke-width="3"/>')
    corps.append(texte(depart, 122, 'Départ', 14, BLANC, True))
    for i, (x, m) in enumerate(zip(plots, metres)):
        corps.append(f'<line x1="{x}" y1="140" x2="{x}" y2="240" stroke="{JAUNE}" stroke-width="2" stroke-dasharray="6 6"/>')
        corps.append(plot(x, 240))
        corps.append(texte(x, 122, f'Plot {i + 1}', 14, BLANC, True))
        corps.append(texte(x, 266, m))
    corps.append(bip(245, 100, dur, departs, duree=0.4, r=20))
    corps.append(bip(245, 100, dur, fins, 'BIIIP', duree=0.8, r=28))
    p1, p2, p3, p4 = plots
    positions = [depart, p1, p2, depart, depart, p3, p4, depart, depart]
    temps = [0]
    for d in departs:
        temps += [d + run, d + run + rest]
    couleurs = [(0, ORANGE)]
    for i, fin in enumerate(fins):
        couleurs.append((fin, VERT))
        if i < 3:
            couleurs.append((departs[i + 1], ORANGE))
    corps.append(f'<circle cx="{depart}" cy="190" r="15" fill="{ORANGE}" stroke="{BLANC}" stroke-width="3">'
                 + deplacement('cx', dur, list(zip(temps, positions))) + paliers('fill', dur, couleurs) + '</circle>')
    textes = [('Palier 1 (8 km/h) : départ → plot 1', 'Récupération 15 s : marcher jusqu’au plot 2'),
              ('Palier 2 (8,5 km/h) : plot 2 → départ', 'Récupération 15 s au départ'),
              ('Palier 3 (9 km/h) : départ → plot 3', 'Récupération 15 s : marcher jusqu’au plot 4'),
              ('Palier 4 (9,5 km/h) : plot 4 → départ', 'Récupération 15 s au départ')]
    for d, (course, recup) in zip(departs, textes):
        corps.append(legende(dur, [(d, d + run)], course, y=320))
        corps.append(legende(dur, [(d + run, d + run + rest)], recup, VERT, y=320))
    corps.append(texte(360, 354, 'Chaque course dure 45 s : à chaque palier, il faut aller plus vite.', 16, BLANC))
    svg('gacon', 'Gacon 45-15 : paliers 1 à 4', f'Animation accélérée {accel} fois',
        'Animation des quatre premiers paliers avec quatre plots : 45 secondes du départ au plot 1, 15 secondes de marche au plot 2, retour au départ, puis départ au plot 3, marche au plot 4 et retour au départ.',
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
