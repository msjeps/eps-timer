"""Génère la bande sonore VAMEVAL (M4A) avec les outils de macOS (say, afconvert).

Protocole : 2 min à 8 km/h (échauffement), puis +0,5 km/h chaque minute,
un bip tous les 20 m. Chaque palier est annoncé à sa FIN : « Palier N validé,
à X km/h ». Décompte oral 5-4-3-2-1 puis bip de départ.

Trois usages :
  python3 generer-bande-vameval.py --liste phrases-a-enregistrer.txt
      écrit la liste numérotée des phrases à lire pour s'enregistrer ;
  python3 generer-bande-vameval.py <sortie> <temp> <enregistrement.m4a>
      assemble la bande avec VOTRE voix (un seul enregistrement qui suit la
      liste, découpé automatiquement aux silences ; les prises refaites vont
      dans un dossier « corrections » à côté, nommées 07.m4a, 12.m4a...) ;
  python3 generer-bande-vameval.py <sortie> <temp> ["Nom de voix du Mac"]
      assemble la bande avec une voix de synthèse (défaut : Thomas).
"""
import array, glob, math, os, subprocess, sys, wave

RATE = 44100
PALIERS = 25          # jusqu'à 20 km/h
PLOT = 20.0           # mètres entre deux plots
# Trois sons, tous des ondes carrées comme BEEP.mp3 (qui est un carré à 440 Hz) mais plus aiguës :
PLOT_HZ, PLOT_DUREE = 1500, 0.35        # bip de plot : un bip simple
PALIER_HZ, PALIER_DUREE = 2500, 0.8     # fin de palier : un bip aigu et long (c'est aussi un bip de plot)
DEPART_HZ, DEPART_DUREE = 1500, 1.2     # signal de départ : plus long, même hauteur que les plots
RETIRER_CONSIGNE = [(44.0, 45.0)]       # passages de la consigne à retirer (début en s dans l'enregistrement)
FICHIER_OBSERVATEURS = "[cC]onsigne [oO]bservateur*.m4a"   # phrase insérée avant « Placez-vous à un plot »
FICHIER_CONSIGNE = "CONSIGNES V2*.m4a"      # consigne complète en un seul fichier (remplace les morceaux ci-dessus)
FICHIER_DEPART = "d*signal long*.m4a"      # « Départ au signal long », dit juste avant le décompte (bande 2)
FICHIER_DECOMPTE = "Decompte 54321.m4a"  # décompte enregistré à part, à côté de l'enregistrement
TETE = 0.06           # secondes de marge avant le début d'une phrase


def speed(p):
    return 8 + 0.5 * (p - 1)


def debut(p):
    """Seconde où commence le palier : le premier (8 km/h) dure 2 minutes."""
    return 0 if p == 1 else p * 60


def fin(p):
    return (p + 1) * 60


# --- Liste des phrases : (clé, texte lu par la synthèse, texte affiché pour l'enregistrement)
# Consigne en plusieurs parties : on peut respirer entre deux parties (2 s de silence à l'enregistrement).
CONSIGNE = [
    ("Test Vameval. Votre but est de tenir le plus longtemps possible, en allant à la limite de vos "
     "possibilités physiques.",
     "Test Vameval. Votre but est de tenir le plus longtemps possible, en allant à la limite de vos "
     "possibilités physiques."),
    ("L'échauffement est de 2 minutes à 8 kilomètres heure, puis l'allure augmente de 0,5 kilomètre heure "
     "toutes les minutes.",
     "L'échauffement est de 2 minutes à 8 km/h, puis l'allure augmente de 0,5 km/h toutes les minutes."),
    ("À chaque bip, vous devez être au plot suivant. Les plots sont placés tous les 20 mètres.",
     "À chaque bip, vous devez être au plot suivant. Les plots sont placés tous les 20 m."),
    ("Le palier est validé à la fin de chaque minute. Si vous êtes en retard de plus de 3 mètres sur 2 plots "
     "d'affilée, le test se termine pour vous. Veillez à trouver le bon rythme.",
     "Le palier est validé à la fin de chaque minute. Si vous êtes en retard de plus de 3 m sur 2 plots "
     "d'affilée, le test se termine pour vous. Veillez à trouver le bon rythme."),
    ("Placez-vous à un plot. Départ au signal long.", "Placez-vous à un plot. Départ au signal long."),
]
PHRASES = [(f"intro{i}", tts, aff) for i, (tts, aff) in enumerate(CONSIGNE)]
for n, mot in ((5, "Cinq"), (4, "Quatre"), (3, "Trois"), (2, "Deux"), (1, "Un")):
    PHRASES.append((f"d{n}", mot + ".", mot + "."))
