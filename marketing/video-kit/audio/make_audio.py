#!/usr/bin/env python3
"""Original, copyright-free audio for MOTA reels, synthesised from scratch (numpy only).

Writes into public/audio/:
  beat-amapiano.wav  20 s, 112 BPM: log drum bass, kick, clap, shaker, warm chords
  beat-pop.wav       20 s, 120 BPM: four-on-the-floor, pluck melody, claps
  whoosh.wav, pop.wav, impact.wav, riser.wav, click.wav   sound effects

Because every sound is generated here, the music is safe to post on TikTok/Instagram.
The owner can still swap in a trending sound inside the app before publishing.
"""
import os
import wave
import numpy as np

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "public", "audio")
rng = np.random.default_rng(7)


def write(name, x):
    x = np.asarray(x, dtype=np.float64)
    if x.ndim == 1:
        x = np.stack([x, x], axis=1)
    peak = np.max(np.abs(x)) or 1.0
    x = np.tanh(1.4 * x / peak) / np.tanh(1.4)  # gentle glue + safe ceiling
    x *= 0.89
    data = (x * 32767).astype("<i2")
    os.makedirs(OUT, exist_ok=True)
    with wave.open(os.path.join(OUT, name), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(data.tobytes())


def t(sec):
    return np.arange(int(SR * sec)) / SR


def env(n, a=0.002, d=0.2, curve=4.0):
    tt = np.arange(n) / SR
    att = np.clip(tt / max(a, 1e-4), 0, 1)
    dec = np.exp(-curve * np.maximum(tt - a, 0) / max(d, 1e-4))
    return att * dec


def lowpass(x, cutoff):
    # one-pole low-pass, fine for warming up synths
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y


def highpass(x, cutoff):
    return x - lowpass(x, cutoff)


def note(midi):
    return 440.0 * 2 ** ((midi - 69) / 12)


def kick(dur=0.45):
    tt = t(dur)
    f = 45 + 110 * np.exp(-tt * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(len(tt), 0.001, dur, 5.5) * 1.1


def clap(dur=0.25):
    n = int(SR * dur)
    noise = rng.standard_normal(n)
    e = np.zeros(n)
    for off in (0, 0.011, 0.022):  # three quick hits like real hands
        s = int(off * SR)
        e[s:] += env(n - s, 0.0005, 0.09, 6)
    return highpass(noise, 900) * e * 0.55


def shaker(dur=0.07, amp=0.18):
    n = int(SR * dur)
    return highpass(rng.standard_normal(n), 5000) * env(n, 0.004, dur, 6) * amp


def log_drum(freq, dur=0.5):
    # amapiano "log drum": pitched sine with a drop, a little drive and a knock
    tt = t(dur)
    f = freq * (1 + 0.6 * np.exp(-tt * 40))
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) + 0.35 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return np.tanh(2.2 * body) * env(len(tt), 0.002, dur, 3.2) * 0.65


def pad(freqs, dur):
    tt = t(dur)
    x = np.zeros_like(tt)
    for f in freqs:
        for k, amp in ((1, 1.0), (2, 0.35), (3, 0.18), (4, 0.08)):
            for det in (-0.12, 0.12):
                x += amp * np.sin(2 * np.pi * f * k * (1 + det / 100) * tt + rng.uniform(0, 6.28))
    a = np.clip(tt / 0.08, 0, 1) * np.clip((dur - tt) / 0.15, 0, 1)
    return lowpass(x * a, 1800) * 0.05


def pluck(freq, dur=0.3):
    tt = t(dur)
    x = np.sin(2 * np.pi * freq * tt) + 0.5 * np.sin(4 * np.pi * freq * tt) * np.exp(-tt * 18)
    return x * env(len(tt), 0.002, dur, 7) * 0.22


def place(buf, clip, at, pan=0.0):
    s = int(at * SR)
    e = min(len(buf), s + len(clip))
    if s >= len(buf):
        return
    l, r = np.sqrt(0.5 * (1 - pan)), np.sqrt(0.5 * (1 + pan))
    buf[s:e, 0] += clip[: e - s] * l * 1.41
    buf[s:e, 1] += clip[: e - s] * r * 1.41


def amapiano(seconds=20.0, bpm=112):
    beat = 60 / bpm
    buf = np.zeros((int(SR * seconds), 2))
    chords = [[57, 60, 64, 67], [53, 57, 60, 64], [48, 52, 55, 59], [55, 59, 62, 65]]  # Am9-ish, Fmaj7, Cmaj7, G7
    roots = [45, 41, 48, 43]
    bars = int(seconds / (4 * beat)) + 1
    for bar in range(bars):
        b0 = bar * 4 * beat
        ch = chords[bar % 4]
        place(buf, pad([note(m) for m in ch], 4 * beat), b0)
        for q in range(4):
            place(buf, kick(), b0 + q * beat, 0)
        for q in (1, 3):
            place(buf, clap(), b0 + q * beat, 0.05)
        for s in range(16):
            place(buf, shaker(amp=0.16 if s % 2 else 0.09), b0 + s * beat / 4, -0.35 if s % 2 else 0.35)
        # log drum pattern (syncopated, the signature of amapiano)
        r = note(roots[bar % 4] - 12)
        for pos, mult in ((0.75, 1), (1.5, 1), (2.25, 1.5), (3.0, 1), (3.5, 1.335)):
            place(buf, log_drum(r * mult), b0 + pos * beat)
    # intro: filter the first bar so the hook "drops" in
    n = int(SR * 4 * beat)
    for c in (0, 1):
        buf[:n, c] = lowpass(buf[:n, c], 700) * np.linspace(0.5, 1, n)
    return buf


def pop_beat(seconds=20.0, bpm=120):
    beat = 60 / bpm
    buf = np.zeros((int(SR * seconds), 2))
    chords = [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]]
    melody = [72, 74, 76, 79, 76, 74, 72, 67]
    bars = int(seconds / (4 * beat)) + 1
    for bar in range(bars):
        b0 = bar * 4 * beat
        place(buf, pad([note(m) for m in chords[bar % 4]], 4 * beat), b0)
        for q in range(4):
            place(buf, kick(0.35), b0 + q * beat)
            place(buf, shaker(0.05, 0.12), b0 + q * beat + beat / 2, 0.3)
        for q in (1, 3):
            place(buf, clap(), b0 + q * beat)
        for i, m in enumerate(melody):
            place(buf, pluck(note(m - (bar % 2) * 2)), b0 + i * beat / 2, -0.2 if i % 2 else 0.2)
    return buf


