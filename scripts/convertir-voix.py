#!/usr/bin/env python3
"""Convertit les enregistrements de Nathalie (dossier sons/, tout format lu par ffmpeg, ici .m4a)
en clips de l'appli (public/voix/<id>.mp3) : parole isolée, fondu, crête à -1 dB, mono 44,1 kHz, MP3 128 kb/s.
Usage : python3 scripts/convertir-voix.py sons public/voix /tmp/voix-travail   (ffmpeg requis)"""
import subprocess, sys, re, os, glob
src, out, tmp = sys.argv[1], sys.argv[2], sys.argv[3]
def run(*a): return subprocess.run(a, capture_output=True, text=True)
def dur(p): return float(run('ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p).stdout.strip())
def env(p):
    e = run('ffmpeg','-i',p,'-af','aresample=44100,asetnsamples=n=882,astats=metadata=1:reset=1,ametadata=print:key=lavfi.astats.Overall.RMS_level','-f','null','-').stderr
    vals = re.findall(r'RMS_level=(-?[0-9.]+|-inf)', e)
    return [(-120.0 if v == '-inf' else float(v)) for v in vals]  # une valeur par 20 ms
for f in sorted(glob.glob(os.path.join(src,'*.m4a'))):
    cid = os.path.basename(f)[:-4]
    w = os.path.join(tmp, cid+'.wav')
    run('ffmpeg','-y','-loglevel','error','-i',f,'-af','highpass=f=80','-ac','1','-ar','44100',w)
    e = env(w); top = max(e)
    # Parole = trames à moins de 24 dB du maximum : début 30 ms avant la 1re, fin 80 ms après la dernière.
    loud = [i for i, v in enumerate(e) if v > top - 24]
    # Garder le premier bloc de parole : il s'arrête à un silence de plus de 0,35 s (bruit de fin d'enregistrement ignoré).
    block = [loud[0]]
    for i in loud[1:]:
        if (i - block[-1]) * 0.02 > 0.35: break
        block.append(i)
    loud = block
    start = max(0, loud[0]*0.02 - 0.03); end = (loud[-1]+1)*0.02 + 0.08
    d = end - start
    c = os.path.join(tmp, cid+'-cut.wav')
    run('ffmpeg','-y','-loglevel','error','-i',w,'-af',f"atrim={start:.3f}:{end:.3f},asetpts=PTS-STARTPTS,afade=t=in:d=0.01,afade=t=out:st={max(0,d-0.06):.3f}:d=0.06",c)
    peak = float(re.search(r'max_volume: (-?[0-9.]+) dB', run('ffmpeg','-i',c,'-af','volumedetect','-f','null','-').stderr).group(1))
    o = os.path.join(out, cid+'.mp3')
    run('ffmpeg','-y','-loglevel','error','-i',c,'-af',f"volume={-1-peak}dB",'-b:a','128k',o)
    print(f"{cid:16s} brut {dur(f):.2f}s  parole {start:.2f}-{end:.2f}s -> {dur(o):.2f}s  gain {(-1-peak):+.1f} dB")
