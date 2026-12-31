#!/bin/sh
# Assemble public/voix/bruits.mp3 à partir d'enregistrements CC0 (auteurs et liens dans LICENCES.md).
# Usage : sh outils/voix/bruits.sh DOSSIER ; le dossier contient les fichiers nommés ci-dessous. Il faut ffmpeg et python3.
set -e; D=$1; T=$(mktemp -d); M="aformat=channel_layouts=mono"; N="loudnorm=I=-18:TP=-2"
f() { o=$1; shift; ffmpeg -v error -y "$@" -ar 32000 -ac 1 -c:a libmp3lame -b:a 48k -write_xing 0 -id3v2_version 0 "$T/$o.mp3"; }
# la meute, tout près : un loup, un deuxième qui répond, un troisième dessous
f meute -i $D/wolf_howl-2.mp3 -i $D/wolf_howl-1.mp3 -i $D/wolf-howl-3.mp3 -filter_complex "[0]$M[a];[1]$M,adelay=1700,volume=0.55[b];[2]$M,atrim=0:7,afade=t=out:st=5:d=2,adelay=700,volume=0.5[c];[a][b][c]amix=3:normalize=0:duration=longest,highpass=f=120,aecho=0.8:0.7:90|210|380:0.3|0.22|0.14,atrim=0:8,afade=t=out:st=6:d=2,$N"
f loin1 -i $D/wolf_howl-1.mp3 -af "$M,highpass=f=150,lowpass=f=2400,aecho=0.6:0.8:160|340|610:0.4|0.3|0.2,atrim=0:6.5,afade=t=out:st=4.5:d=2,$N"
f loin2 -i $D/wolf_howl-2.mp3 -af "$M,highpass=f=150,lowpass=f=2200,aecho=0.6:0.8:180|360|640:0.4|0.3|0.2,atrim=0:6.5,afade=t=out:st=4.5:d=2,$N"
# le repas : ça gronde, ça saute, ça mâche
f repas -i $D/creature-snarl.mp3 -i $D/vicious-dog-snarl-2.mp3 -i $D/zombie-eating.mp3 -i $D/gore-squelch-2.mp3 -filter_complex "[0]$M,atrim=0.4:3,asetpts=PTS-STARTPTS,volume=0.8[a];[1]$M,atrim=0:1.7,afade=t=in:d=0.15,afade=t=out:st=1.1:d=0.6,adelay=350,volume=0.9[b];[2]$M,atrim=0:3.2,asetpts=PTS-STARTPTS,afade=t=out:st=2.4:d=0.8,adelay=1500,volume=1.6[c];[3]$M,atrim=0:1.2,adelay=1120,volume=0.7[d];[a][b][c][d]amix=4:normalize=0:duration=longest,equalizer=f=110:t=q:w=1:g=4,atrim=0:4.8,$N"
f gronde -i $D/creature-snarl.mp3 -af "$M,atrim=0.4:3.4,asetpts=PTS-STARTPTS,afade=t=in:d=0.2,afade=t=out:st=2:d=1,equalizer=f=120:t=q:w=1:g=3,$N"
f hibou -i $D/owl-hoot-2.mp3 -af "$M,lowpass=f=3000,aecho=0.7:0.7:140|320:0.3|0.2,$N"
f coq -i $D/rooster-1.mp3 -af "$M,atrim=0:3,afade=t=out:st=2.4:d=0.6,aecho=0.8:0.5:120|260:0.2|0.12,$N"
python3 - "$T" <<'P'
import sys, json; T, tout, I = sys.argv[1], b'', {}
for k in 'meute loin1 loin2 repas gronde hibou coq'.split(): b = open(f'{T}/{k}.mp3', 'rb').read(); I[k] = [len(tout), len(b), round(len(b) / 6000, 2)]; tout += b
open('public/voix/bruits.mp3', 'wb').write(tout); json.dump(I, open('src/audio/bruits.json', 'w'), separators=(',', ':')); print(I)
P
rm -r "$T"