for p in range(1, PALIERS + 1):
    v = f"{speed(p):g}"
    PHRASES.append((f"p{p}_0", f"Palier {p} validé.", f"Palier {p} validé."))
    PHRASES.append((f"p{p}_1", f"à {v.replace('.', ' virgule ')} kilomètres heure.",
                    f"à {v.replace('.', ',')} km/h."))
PHRASES.append(("fin", "Fin de la bande.", "Fin de la bande."))
N_CONSIGNE = len(CONSIGNE)


def ecrire_liste(chemin):
    lignes = [
        "PHRASES À ENREGISTRER POUR LA BANDE VAMEVAL",
        "=" * 44, "",
        "Conseils :",
        "- Un seul enregistrement (Dictaphone du téléphone), dans une pièce calme, le micro à 15-20 cm.",
        "- Lisez les phrases DANS L'ORDRE, d'une voix forte, nette, un peu plus lente qu'à l'habitude.",
        "- Entre deux phrases, silence COMPLET d'au moins 2 secondes : c'est ce qui permet de découper.",
        "- Dans une phrase, pas de pause longue (virgules et points : pause courte).",
        "- Si vous ratez une phrase, continuez : on la refera à part (voir la dernière section).",
        "- Ne parlez pas pendant les silences (pas de « euh », pas de toux).",
        f"- Il y a {len(PHRASES)} phrases (environ 5 minutes).", "",
    ]
    titres = {"intro0": "-- Consigne : 5 parties, 2 s de silence entre chaque (pauses courtes à l'intérieur) --",
              "d5": "-- Décompte : un mot à la fois, chacun suivi de 2 s de silence --",
              "p1_0": "-- Annonces des paliers : deux phrases par palier --",
              "fin": "-- Fin --"}
    for i, (cle, _, texte) in enumerate(PHRASES, 1):
        if cle in titres:
            lignes += ([""] if i > 1 else []) + [titres[cle]]
        lignes.append(f"{i:2d}. {texte}")
    lignes += ["",
               "Refaire une phrase : enregistrez-la seule, mettez le fichier dans un dossier « corrections »",
               "à côté de l'enregistrement principal, et nommez-le avec son numéro (07.m4a, 12.m4a...).",
               "La prise de ce dossier remplace celle de l'enregistrement principal."]
    open(chemin, "w", encoding="utf-8").write("\n".join(lignes) + "\n")


# --- Lecture audio
def lire_wav(chemin):
    raw = open(chemin, "rb").read()
    i = 12
    while raw[i:i + 4] != b"data":
        n = int.from_bytes(raw[i + 4:i + 8], "little")
        i += 8 + n + (n & 1)
    n = int.from_bytes(raw[i + 4:i + 8], "little")
    return array.array("h", raw[i + 8:i + 8 + n])


def convertir(source, tmp, nom):
    wav = os.path.join(tmp, nom + ".wav")
    subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16@44100", "-c", "1", source, wav], check=True)
    return lire_wav(wav)


def finir(a):
    """Volume homogène entre les phrases, compression douce, fondus (pas de clic)."""
    pic = max(map(abs, a)) or 1
    nz = [i for i, x in enumerate(a) if abs(x) > 0.05 * pic]       # coupe les silences aux extrémités
    a = a[max(0, nz[0] - int(TETE * RATE)):nz[-1] + int(0.1 * RATE)]
    rms = math.sqrt(sum(x * x for x in a[::3]) / max(1, len(a[::3]))) or 1
    k = 8000 / rms
    out = array.array("h", (int(31000 * math.tanh(k * x / 16000)) for x in a))
    f = int(RATE * 0.015)
    for i in range(min(f, len(out))):
        out[i] = int(out[i] * i / f)
        out[-1 - i] = int(out[-1 - i] * i / f)
    return out


