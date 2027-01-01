"""Génère les bandes-son AVEC LA VOIX de Nathalie : Luc Léger, Léger-Boucher, Cooper et demi-Cooper (M4A).

Mêmes sons, même découpage et même logique de bips que la bande VAMEVAL (generer-bande-vameval.py, dont on
réutilise les fonctions sans la modifier). Fichiers lus, dans ce dossier :
  VAMEVAL/PALIERS.m4a                         25 annonces « Palier N validé » + « à X km/h » (8 à 20 km/h) + « Fin de la bande »
  LISTE B COMPLEMENTS.m4a                     « Palier 26 validé », « à 20,5 », « à 21 », « à 22 », « à 23 », « à 24 km/h »
  MINUTES COOPER.m4a                          « Une minute » ... « Onze minutes » (+ « Dernière minute », non utilisée)
  VAMEVAL/ancienne version/Decompte 54321.m4a décompte 5-4-3-2-1
  VAMEVAL/départ après signal long.m4a        « Départ au signal long »

Usage : python3 generer-bandes-voix.py <dossier de sortie>      (macOS : utilise afconvert)
"""
import array, glob, math, os, subprocess, sys, tempfile

ICI = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(ICI, "VAMEVAL", "generer-bande-vameval.py"), encoding="utf-8").read()
exec(_src.split("# --- Liste des phrases")[0])                                   # constantes (RATE, sons, TETE...)
exec(_src[_src.index("# --- Lecture audio"):_src.index("# --- Programme principal")])   # lire_wav, finir, segmenter...

PAD = int(0.1 * RATE)
TETE_S = int(TETE * RATE)

# nom du fichier : (vitesse du palier 1, pas km/h, nombre de paliers, durée d'un palier s, distance entre bips m, fin sur un plot)
# « fin sur un plot » (Léger-Boucher) : le palier dure au moins la durée indiquée et finit au plot suivant.
PALIERS_TESTS = {
    "LUCLEGER_test": (8.0, 0.5, 26, 60, 20.0, False),
    "LEGERBOUCHER_test": (8.0, 1.0, 17, 120, 50.0, True),
}
COOPERS = {"COOPER_12_test": 12, "COOPER_6_test": 6, "COOPER_5_test": 5}
VMAX_INTERMITTENT = 22.0   # Gacon 45-15 et 30-15 IFT : de 8 à 22 km/h, +0,5 km/h par palier (29 paliers)
NB_INTERMITTENT = 29
DEPART_COOPER = 10.0     # = durée de la phase « Préparation » dans l'appli


def tone(freq, dur, amp=31000):
    n = int(RATE * dur)
    fade = int(RATE * 0.006)
    res = array.array("h")
    for i in range(n):
        sq = 1 if math.sin(2 * math.pi * freq * i / RATE) >= 0 else -1
        res.append(int(amp * min(1, i / fade, (n - i) / fade) * sq))
    return res


def duree(c):
    return len(c) / RATE


def tranche(a, s, e, w):
    return finir(a[max(0, s * w - TETE_S):e * w + PAD])