def whoosh(dur=0.45):
    n = int(SR * dur)
    noise = rng.standard_normal(n)
    tt = np.arange(n) / SR
    shape = np.sin(np.pi * tt / dur) ** 2
    # sweep a band upward by mixing two low-passes
    lo = lowpass(noise, 600)
    hi = lowpass(noise, 4000)
    mix = (lo * (1 - tt / dur) + hi * (tt / dur)) * shape
    pan = np.linspace(-0.8, 0.8, n)
    return np.stack([mix * np.sqrt(0.5 * (1 - pan)), mix * np.sqrt(0.5 * (1 + pan))], axis=1) * 1.2


def pop_sfx(dur=0.12):
    tt = t(dur)
    f = 1200 * np.exp(-tt * 18) + 300
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(len(tt), 0.001, dur, 9) * 0.8


def impact(dur=0.9):
    tt = t(dur)
    boom = np.sin(2 * np.pi * np.cumsum(50 + 60 * np.exp(-tt * 12)) / SR) * env(len(tt), 0.001, dur, 3.5)
    crack = highpass(rng.standard_normal(len(tt)), 2000) * env(len(tt), 0.0005, 0.08, 8) * 0.5
    return boom + crack


def riser(dur=1.2):
    tt = t(dur)
    f = 200 * (8 ** (tt / dur))
    tone = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.25
    noise = highpass(rng.standard_normal(len(tt)), 3000) * 0.3
    return (tone + noise) * (tt / dur) ** 2


def click(dur=0.03):
    n = int(SR * dur)
    return highpass(rng.standard_normal(n), 3000) * env(n, 0.0002, dur, 10) * 0.6


if __name__ == "__main__":
    write("beat-amapiano.wav", amapiano())
    write("beat-pop.wav", pop_beat())
    write("whoosh.wav", whoosh())
    write("pop.wav", pop_sfx())
    write("impact.wav", impact())
    write("riser.wav", riser())
    write("click.wav", click())
    print("audio written to", os.path.abspath(OUT))