def egaliser(a):
    """Ramène chaque passage parlé au même volume (comme finir) en gardant les silences entre eux ;
    retourne la piste rognée de ses silences de début et de fin."""
    segs, _, w = segmenter(a)
    sortie = array.array("h", bytes(2 * len(a)))
    marge, fondu = int(0.05 * RATE), int(RATE * 0.015)
    for s_, e_ in segs:
        lo, hi = max(0, s_ * w - marge), min(len(a), e_ * w + int(0.1 * RATE))
        seg = a[lo:hi]
        rms = math.sqrt(sum(x * x for x in seg[::3]) / max(1, len(seg[::3]))) or 1
        k = 8000 / rms
        nouv = array.array("h", (int(31000 * math.tanh(k * x / 16000)) for x in seg))
        for i in range(min(fondu, len(nouv))):
            nouv[i] = int(nouv[i] * i / fondu)
            nouv[-1 - i] = int(nouv[-1 - i] * i / fondu)
        sortie[lo:hi] = nouv
    return sortie[max(0, segs[0][0] * w - int(TETE * RATE)):segs[-1][1] * w + int(0.1 * RATE)]


def rogner_synthese(a):
    nz = [i for i, x in enumerate(a) if abs(x) > 600]
    return a[max(0, nz[0] - int(TETE * RATE)):nz[-1] + int(0.1 * RATE)]


def decouper(a, attendu):
    """Découpe un long enregistrement en phrases, aux silences."""
    w = int(RATE * 0.01)
    niv = [max(map(abs, a[i:i + w])) for i in range(0, len(a) - w, w)]
    tri = sorted(niv)
    fort, bruit = tri[int(len(tri) * 0.98)], tri[int(len(tri) * 0.2)]
    seuil = max(fort * 0.06, bruit * 3)
    actif = [n > seuil for n in niv]
    segs, i = [], 0
    while i < len(actif):
        if actif[i]:
            j = i
            while j < len(actif) and any(actif[j:j + 70]):   # silence < 0,7 s : même phrase
                j += 1
            segs.append((i, j))
            i = j
        else:
            i += 1
    segs = [(s, e) for s, e in segs if (e - s) >= 12]        # < 0,12 s : bruit parasite
    if len(segs) != attendu:
        print(f"ERREUR : {len(segs)} phrases détectées, {attendu} attendues. Segments trouvés :")
        for k, (s, e) in enumerate(segs, 1):
            pic = max(map(abs, a[s * w:e * w]))
            print(f"  {k:2d}. à {s / 100:6.1f} s, durée {((e - s) / 100):4.1f} s, volume {pic * 100 // 32768} %")
        print("Un segment très court ou très faible est sans doute un bruit ; deux segments proches sont "
              "sans doute une phrase coupée par une pause trop longue. Refaites les phrases en cause "
              "dans le dossier « corrections ».")
        sys.exit(1)
    pad = int(0.1 * RATE)
    return [a[max(0, s * w - int(TETE * RATE)):e * w + pad] for s, e in segs]