def charger(tmp):
    """Retourne le dictionnaire de tous les enregistrements découpés."""
    c = {}
    # --- Paliers : plan B de generer-bande-vameval.py (une paire lue d'un trait est coupée à son creux le plus net)
    a = convertir(os.path.join(ICI, "VAMEVAL", "PALIERS.m4a"), tmp, "paliers")
    segs, niv, w = segmenter(a)
    paires, j, isole = [], 0, None
    while j < len(segs):
        s, e = segs[j]
        if (e - s) >= 330:
            lo, hi = s + (e - s) // 4, s + 3 * (e - s) // 4
            cut = min(range(lo, hi), key=lambda k: sum(niv[k - 5:k + 6]) / 11)
            paires.append(((s, cut), (cut, e)))
            j += 1
        elif j + 1 < len(segs):
            paires.append((segs[j], segs[j + 1]))
            j += 2
        else:
            isole = segs[j]
            j += 1
    if len(paires) != 25 or isole is None:
        sys.exit(f"ERREUR PALIERS.m4a : {len(paires)} annonces trouvées (25 attendues), fin de bande : {isole}")
    for p, (p0, p1) in enumerate(paires, 1):
        c[f"p{p}_0"], c[f"v{8 + 0.5 * (p - 1):g}"] = tranche(a, *p0, w), tranche(a, *p1, w)
    c["fin"] = tranche(a, *isole, w)
    # --- Compléments
    a = convertir(os.path.join(ICI, "LISTE B COMPLEMENTS.m4a"), tmp, "compl")
    segs, _, w = segmenter(a)
    if len(segs) != 6:
        sys.exit(f"ERREUR LISTE B COMPLEMENTS.m4a : {len(segs)} phrases détectées, 6 attendues")
    for cle, (s, e) in zip(["p26_0", "v20.5", "v21", "v22", "v23", "v24"], segs):
        c[cle] = tranche(a, s, e, w)
    # --- Compléments C (facultatif) : paliers 27 à 29 et « à 21,5 km/h », pour Gacon et 30-15 IFT jusqu'à 22 km/h
    fc = os.path.join(ICI, "LISTE C COMPLEMENTS.m4a")
    if os.path.exists(fc):
        a = convertir(fc, tmp, "complC")
        segs, _, w = segmenter(a)
        if len(segs) != 4:
            sys.exit(f"ERREUR LISTE C COMPLEMENTS.m4a : {len(segs)} phrases détectées, 4 attendues")
        for cle, (s, e) in zip(["p27_0", "p28_0", "p29_0", "v21.5"], segs):
            c[cle] = tranche(a, s, e, w)
    else:
        print("ATTENTION : LISTE C COMPLEMENTS.m4a absent : pas de voix pour les paliers 27 à 29 ni pour « à 21,5 km/h »")
    # --- Minutes du Cooper
    a = convertir(os.path.join(ICI, "MINUTES COOPER.m4a"), tmp, "min")
    segs, _, w = segmenter(a)
    if len(segs) not in (11, 12):
        sys.exit(f"ERREUR MINUTES COOPER.m4a : {len(segs)} phrases détectées (11 ou 12 attendues)")
    for k, (s, e) in enumerate(segs[:11], 1):
        c[f"min{k}"] = tranche(a, s, e, w)
    # --- Décompte (5 mots courts consécutifs, comme dans generer-bande-vameval.py)
    dec = convertir(os.path.join(ICI, "VAMEVAL", "ancienne version", "Decompte 54321.m4a"), tmp, "decompte")
    sg, _, w = segmenter(dec, 30)
    i0 = min(range(len(sg) - 4), key=lambda i: sum(abs((sg[i + k + 1][0] - sg[i + k][0]) / 100 - 1) for k in range(4)))
    for n, (s, e) in zip(range(5, 0, -1), sg[i0:i0 + 5]):
        c[f"d{n}"] = finir(dec[max(0, s * w - TETE_S):e * w + PAD])
    # --- « Départ au signal long »
    f = glob.glob(os.path.join(ICI, "VAMEVAL", FICHIER_DEPART))[0]
    c["depart_sl"] = egaliser(convertir(f, tmp, "depart_sl"))
    return c


class Piste:
    def __init__(self, secondes):
        self.a = array.array("h", bytes(2 * int(RATE * secondes)))

    def put(self, son, t):
        i = int(round(t * RATE))
        self.a[i:i + len(son)] = son

    def exporter(self, nom, tmp, sortie):
        import wave
        wav_ = os.path.join(tmp, nom + ".wav")
        with wave.open(wav_, "wb") as wf:
            wf.setnchannels(1)
            wf.setsampwidth(2)
            wf.setframerate(RATE)
            wf.writeframes(self.a.tobytes())
        out = os.path.join(sortie, nom + ".m4a")
        subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "128000", wav_, out], check=True)
        return out


def en_tete(piste, c, depart):
    """« Départ au signal long », décompte oral 5-4-3-2-1, bip long de départ à l'instant `depart`."""
    piste.put(c["depart_sl"], depart - (0.8 + 5 + TETE) - duree(c["depart_sl"]))
    for n in range(5, 0, -1):
        piste.put(c[f"d{n}"], depart - n - TETE)
    piste.put(tone(DEPART_HZ, DEPART_DUREE), depart)


