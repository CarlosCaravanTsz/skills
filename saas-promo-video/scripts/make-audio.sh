#!/usr/bin/env bash
# Synthesize placeholder audio with ffmpeg only (no third-party samples): a soft pad bed and four UI SFX.
# The bed is a PLACEHOLDER for drafts and spikes only: bed.wav carries the tag comment=saas-promo-video:placeholder-bed,
# and qa-render.mjs --final (AUD-4) fails while the render's audio still matches it.
# Final deliveries use a licensed music library track (see SKILL.md Step 7). The synthesized SFX may ship.
# Usage: bash make-audio.sh <assets/audio dir> <bed seconds>
set -euo pipefail
dir="${1:?usage: make-audio.sh <dir> <seconds>}"
secs="${2:?usage: make-audio.sh <dir> <seconds>}"
fade_at=$(awk -v s="$secs" 'BEGIN { print s - 2 }')
mkdir -p "$dir"
ff() { ffmpeg -hide_banner -loglevel error -y "$@"; }
# Bed: A minor triad of soft sines with slow tremolo, faded in and out.
ff -f lavfi -i "aevalsrc='0.10*sin(2*PI*220*t)*(0.6+0.4*sin(2*PI*0.25*t))+0.07*sin(2*PI*261.63*t)*(0.6+0.4*sin(2*PI*0.2*t+1))+0.07*sin(2*PI*329.63*t)*(0.6+0.4*sin(2*PI*0.3*t+2))+0.05*sin(2*PI*110*t)':s=48000:d=${secs}" \
	-af "volume=13dB,lowpass=f=1800,afade=t=in:d=1.5,afade=t=out:st=${fade_at}:d=2,aecho=0.8:0.6:120:0.25" -metadata comment="saas-promo-video:placeholder-bed" -ac 2 "$dir/bed.wav"
# Click: short high-passed noise burst.
ff -f lavfi -i "anoisesrc=d=0.04:c=white:a=0.6" -af "highpass=f=2000,afade=t=out:st=0.008:d=0.03" -ac 2 -ar 48000 "$dir/click.wav"
# Whoosh: 0.45 s band-passed pink noise, fade in and out.
ff -f lavfi -i "anoisesrc=d=0.45:c=pink:a=0.5" -af "bandpass=f=900:width_type=h:w=1200,volume=4dB,afade=t=in:d=0.2,afade=t=out:st=0.22:d=0.23" -ac 2 -ar 48000 "$dir/whoosh.wav"
# Pop: falling sine blip for a card landing.
ff -f lavfi -i "aevalsrc='0.5*sin(2*PI*(660+400*exp(-30*t))*t)*exp(-25*t)':s=48000:d=0.25" -ac 2 "$dir/pop.wav"
# Hit: low thump with a short echo tail for the payoff.
ff -f lavfi -i "aevalsrc='0.9*sin(2*PI*(55+80*exp(-12*t))*t)*exp(-4*t)':s=48000:d=1.2" -af "aecho=0.8:0.5:60:0.3" -ac 2 "$dir/hit.wav"
for f in bed click whoosh pop hit; do printf '%s ' "$f.wav"; ffprobe -v error -show_entries format=duration -of csv=p=0 "$dir/$f.wav"; done