def segmenter(a, silence=70):
    """Repère les passages parlés (fenêtres de 10 ms). Retourne (segments, niveaux, fenêtre).
    Un silence de moins de `silence` fenêtres reste dans le même passage."""
    w = int(RATE * 0.01)
    niv = [max(map(abs, a[i:i + w])) for i in range(0, len(a) - w, w)]
    tri = sorted(niv)
    fort, bruit = tri[int(len(tri) * 0.98)], tri[int(len(tri) * 0.2)]
    seuil = max(fort * 0.06, bruit * 3)
    actif = [n > seuil for n in niv]
    segs, i = [], 0
    while i < len(actif):
        if actif[i]:
            j = i
            while j < len(actif) and any(actif[j:j + silence]):   # silence court : même passage
                j += 1
            segs.append((i, j))
            i = j
        else:
            i += 1
    segs = [(s, e) for s, e in segs if (e - s) >= 12]        # < 0,12 s : bruit parasite
    pics = [max(map(abs, a[s * w:e * w])) for s, e in segs]
    med = sorted(pics)[len(pics) // 2]
    segs = [sg for sg, p in zip(segs, pics) if p >= 0.3 * med]   # écarte les bruits très faibles
    return segs, niv, w


def decouper_souple(a, cles_palier):
    """Plan B quand le découpage strict ne tombe pas juste (pauses de lecture variables) :
    - la consigne est gardée d'un bloc, avec vos pauses naturelles, jusqu'au décompte ;
    - le décompte = 5 mots courts consécutifs ;
    - ensuite 25 paires « Palier N validé » + « à X km/h », puis « Fin de la bande ».
      Une paire lue d'un trait est coupée à son creux le plus net."""
    segs, niv, w = segmenter(a)
    pad = int(0.1 * RATE)
    tete = int(TETE * RATE)
    court = [(e - s) < 100 for s, e in segs]
    i0 = next((i for i in range(1, len(segs) - 4) if all(court[i:i + 5])), None)
    if i0 is None:
        return None, "décompte introuvable (5 mots courts à la suite)"
    cles = {}
    cles["consigne"] = array.array("h")
    gardes = [k for k, sg in enumerate(segs[:i0])
              if not any(d <= sg[0] / 100 <= f for d, f in RETIRER_CONSIGNE)]
    for k in range(i0):
        if k not in gardes:
            print(f"consigne : passage de {segs[k][0] / 100:.1f} s à {segs[k][1] / 100:.1f} s retiré")
    # le dernier passage (« Placez-vous à un plot ») est mis à part : la phrase des observateurs va avant
    avant, dernier = gardes[:-1], gardes[-1]
    for n, k in enumerate(avant):
        debut_ = max(0, segs[k][0] * w - tete)
        # un passage gardé est suivi de son silence d'origine, sauf le dernier
        fin_ = (segs[k + 1][0] * w - tete) if n < len(avant) - 1 else segs[k][1] * w + pad
        cles["consigne"].extend(a[debut_:fin_])
    cles["consigne_fin"] = a[max(0, segs[dernier][0] * w - tete):segs[dernier][1] * w + pad]
    cles["mots"] = [a[max(0, s * w - tete):e * w + pad] for s, e in segs[i0:i0 + 5]]
    reste = segs[i0 + 5:]
    fin_seg, milieu = reste[-1], reste[:-1]
    cles["fin"] = a[max(0, fin_seg[0] * w - tete):fin_seg[1] * w + pad]
    paires, j, coupes = [], 0, []
    while j < len(milieu):
        s, e = milieu[j]
        if (e - s) >= 330:                                    # paire lue d'un trait (> 3,3 s)
            lo, hi = s + (e - s) // 4, s + 3 * (e - s) // 4
            lisse = lambda k: sum(niv[k - 5:k + 6]) / 11
            cut = min(range(lo, hi), key=lisse)
            paires.append(((s, cut), (cut, e)))
            coupes.append(round(cut / 100, 1))
            j += 1
        elif j + 1 < len(milieu):
            paires.append((milieu[j], milieu[j + 1]))
            j += 2
        else:
            return None, "passage isolé à la fin des annonces (à %.1f s)" % (s / 100)
    if len(paires) != len(cles_palier):
        return None, f"{len(paires)} paires d'annonces trouvées, {len(cles_palier)} attendues"
    cles["paires"] = [[a[max(0, s * w - tete):e * w + pad] for s, e in p] for p in paires]
    print("plan B : consigne gardée d'un bloc,", len(coupes), "annonces lues d'un trait coupées à", coupes, "s")
    return cles, None


# --- Programme principal
if len(sys.argv) >= 3 and sys.argv[1] == "--liste":
    ecrire_liste(sys.argv[2])
    print("liste écrite :", sys.argv[2])
    sys.exit(0)

out_dir, tmp = sys.argv[1], sys.argv[2]
arg = sys.argv[3] if len(sys.argv) > 3 else "Thomas (Français (France))"
perso = os.path.isfile(arg)
clips = {}
if perso:
    son = convertir(arg, tmp, "enreg")
    segs_, _, _ = segmenter(son)
    if len(segs_) == len(PHRASES):
        prises = decouper(son, len(PHRASES))
        for (cle, _, _), prise in zip(PHRASES, prises):
            clips[cle] = finir(prise)
    else:
        print(f"{len(segs_)} passages détectés au lieu de {len(PHRASES)} : j'essaie le plan B.")
        plan, erreur = decouper_souple(son, [k for k, _, _ in PHRASES if k.startswith("p") and k.endswith("_0")])
        if plan is None:
            print("ERREUR plan B :", erreur)
            decouper(son, len(PHRASES))          # affiche le détail et s'arrête
            sys.exit(1)
        clips["intro0"] = finir(plan["consigne"])
        for i in range(1, N_CONSIGNE):
            clips[f"intro{i}"] = array.array("h")      # consigne d'un seul bloc
        clips[f"intro{N_CONSIGNE - 1}"] = finir(plan["consigne_fin"])
        for n, mot in zip(range(5, 0, -1), plan["mots"]):
            clips[f"d{n}"] = finir(mot)
        for p, (c0, c1) in enumerate(plan["paires"], 1):
            clips[f"p{p}_0"], clips[f"p{p}_1"] = finir(c0), finir(c1)
        clips["fin"] = finir(plan["fin"])
    for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(arg)), FICHIER_OBSERVATEURS)):
        clips["obs"] = finir(convertir(f, tmp, "obs"))
        print("phrase des observateurs insérée :", os.path.basename(f), round(len(clips["obs"]) / RATE, 1), "s")
    dossier = os.path.dirname(os.path.abspath(arg))
    for f in glob.glob(os.path.join(dossier, FICHIER_CONSIGNE)):
        clips["consigne_v2"] = egaliser(convertir(f, tmp, "consigne_v2"))
        print("consigne complète :", os.path.basename(f), round(len(clips["consigne_v2"]) / RATE, 1), "s")
    for f in glob.glob(os.path.join(dossier, FICHIER_DEPART)):
        segs_dep, _, wd = segmenter(convertir(f, tmp, "depart_sl"))
        print("« départ au signal long » :", os.path.basename(f), "passages :", len(segs_dep))
        clips["depart_sl"] = egaliser(convertir(f, tmp, "depart_sl"))
    fichier_decompte = os.path.join(os.path.dirname(os.path.abspath(arg)), FICHIER_DECOMPTE)
    if os.path.isfile(fichier_decompte):
        # Décompte refait à part : mots séparés par des silences d'au moins 0,3 s. On garde les 5 passages
        # consécutifs dont l'écart entre débuts est le plus proche d'une seconde (le reste = bruit).
        dec = convertir(fichier_decompte, tmp, "decompte")
        sg, _, w = segmenter(dec, 30)
        if len(sg) < 5:
            print("ERREUR : décompte :", len(sg), "mots détectés au lieu de 5")
            sys.exit(1)
        i0 = min(range(len(sg) - 4), key=lambda i: sum(abs((sg[i + k + 1][0] - sg[i + k][0]) / 100 - 1) for k in range(4)))
        print("décompte refait : mots détectés à", [round(s / 100, 2) for s, _ in sg], "s ; retenus :",
              [round(sg[i0 + k][0] / 100, 2) for k in range(5)])
        for n, (s, e) in zip(range(5, 0, -1), sg[i0:i0 + 5]):
            clips[f"d{n}"] = finir(dec[max(0, s * w - int(TETE * RATE)):e * w + int(0.1 * RATE)])
    for f in glob.glob(os.path.join(os.path.dirname(os.path.abspath(arg)), "corrections", "*")):
        num = os.path.splitext(os.path.basename(f))[0]
        if num.isdigit() and 1 <= int(num) <= len(PHRASES):
            clips[PHRASES[int(num) - 1][0]] = finir(rogner_synthese(convertir(f, tmp, "corr" + num)))
            print("prise de remplacement utilisée pour la phrase", int(num))