def bande_paliers(nom, v0, pas, paliers, dur_p, plot, sur_plot, c, tmp, sortie):
    # Départ : entier, pour que la bande tombe pile avec la phase « Décompte » de l'appli.
    brut = 0.3 + duree(c["depart_sl"]) + 0.8 + 5 + TETE
    depart = float(math.ceil(brut))
    vit = lambda p: v0 + pas * (p - 1)
    beeps, fait, cible = [], 0.0, plot
    durees = [math.ceil(dur_p * vit(p) / 3.6 / plot - 1e-9) * plot * 3.6 / vit(p) if sur_plot else dur_p for p in range(1, paliers + 1)]
    fins = [sum(durees[:p]) for p in range(paliers + 1)]   # fins[p] : instant où le palier p se termine
    for p in range(1, paliers + 1):
        v = vit(p) / 3.6
        fin_ = fait + v * durees[p - 1]
        while cible <= fin_ + 1e-6:
            beeps.append(fins[p - 1] + (cible - fait) / v)
            cible += plot
        fait = fin_
    # Fin de palier : un bip aigu et long si la fin tombe sur un bip de plot, sinon la voix seule à la minute exacte.
    marques = {}
    for p in range(1, paliers + 1):
        f = fins[p]
        colle = next((b for b in beeps if f - 0.45 <= b < f + 0.9), None)
        marques[p] = colle if colle is not None else float(f)
    aigus = {b for b in marques.values() if b in beeps}
    d_bip = lambda b: PALIER_DUREE if b in aigus else PLOT_DUREE
    piste = Piste(depart + fins[paliers] + 60)
    en_tete(piste, c, depart)
    for b in beeps:
        piste.put(tone(PALIER_HZ if b in aigus else PLOT_HZ, d_bip(b)), depart + b)
    t_fin = 0
    for p in range(1, paliers + 1):
        t = marques[p] + (PALIER_DUREE if marques[p] in aigus else 0) + 0.15
        pieces = [c[f"p{p}_0"], c[f"v{vit(p):g}"]]
        for s in pieces:
            d = duree(s)
            while True:
                choc = [b for b in beeps if b - 0.1 < t + d and t < b + d_bip(b) + 0.1]
                if not choc:
                    break
                t = choc[-1] + d_bip(choc[-1]) + 0.12
            assert t + d < fins[p] + 30, (p, d)
            piste.put(s, depart + t)
            t += d + 0.1
        t_fin = t
    fin_voix = max(fins[paliers] + 6, t_fin + 1.5)
    piste.put(c["fin"], depart + fin_voix)
    total = depart + fin_voix + duree(c["fin"]) + 1.0
    piste.a = piste.a[:int(total * RATE)]
    out = piste.exporter(nom, tmp, sortie)
    if sur_plot:
        print("  fins de palier :", ", ".join(f"{int(f) // 60}:{f % 60:04.1f}" for f in fins[1:]))
    print(f"{nom} : départ à {depart:g} s, durée {total:.1f} s, fin des paliers à {depart + fins[paliers]:g} s ; "
          f"{len(beeps)} bips dont {len(aigus)} aigus ; la voix « fin » se termine {fin_voix + duree(c['fin']) - fins[paliers]:.1f} s "
          f"après le dernier palier ; {os.path.getsize(out) // 1024} Ko")
    for p in (1, 2, paliers):
        b = [t for t in beeps if fins[p - 1] + 3 < t <= fins[p] + 1e-6 and t not in aigus]
        if len(b) > 1:
            print(f"  palier {p} ({vit(p):g} km/h) : intervalle {b[-1] - b[-2]:.3f} s, attendu {plot / (vit(p) / 3.6):.3f} s")


def bande_cooper(nom, minutes, c, tmp, sortie):
    depart = DEPART_COOPER
    fin_ = depart + minutes * 60
    piste = Piste(fin_ + 3)
    en_tete(piste, c, depart)
    for k in range(1, minutes):               # un bip aigu bien audible (piste de 400 m), puis le temps écoulé
        piste.put(tone(PALIER_HZ, PALIER_DUREE), depart + 60 * k)
        piste.put(c[f"min{k}"], depart + 60 * k + PALIER_DUREE + 0.2)
    for n in range(5, 0, -1):                 # 5 petits bips avant la fin, puis un long bip aigu
        piste.put(tone(PLOT_HZ, 0.12), fin_ - n)
    piste.put(tone(PALIER_HZ, PALIER_DUREE), fin_)
    out = piste.exporter(nom, tmp, sortie)
    print(f"{nom} : {fin_ + 3:g} s, bip + annonce de 1 à {minutes - 1} min, {os.path.getsize(out) // 1024} Ko")


def voix_palier(piste, c, p, t):
    """Pose « Palier p validé » puis « à X km/h » à partir de t ; les morceaux absents sont ignorés."""
    for cle in (f"p{p}_0", f"v{8 + 0.5 * (p - 1):g}"):
        if cle in c:
            piste.put(c[cle], t)
            t += duree(c[cle]) + 0.1
    return t


