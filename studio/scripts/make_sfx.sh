#!/usr/bin/env bash
# Synthesises the placeholder sound kit (no licensed audio needed). Run from studio/.
set -e
out=public/sfx; mkdir -p $out
# whoosh: filtered noise swell, 0.6 s
ffmpeg -y -loglevel error -f lavfi -i "anoisesrc=d=0.6:c=pink:a=0.9" \
  -af "highpass=f=300,lowpass=f=4000,afade=t=in:st=0:d=0.3:curve=exp,afade=t=out:st=0.3:d=0.3,volume=1.4" -ar 48000 -ac 2 $out/whoosh.wav
# music bed: soft minor pad (A, C, E) with slow pulse + kick at 100 bpm, 16 s loop
ffmpeg -y -loglevel error -f lavfi -i "aevalsrc='0.10*sin(2*PI*110*t)+0.07*sin(2*PI*130.81*t)+0.06*sin(2*PI*164.81*t)+0.03*sin(2*PI*220*t)':d=16:s=48000" \
  -f lavfi -i "aevalsrc='0.5*sin(2*PI*55*t)*exp(-12*mod(t,0.6))':d=16:s=48000" \
  -filter_complex "[0]tremolo=f=0.83:d=0.35,lowpass=f=900[p];[1]lowpass=f=160[k];[p][k]amix=inputs=2:weights='1 0.8',volume=1.6" -ac 2 $out/bed.wav
echo sfx done