else:
    for cle, texte, _ in PHRASES:
        chemin = os.path.join(tmp, cle + ".wav")
        subprocess.run(["say", "-v", arg, "-o", chemin, "--data-format=LEI16@44100", texte], check=True)
        a = rogner_synthese(lire_wav(chemin))
        peak = max(map(abs, a)) or 1
        g = 2.5 * 0.9 / peak
        clips[cle] = array.array("h", (int(31000 * math.tanh(g * x) / math.tanh(2.25)) for x in a))


def duree(c):
    return len(c) / RATE


for n in range(1, 6):
    if duree(clips[f"d{n}"]) > 0.95:
        print(f"ATTENTION : le mot du décompte « {n} » dure {duree(clips[f'd{n}']):.2f} s (> 0,95 s) : "
              "il chevauchera le suivant. Dites-le plus court.")

GAP = 0.7   # secondes entre deux parties de la consigne
PARTIES = [f"intro{i}" for i in range(N_CONSIGNE - 1) if len(clips[f"intro{i}"])]
PARTIES += (["obs"] if "obs" in clips else []) + [f"intro{N_CONSIGNE - 1}"]
if "consigne_v2" in clips:
    PARTIES = ["consigne_v2"]
DUREE_CONSIGNE = sum(duree(clips[k]) for k in PARTIES) + GAP * (len(PARTIES) - 1)
DEPART = 7.0   # le décompte commence à 2 s, le signal de départ sonne à 7 s
if "depart_sl" in clips:   # « Départ au signal long » au début de la bande 2, puis 0,8 s de silence et le décompte
    DEPART = 0.3 + duree(clips["depart_sl"]) + 0.8 + 5 + TETE


