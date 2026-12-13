#!/usr/bin/env python3
"""
build-voiceover.py — add a synced spoken voiceover to the recorded demo video.

The demo spec (full-workflow.demo.spec.ts) writes a narration timeline while it records:
each caption logs {t: ms-since-start, vo: speech text}. This script turns every line into
macOS `say` audio, places each clip at its timestamp, mixes them into one track, and muxes
that track onto the recorded Playwright video — so the voice stays in sync with the screen.
On-screen captions stay; this just adds the audio.

Usage (from the frontend dir, after `npm run demo:video`):
    python3 e2e/demo/build-voiceover.py
    python3 e2e/demo/build-voiceover.py --video /tmp/clip.webm --out /tmp/out.mp4

Requires: macOS `say`, `ffmpeg`, `ffprobe`.
Env: DEMO_VOICE (default "Samantha"), DEMO_TIMELINE (default /tmp/retrieva-demo-timeline.json).
"""
import argparse
import glob
import json
import os
import subprocess
import sys
import tempfile

VOICE = os.environ.get("DEMO_VOICE", "Samantha")
RATE = int(os.environ.get("DEMO_RATE", "168"))  # words/min — slower than default (~175) for calm cadence
GAP_MS = int(os.environ.get("DEMO_GAP_MS", "350"))  # silence enforced between consecutive lines
TIMELINE = os.environ.get("DEMO_TIMELINE", "/tmp/retrieva-demo-timeline.json")


def duration_ms(path: str) -> int:
    out = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "default=nk=1:nw=1", path],
        check=True, capture_output=True, text=True,
    ).stdout.strip()
    return int(float(out) * 1000)


def latest_video() -> str:
    here = os.path.dirname(os.path.abspath(__file__))
    vids = glob.glob(os.path.join(here, "output", "**", "*.webm"), recursive=True)
    if not vids:
        sys.exit("no recorded video found under e2e/demo/output — run `npm run demo:video` first")
    return max(vids, key=os.path.getmtime)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--timeline", default=TIMELINE)
    ap.add_argument("--video", default=None)
    ap.add_argument("--out", default="/tmp/retrieva-dora-demo-vo.mp4")
    ap.add_argument("--voice", default=VOICE)
    ap.add_argument("--rate", type=int, default=RATE)
    ap.add_argument("--emit-durations", default=None,
                    help="measure each line's spoken duration, write [ms,...] to this file, and exit "
                         "(feed it to the recorder as DEMO_DURATIONS so the video paces to the voice)")
    args = ap.parse_args()

    with open(args.timeline) as f:
        lines = json.load(f)
    if not lines:
        sys.exit("timeline is empty")
    print(f"timeline : {args.timeline}  ({len(lines)} lines)  voice: {args.voice} @ {args.rate}wpm")

    tmp = tempfile.mkdtemp(prefix="retrieva-vo-")

    # durations-only pass: render each line, record how long it is spoken, exit
    if args.emit_durations:
        durs = []
        for i, ln in enumerate(lines):
            aiff = os.path.join(tmp, f"d{i}.aiff")
            subprocess.run(["say", "-v", args.voice, "-r", str(args.rate), "-o", aiff, ln["vo"]], check=True)
            durs.append(duration_ms(aiff))
        with open(args.emit_durations, "w") as f:
            json.dump(durs, f)
        print(f"✓ durations ({sum(durs)/1000:.0f}s total) → {args.emit_durations}")
        return

    video = args.video or latest_video()
    print(f"video    : {video}")
    video_dur_ms = duration_ms(video)

    # 1) render each line + measure its real duration
    clips = []  # (scheduled_t_ms, dur_ms, path)
    for i, ln in enumerate(lines):
        aiff = os.path.join(tmp, f"c{i}.aiff")
        subprocess.run(["say", "-v", args.voice, "-r", str(args.rate), "-o", aiff, ln["vo"]], check=True)
        clips.append((max(0, int(ln["t"])), duration_ms(aiff), aiff))

    # 2) SEQUENCE so clips never overlap: each starts at its scheduled time, but never before
    #    the previous one has finished (+ a gap). This kills the "two voices at once" effect;
    #    it can nudge a clustered line a little later, which also fixes the rushed cadence.
    inputs, filters, labels = [], [], []
    prev_end, max_drift = 0, 0
    for i, (sched, dur, aiff) in enumerate(clips):
        start = max(sched, prev_end + GAP_MS)
        max_drift = max(max_drift, start - sched)
        prev_end = start + dur
        inputs += ["-i", aiff]
        filters.append(f"[{i}:a]adelay={start}|{start}[a{i}]")
        labels.append(f"[a{i}]")
    audio_end_ms = prev_end
    print(f"audio end: {audio_end_ms/1000:.1f}s  video: {video_dur_ms/1000:.1f}s  max drift: {max_drift/1000:.1f}s")

    narration = os.path.join(tmp, "narration.wav")
    amix = "".join(labels) + f"amix=inputs={len(clips)}:normalize=0:dropout_transition=0[mix]"
    subprocess.run(
        ["ffmpeg", "-y", *inputs, "-filter_complex", ";".join(filters) + ";" + amix,
         "-map", "[mix]", narration],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )

    # 3) mux; if the narration runs past the video, freeze the last frame so nothing is cut off
    vf = []
    if audio_end_ms > video_dur_ms:
        pad_s = (audio_end_ms - video_dur_ms) / 1000 + 0.4
        vf = ["-vf", f"tpad=stop_mode=clone:stop_duration={pad_s:.2f}"]
    subprocess.run(
        ["ffmpeg", "-y", "-i", video, "-i", narration, *vf,
         "-c:v", "libx264", "-pix_fmt", "yuv420p", "-movflags", "+faststart",
         "-c:a", "aac", "-b:a", "160k", "-map", "0:v:0", "-map", "1:a:0", args.out],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    print(f"\n✓ voiceover video → {args.out}")


if __name__ == "__main__":
    main()
