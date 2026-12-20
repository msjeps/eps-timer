"""Génère les bandes-son « bips seuls » des tests à paliers (M4A) : Luc Léger et Léger-Boucher.

Même principe et mêmes sons que la bande VAMEVAL (generer-bande-vameval.py), sans voix :
- décompte : 5 petits bips à 5, 4, 3, 2, 1 s, puis un long bip = signal de départ ;
- un bip à chaque plot (ou bout de navette) selon la vitesse du palier ;
- fin de palier : le premier bip à partir de la fin du palier devient un bip aigu et long ; si aucun bip de plot
  ne tombe à ce moment, un bip aigu et long est ajouté à la fin exacte du palier (pas de voix pour l'annoncer) ;
- fin de bande : deux bips aigus.
Les paliers sont annoncés à l'écran de l'appli (pas à la voix).

Usage : python3 generer-bandes-bips.py <dossier de sortie>      (macOS : utilise afconvert)
"""
import array, math, os, subprocess, sys, tempfile, wave

RATE = 44100
PLOT_HZ, PLOT_DUREE = 1500, 0.35
PALIER_HZ, PALIER_DUREE = 2500, 0.8
DEPART_HZ, DEPART_DUREE = 1500, 1.2
DEPART = 7.0        # le signal de départ sonne à 7 s (décompte de 2 s à 6 s)
QUEUE = 10.0        # silence après la fin du dernier palier

TESTS = {
    # nom du fichier : (vitesse du palier 1, pas de vitesse km/h, nombre de paliers, durée d'un palier en s, distance entre bips en m)
    "LUCLEGER_test": (8.0, 0.5, 26, 60, 20.0),
    "LEGERBOUCHER_test": (8.0, 1.0, 17, 120, 50.0),
}


def tone(freq, dur, amp=31000):
    n = int(RATE * dur)
    fade = int(RATE * 0.006)
    res = array.array("h")
    for i in range(n):
        sq = 1 if math.sin(2 * math.pi * freq * i / RATE) >= 0 else -1
        res.append(int(amp * min(1, i / fade, (n - i) / fade) * sq))
    return res


def bips(v0, pas, paliers, duree, plot):
    """Instants des bips (s après le départ) et, par palier, l'instant du bip aigu de fin."""
    beeps, done, target = [], 0.0, plot
    for p in range(1, paliers + 1):
        v = (v0 + pas * (p - 1)) / 3.6
        debut, fin = (p - 1) * duree, p * duree
        end = done + v * duree
        while target <= end + 1e-6:
            beeps.append(debut + (target - done) / v)
            target += plot
        done = end
    longs, extras = set(), []
    for p in range(1, paliers):
        fin = p * duree
        colle = next((b for b in beeps if fin - 0.45 <= b < fin + 0.9), None)
        if colle is not None:
            longs.add(colle)      # le bip de plot de la fin du palier devient le bip aigu et long
        else:
            extras.append(float(fin))   # sans bande voix, un bip aigu et long à la minute exacte annonce le palier
    return sorted(beeps + extras), longs | set(extras)


def ecrire(nom, v0, pas, paliers, duree, plot, sortie, tmp):
    beeps, longs = bips(v0, pas, paliers, duree, plot)
    total = DEPART + paliers * duree + QUEUE
    track = array.array("h", bytes(2 * int(RATE * total)))

    def put(sound, t):
        i = int(round(t * RATE))
        track[i:i + len(sound)] = sound

    court, plot_b, long_b = tone(PLOT_HZ, 0.12), tone(PLOT_HZ, PLOT_DUREE), tone(PALIER_HZ, PALIER_DUREE)
    for n in range(5, 0, -1):
        put(court, DEPART - n)
    put(tone(DEPART_HZ, DEPART_DUREE), DEPART)
    for t in beeps:
        put(long_b if t in longs else plot_b, DEPART + t)
    fin = DEPART + paliers * duree
    put(long_b, fin + 1.0)
    put(long_b, fin + 2.2)
    wav_ = os.path.join(tmp, nom + ".wav")
    with wave.open(wav_, "wb") as wf:
        wf.setnchannels(1)
        wf.setsampwidth(2)
        wf.setframerate(RATE)
        wf.writeframes(track.tobytes())
    out = os.path.join(sortie, nom + ".m4a")
    subprocess.run(["afconvert", "-f", "m4af", "-d", "aac", "-b", "64000", wav_, out], check=True)
    print(nom, ":", round(total, 1), "s,", len(beeps), "bips dont", len(longs), "aigus (", paliers - 1, "fins de palier + 2 de fin )")
    for p in (1, 2, paliers):
        b = [t for t in beeps if (p - 1) * duree + 3 < t <= p * duree and t not in longs]
        if len(b) > 1:
            v = v0 + pas * (p - 1)
            print("  palier", p, v, "km/h : intervalle", round(b[-1] - b[-2], 3), "s, attendu", round(plot / (v / 3.6), 3))


if __name__ == "__main__":
    sortie = sys.argv[1] if len(sys.argv) > 1 else "."
    os.makedirs(sortie, exist_ok=True)
    with tempfile.TemporaryDirectory() as tmp:
        for nom, (v0, pas, paliers, duree, plot) in TESTS.items():
            ecrire(nom, v0, pas, paliers, duree, plot, sortie, tmp)