BIP_DEPART_PALIER = lambda: tone(PALIER_HZ, 0.15)      # bip court : départ de la course
BIP_FIN_COURSE = lambda: tone(PALIER_HZ, PALIER_DUREE)  # bip long : fin de la course


def bande_gacon(nom, c, tmp, sortie):
    """Gacon 45-15 : course 45 s (bip court au départ, bip long à 45 s), voix pendant les 15 s de récupération."""
    depart = DEPART_COOPER
    piste = Piste(depart + NB_INTERMITTENT * 60 + 3)
    en_tete(piste, c, depart)
    for p in range(1, NB_INTERMITTENT + 1):
        t0 = depart + 60 * (p - 1)
        if p > 1:
            piste.put(BIP_DEPART_PALIER(), t0)
        piste.put(BIP_FIN_COURSE(), t0 + 45)
        t = voix_palier(piste, c, p, t0 + 45 + PALIER_DUREE + 0.3)
        assert t < t0 + 59, (p, t - t0)
    out = piste.exporter(nom, tmp, sortie)
    print(f"{nom} : {depart + NB_INTERMITTENT * 60 + 3:g} s, {NB_INTERMITTENT} paliers de 60 s, {os.path.getsize(out) // 1024} Ko")


def deroulement_ift():
    """Bips de chaque palier (s depuis son départ). Même calcul que `deroulementIft` (src/programs/tests.ts).

    Lignes A (0 m), B (20 m), C (40 m) ; un bip à chaque ligne ; 0,7 s par demi-tour (Buchheit, 2008) ;
    pendant la récupération on marche vers l'avant jusqu'à la ligne suivante, d'où part le palier suivant.
    """
    paliers, x, sens = [], 0, 1
    for p in range(1, NB_INTERMITTENT + 1):
        v, t, bips = (8 + 0.5 * (p - 1)) / 3.6, 0.0, []
        while t + 20 / v <= 30:
            t += 20 / v
            x += 20 * sens
            if t < 30 - 0.6:
                bips.append(t)
            if x in (0, 40):
                sens = -sens
                t += 0.7
        if 30 - t > 0:                      # arrêt entre deux lignes : marche jusqu'à la suivante
            x += 20 * sens
            if x in (0, 40):
                sens = -sens
        paliers.append(bips)
    return paliers


def bande_ift(nom, c, tmp, sortie):
    """30-15 IFT : navette de 40 m ; un bip à chaque ligne (tous les 20 m), bip long à 30 s, voix pendant la marche."""
    depart = DEPART_COOPER
    piste = Piste(depart + NB_INTERMITTENT * 45 + 3)
    en_tete(piste, c, depart)
    for p, bips in enumerate(deroulement_ift(), 1):
        t0 = depart + 45 * (p - 1)
        piste.put(BIP_DEPART_PALIER(), t0) if p > 1 else None
        for b in bips:
            piste.put(tone(PLOT_HZ, PLOT_DUREE), t0 + b)
        piste.put(BIP_FIN_COURSE(), t0 + 30)
        t = voix_palier(piste, c, p, t0 + 30 + PALIER_DUREE + 0.3)
        assert t < t0 + 44, (p, t - t0)
    out = piste.exporter(nom, tmp, sortie)
    print(f"{nom} : {depart + NB_INTERMITTENT * 45 + 3:g} s, {NB_INTERMITTENT} paliers de 45 s, {os.path.getsize(out) // 1024} Ko")


if __name__ == "__main__":
    sortie = sys.argv[1] if len(sys.argv) > 1 else "."
    os.makedirs(sortie, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        c = charger(tmp)
        print("annonces « Palier N validé » :", round(min(duree(c[f'p{p}_0']) for p in range(1, 26)), 2), "à",
              round(max(duree(c[f'p{p}_0']) for p in range(1, 26)), 2), "s ; vitesses :",
              round(min(duree(v) for k, v in c.items() if k[0] == 'v'), 2), "à",
              round(max(duree(v) for k, v in c.items() if k[0] == 'v'), 2), "s")
        for nom, reglages in PALIERS_TESTS.items():
            bande_paliers(nom, *reglages, c, tmp, sortie)
        for nom, minutes in COOPERS.items():
            bande_cooper(nom, minutes, c, tmp, sortie)
        bande_gacon("GACON_test", c, tmp, sortie)
        bande_ift("IFT3015_test", c, tmp, sortie)
