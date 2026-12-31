"""Enregistre le conteur de Midnight, sans service payant ni réseau.

  python3 -m venv v && v/bin/pip install sherpa-onnx numpy soundfile scipy
  node outils/voix/phrases.mjs > phrases.json
  v/bin/python outils/voix/conteur.py phrases.json DOSSIER_DES_MODELES

Modèles, à prendre sur github.com/k2-fsa/sherpa-onnx/releases :
  tts-models/sherpa-onnx-supertonic-tts-int8-2026-03-06 (la voix) et asr-models/sherpa-onnx-whisper-small (la relecture).
Chaque prise est réécoutée par Whisper : si les mots ne sont pas les bons, on la refait. Le meilleur essai est gardé.
Une phrase déjà enregistrée dans DOSSIER/prises n'est pas refaite. Il faut ffmpeg."""
import sys, os, json, re, subprocess, unicodedata, difflib, hashlib
import numpy as np, soundfile as sf, sherpa_onnx as s
from scipy.signal import resample_poly
PH, M = json.load(open(sys.argv[1])), sys.argv[2]; T = M + '/sherpa-onnx-supertonic-tts-int8-2026-03-06/'; W = M + '/sherpa-onnx-whisper-small/small-'
VOIX, VITESSE, PAS = 9, .9, 24
os.makedirs(M + '/prises', exist_ok=True); OUT = 'public/voix'; os.makedirs(OUT, exist_ok=True)
c = s.OfflineTtsSupertonicModelConfig()
for k, v in dict(duration_predictor='duration_predictor.int8.onnx', text_encoder='text_encoder.int8.onnx', tts_json='tts.json', unicode_indexer='unicode_indexer.bin', vector_estimator='vector_estimator.int8.onnx', vocoder='vocoder.int8.onnx', voice_style='voice.bin').items(): setattr(c, k, T + v)
tts = s.OfflineTts(s.OfflineTtsConfig(model=s.OfflineTtsModelConfig(supertonic=c, num_threads=4)))
asr = s.OfflineRecognizer.from_whisper(encoder=W + 'encoder.int8.onnx', decoder=W + 'decoder.int8.onnx', tokens=W + 'tokens.txt', language='fr', task='transcribe', num_threads=4)
def dis(t):
    t = t.replace('’', "'").replace('«', '').replace('»', '').replace('…', '... ').replace('Loups-garous', 'Loups garous').replace('Loup-garou', 'Loup garou').replace('Lune-Basse', 'Lune Basse')
    g = s.GenerationConfig(); g.sid = VOIX; g.speed = VITESSE; g.num_steps = PAS; g.silence_scale = .6; g.extra = {'lang': 'fr'}
    a = tts.generate(re.sub(r'\s+', ' ', t).strip(), g); return np.array(a.samples, dtype=np.float32), a.sample_rate
def ecoute(x, sr):
    y = resample_poly(x, 16000, sr).astype(np.float32); y = np.concatenate([np.zeros(4800, np.float32), y, np.zeros(8000, np.float32)]); st = asr.create_stream(); st.accept_waveform(16000, y); asr.decode_stream(st); return st.result.text
def mots(t): return re.sub(r'[^a-z0-9]+', '', unicodedata.normalize('NFD', t.lower().replace('œ', 'oe')).encode('ascii', 'ignore').decode())
def rogne(x, sr):
    e = np.abs(x) > .012; i = np.flatnonzero(e); return x[max(0, i[0] - int(.04 * sr)):i[-1] + int(.12 * sr)] if len(i) else x
idx, bas = {}, []
for p, L in PH.items():
    pos, tout, I = 0, b'', {}
    for k, t in L:
        f = f"{M}/prises/{hashlib.md5(f'{t}{VOIX}{VITESSE}{PAS}'.encode()).hexdigest()[:12]}"
        if not os.path.exists(f + '.wav'):
            best = (-1, None, '', 0)
            for _ in range(5):
                x, sr = dis(t); x = rogne(x, sr); e = ecoute(x, sr); q = difflib.SequenceMatcher(None, mots(t), mots(e)).ratio()
                if q > best[0]: best = (q, x, e, sr)
                if q > .97: break
            sf.write(f + '.wav', best[1], best[3]); json.dump([best[0], t, best[2]], open(f + '.json', 'w'))
        q, _, e = json.load(open(f + '.json'));
        if q < .9: bas.append((round(q, 2), t, e))
        # un peu de chaleur, un volume égal, et la pièce autour : une grange, pas un micro
        F = "highpass=f=60,equalizer=f=160:t=q:w=1:g=2.5,equalizer=f=3200:t=q:w=1.2:g=-1.5,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160,apad=pad_dur=0.35,aecho=0.9:0.55:23|41|67:0.16|0.11|0.07,loudnorm=I=-17:TP=-1.5:LRA=11"
        m = subprocess.run(['ffmpeg', '-v', 'error', '-i', f + '.wav', '-af', F, '-ar', '24000', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '40k', '-write_xing', '0', '-id3v2_version', '0', '-f', 'mp3', '-'], capture_output=True, check=True).stdout
        I[k] = [pos, len(m), round(len(m) / 5000, 2)]; tout += m; pos += len(m)
    open(f'{OUT}/{p}.mp3', 'wb').write(tout); idx[p] = I; print(p, len(L), len(tout) // 1000, 'ko', flush=True)
json.dump(idx, open('src/audio/conteur.json', 'w'), separators=(',', ':'))
for b in bas: print('À RÉÉCOUTER', *b, sep=' | ')
