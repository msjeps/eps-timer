"""Assemble les consignes parlées des tests (autres que le VAMEVAL à 8 km/h, déjà enregistré).

Fichiers lus dans ce dossier : A-C.m4a, D-F.m4a, G-H.m4a, 14.m4a, ift.m4a, ligne.m4a,
arret.m4a, observateurs.m4a,
ligne-milieu.m4a
(liste des phrases : consignes-a-enregistrer.txt).

Usage : python3 generer-consignes.py <dossier de sortie>      (macOS : utilise afconvert)
"""
import array, math, os, subprocess, sys, tempfile, wave

ICI = os.path.dirname(os.path.abspath(__file__))
_src = open(os.path.join(ICI, "VAMEVAL", "generer-bande-vameval.py"), encoding="utf-8").read()
exec(_src.split("# --- Liste des phrases")[0])
exec(_src[_src.index("# --- Lecture audio"):_src.index("# --- Programme principal")])

# Nombre de passages parlés attendus par fichier (séparés par au moins 1,2 s de silence).
ATTENDUS = {"A-C": 14, "D-F": 20, "G-H": 14, "14": 1, "ift": 1, "ligne": 1, "arret": 1, "observateurs": 1, "ligne-milieu": 1}
SILENCE = 0.55   # secondes entre deux phrases d'une consigne


def passages(a):
    n = RATE // 50
    e = [math.sqrt(sum(x * x for x in a[i:i + n]) / max(1, len(a[i:i + n]))) for i in range(0, len(a), n)]
    seuil, out = max(e) * 0.03, []
    for i, v in enumerate(e):
        if v > seuil:
            t = i / 50
            if out and t - out[-1][1] < 1.2:
                out[-1][1] = t + .02
            else:
                out.append([t, t + .02])
    return [s for s in out if s[1] - s[0] > 0.4]


def charger(tmp):
    """Passages découpés, sous la forme morceaux["D-F", 7]."""
    morceaux = {}
    for nom, attendu in ATTENDUS.items():
        a = convertir(os.path.join(ICI, nom + ".m4a"), tmp, nom)
        sg = passages(a)
        if len(sg) != attendu:
            sys.exit(f"ERREUR {nom}.m4a : {len(sg)} passages trouvés, {attendu} attendus")
        for k, (x, y) in enumerate(sg, 1):
            morceaux[nom, k] = finir(a[max(0, int((x - .15) * RATE)):int((y + .2) * RATE)])
    return morceaux


# Numéro de phrase de la liste -> passages retenus (la dernière prise quand une phrase a été refaite).
PHRASES = {n: [("A-C", n)] for n in range(1, 11)}
PHRASES.update({
    11: [("A-C", 11), ("A-C", 12)], 12: [("A-C", 13)], 13: [("A-C", 14)],
    14: [("14", 1)], 15: [("D-F", 2)], 16: [("ligne", 1)], 17: [("D-F", 4)], 18: [("arret", 1)], 19: [("D-F", 8)],
    20: [("D-F", 9)], 21: [("D-F", 10)], 22: [("D-F", 11)],
    23: [("D-F", 12)], 24: [("D-F", 13)], 25: [("D-F", 14)], 26: [("D-F", 17), ("D-F", 18)], 27: [("D-F", 19)], 28: [("D-F", 20)],
    29: [("G-H", 1), ("G-H", 2), ("G-H", 3)], 30: [("G-H", 5)], 31: [("ift", 1)], "allure-gacon": [("G-H", 6)], 33: [("G-H", 7)],
    34: [("G-H", 8)], 35: [("G-H", 9), ("G-H", 10)], 36: [("G-H", 11)], 37: [("G-H", 12)], 38: [("G-H", 13)], 39: [("G-H", 14)], "observateurs": [("observateurs", 1)],
    "milieu": [("ligne-milieu", 1)],
})
DEPART = {8: 1, 8.5: 2, 9: 3, 9.5: 4, 10: 5}


def depart(v):
    """Vitesse de départ, avec le rappel d'échauffement à partir de 9 km/h."""
    return [DEPART[v]] + ([6] if v >= 9 else [])


def consignes():
    res = {}
    for v in (8.5, 9, 9.5, 10):
        res[f"VAMEVAL_{v:g}"] = [10, 7, *depart(v), 8, 11, 12, 9, "observateurs", 13]
    for v in (8, 8.5, 9, 9.5, 10):
        res[f"LUCLEGER_{v:g}"] = [14, 15, 16, 17, *depart(v), 8, 18, 9, 19]
    for v in (8, 9, 10):
        res[f"LEGERBOUCHER_{v:g}"] = [20, 7, *depart(v), 22, 21, 12, 9, 13]
    for minutes, titre in ((12, 23), (6, 24), (5, 25)):
        res[f"COOPER_{minutes}"] = [titre, 26, 27, 28, 19, 39]
    res["GACON"] = [29, 1, "allure-gacon", 30, 33, 19]
    for v in (8, 8.5, 9, 9.5, 10):
        nom = "IFT3015" if v == 8 else f"IFT3015_{v:g}"
        res[nom] = [34, *depart(v), 31, 35, "milieu", 36, 37, 38, 19]
    return res


def main(sortie):
    os.makedirs(sortie, exist_ok=True)
    blanc = array.array("h", bytes(2 * int(RATE * SILENCE)))
    with tempfile.TemporaryDirectory() as tmp:
        m = charger(tmp)
        for nom, phrases in consignes().items():
            son = array.array("h")
            for n in phrases:
                for cle in PHRASES[n]:
                    son += m[cle] + blanc
            wav_ = os.path.join(tmp, nom + ".wav")
            with wave.open(wav_, "wb") as wf:
                wf.setnchannels(1)
                wf.setsampwidth(2)
                wf.setframerate(RATE)
                wf.writeframes(son.tobytes())
            out = os.path.join(sortie, nom + "_consigne.m4a")
            subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "64000", wav_, out], check=True)
            print(f"{os.path.basename(out):32s} {len(son) / RATE:5.1f} s")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit(__doc__)
    main(sys.argv[1])