def tone(freqs, dur, amp=31000):
    """Onde carrée (plus d'énergie qu'une sinusoïde, donc plus audible dehors)."""
    freqs = (freqs,) if isinstance(freqs, (int, float)) else freqs
    n = int(RATE * dur)
    fade = int(RATE * 0.006)
    part = n // len(freqs)
    res = array.array("h")
    for i in range(n):
        f = freqs[min(i // part, len(freqs) - 1)]
        sq = 1 if math.sin(2 * math.pi * f * i / RATE) >= 0 else -1
        res.append(int(amp * min(1, i / fade, (n - i) / fade) * sq))
    return res


# Instants des bips : on cumule la distance, 2 min au palier 1 puis 60 s par palier.
beeps, done, target = [], 0.0, PLOT
for p in range(1, PALIERS + 1):
    v = speed(p) / 3.6
    end = done + v * (fin(p) - debut(p))
    while target <= end + 1e-6:
        beeps.append(debut(p) + (target - done) / v)
        target += PLOT
    done = end

# Fin de palier : le premier bip de plot À PARTIR de la fin de la minute devient le bip aigu et long
# (on ne valide donc jamais un palier avant que la minute soit finie). L'annonce vient APRÈS ce bip.
marques, extras = {}, []
for p in range(1, PALIERS + 1):
    # Un bip aigu n'existe que si la fin du minute tombe sur un plot (de 0,45 s avant à 0,9 s après) :
    # il prend alors la place de ce plot. Sinon, pas de bip : seule la voix annonce la fin du palier,
    # à la minute exacte, pour que les élèves ne prennent pas ce signal pour un plot.
    colle = next((b for b in beeps if fin(p) - 0.45 <= b < fin(p) + 0.9), None)
    marques[p] = colle if colle is not None else float(fin(p))
bip_palier = {b for b in marques.values() if b in beeps}
tous = sorted(beeps + extras)


def duree_bip(b):
    return PALIER_DUREE if b in bip_palier else PLOT_DUREE


track = array.array("h", bytes(2 * int(RATE * (DEPART + fin(PALIERS) + 40))))


def put(sound, t):
    i = int(round(t * RATE))
    track[i:i + len(sound)] = sound


def exporter(piste, nom):
    """Écrit la piste en M4A dans le dossier de sortie ; retourne le chemin."""
    wav_ = os.path.join(tmp, nom + ".wav")
    with wave.open(wav_, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(piste.tobytes())
    sortie = os.path.join(out_dir, nom + ".m4a")
    subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "128000", wav_, sortie], check=True)
    return sortie


# Bande 1 : la consigne seule (à passer une fois, ou pas du tout au 2e passage).
piste_test, track = track, array.array("h", bytes(2 * int(RATE * (DUREE_CONSIGNE + 1.0))))
t0 = 0.3
for k in PARTIES:
    put(clips[k], t0)
    t0 += duree(clips[k]) + GAP
exporter(track, "VAMEVAL_1_consigne")
print("bande 1 (consigne) :", round(DUREE_CONSIGNE + 1.0, 1), "s,", len(PARTIES), "parties :", PARTIES)
track = piste_test   # Bande 2 : le test, qui commence au décompte
if "depart_sl" in clips:
    put(clips["depart_sl"], 0.3)
# Décompte oral « 5, 4, 3, 2, 1 » puis un bip long : le bip est le signal de départ.
for n in range(5, 0, -1):
    put(clips[f"d{n}"], DEPART - n - TETE)
put(tone(DEPART_HZ, DEPART_DUREE), DEPART)

bip_plot, bip_long = tone(PLOT_HZ, PLOT_DUREE), tone(PALIER_HZ, PALIER_DUREE)
for t in tous:
    put(bip_long if t in bip_palier else bip_plot, DEPART + t)

fin_annonces = 0
for p in range(1, PALIERS + 1):
    # annonce après le bip aigu s'il y en a un, sinon juste à la minute ; en deux morceaux
    t = marques[p] + (PALIER_DUREE if marques[p] in bip_palier else 0) + 0.15
    for k in (0, 1):
        s = clips[f"p{p}_{k}"]
        dur = duree(s)
        while True:
            clash = [b for b in tous if b - 0.1 < t + dur and t < b + duree_bip(b) + 0.1]
            if not clash:
                break
            t = clash[-1] + duree_bip(clash[-1]) + 0.12
        assert t + dur < fin(p) + 30, (p, dur)
        put(s, DEPART + t)
        if p in (1, 2, 24, 25):
            print("  palier", p, "bip aigu à", round(marques[p], 1), "s, morceau", k, "de", round(t, 1), "à",
                  round(t + dur, 1), "s après le départ")
        t += dur + 0.1
    fin_annonces = t
put(clips["fin"], DEPART + max(fin(PALIERS) + 6, fin_annonces + 1.5))

m4a = exporter(track, "VAMEVAL_2_test")

# Contrôle : on relit le fichier final et on retrouve chaque bip.
back = os.path.join(tmp, "relu.wav")
subprocess.run(["afconvert", "-f", "WAVE", "-d", "LEI16@44100", m4a, back], check=True)
a = lire_wav(back)


def power(t, f):
    n = int(RATE * 0.1)
    j = int(RATE * t)
    seg = a[j:j + n]
    re = sum(x * math.cos(2 * math.pi * f * k / RATE) for k, x in enumerate(seg))
    im = sum(x * math.sin(2 * math.pi * f * k / RATE) for k, x in enumerate(seg))
    return 2 * math.hypot(re, im) / n


missing = []
for t in tous:
    if t in bip_palier:
        ok = power(DEPART + t + 0.1, PALIER_HZ) >= 14000 and power(DEPART + t + 0.65, PALIER_HZ) >= 14000
    else:
        ok = power(DEPART + t + 0.12, PLOT_HZ) >= 14000
    if not ok:
        missing.append(t)
print("voix:", "enregistrement perso" if perso else arg, "| bips:", len(tous), "dont", len(bip_palier),
      "aigus de fin de palier | bips non retrouvés:", len(missing), "| départ à", round(DEPART, 1), "s")
print("durée:", round(len(a) / RATE, 1), "s | taille:", os.path.getsize(m4a) // 1024, "Ko")
retards = [marques[p] - fin(p) for p in marques]
print("bip de fin de palier : écart avec la minute exacte de", round(min(retards), 1), "à", round(max(retards), 1), "s")
for p in (1, 2, 5, 25):
    b = [t for t in beeps if debut(p) + 10 < t <= fin(p)]
    print("palier", p, speed(p), "km/h : intervalle", round(b[-1] - b[-2], 3), "attendu", round(72 / speed(p), 3))
print("distance totale:", len(beeps) * 20, "m")
