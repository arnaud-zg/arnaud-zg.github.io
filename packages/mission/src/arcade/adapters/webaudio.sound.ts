// Every sound of the mission is made here, live, with the Web Audio API: square, triangle and
// saw waves and filtered noise. No recording, no sample, no borrowed tune: every melody is ours.
import type { ChimeId } from "../../campaign/domain/levels/catalog/eggs.ts";
import type { Heat, Hit, Tune } from "../../music/domain/song.ts";
import { BAR, BOSS_TEMPO, chainNote, chordAt, hitsAt } from "../../music/domain/song.ts";

const note = (n: number) => 440 * 2 ** ((n - 69) / 12); // MIDI number to hertz

// `vary` nudges the pitch by up to that share, so a sound repeated a hundred times never grates;
// `bus` sends it to the music, which the loudest blasts duck under.
type Tone = {
  type?: OscillatorType;
  vol?: number;
  to?: number;
  at?: number;
  vary?: number;
  bus?: "fx" | "music";
};
type Noise = {
  vol?: number;
  from?: number;
  to?: number;
  at?: number;
  pass?: BiquadFilterType;
  bus?: "fx" | "music";
};

export class Sound {
  private ctx: AudioContext | undefined;
  private master: GainNode | undefined;
  private musicBus: GainNode | undefined;
  private noiseBuf: AudioBuffer | undefined;
  private loop: number | undefined;
  private step = 0;
  private boss = false;
  private wanted: Heat = 0; // how hot the fight is, as the game last said
  private nextAt = 0;
  private stepDur = 0; // seconds the step being scheduled lasts
  muted = false; // the settings say (arcade/domain/settings.ts); the cabinet passes it on

  start() {
    if (this.ctx || !("AudioContext" in window)) return;
    this.ctx = new AudioContext();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.muted ? 0 : 0.5;
    // A gentle compressor keeps a pile of blasts from clipping.
    const squeeze = this.ctx.createDynamicsCompressor();
    squeeze.threshold.value = -14;
    squeeze.ratio.value = 4;
    this.master.connect(squeeze).connect(this.ctx.destination);
    this.musicBus = this.ctx.createGain();
    this.musicBus.connect(this.master);
    const buf = this.ctx.createBuffer(1, this.ctx.sampleRate, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    this.noiseBuf = buf;
    void this.ctx.resume();
  }

  mute(on: boolean) {
    this.muted = on;
    if (this.ctx && this.master)
      this.master.gain.setTargetAtTime(on ? 0 : 0.5, this.ctx.currentTime, 0.02);
  }

  stop() {
    this.music(undefined);
    void this.ctx?.close();
    this.ctx = undefined;
  }

  private tone(
    freq: number,
    dur: number,
    { type = "square", vol = 0.12, to = freq, at = 0, vary = 0, bus = "fx" }: Tone = {},
  ) {
    const { ctx } = this;
    const out = this.out(bus);
    if (!ctx || !out) return;
    const t = ctx.currentTime + at;
    const nudge = 1 + (Math.random() - 0.5) * 2 * vary;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq * nudge, t);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to * nudge), t + dur);
    // A 5 ms rise: no click at the start of a note.
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(vol, t + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(out);
    osc.start(t);
    osc.stop(t + dur + 0.02);
  }

  private noise(
    dur: number,
    { vol = 0.2, from = 2000, to = 200, at = 0, pass = "lowpass", bus = "fx" }: Noise = {},
  ) {
    const { ctx, noiseBuf } = this;
    const out = this.out(bus);
    if (!ctx || !out || !noiseBuf) return;
    const t = ctx.currentTime + at;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const filter = ctx.createBiquadFilter();
    filter.type = pass;
    filter.frequency.setValueAtTime(from, t);
    filter.frequency.exponentialRampToValueAtTime(Math.max(40, to), t + dur);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(filter).connect(gain).connect(out);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  private out(bus: "fx" | "music") {
    return bus === "music" ? this.musicBus : this.master;
  }

  // The music steps back for a big blast, then comes back over half a second.
  private duck() {
    const { ctx, musicBus } = this;
    if (!ctx || !musicBus) return;
    const t = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(t);
    musicBus.gain.setValueAtTime(0.35, t);
    musicBus.gain.linearRampToValueAtTime(1, t + 0.45);
  }

  // ── The intro ───────────────────────────────────────────────────────────────────────────
  // A letter landing on the badge: a bright tick, higher for each.
  letter(i: number) {
    this.tone(note(76 + i * 2), 0.06, { vol: 0.05 });
    this.tone(note(64 + i * 2), 0.08, { type: "triangle", vol: 0.08 });
  }
  // The badge complete: a low hit, then a climbing chord that rings out. Our own chime.
  chime() {
    this.tone(55, 0.6, { type: "sine", to: 40, vol: 0.32 });
    this.noise(0.3, { vol: 0.12, from: 5000, to: 500 });
    [60, 67, 71, 74, 79, 83].forEach((n, i) => {
      this.tone(note(n), 1.1 - i * 0.1, { type: "triangle", vol: 0.1, at: 0.08 + i * 0.07 });
      this.tone(note(n + 12), 0.4, { vol: 0.025, at: 0.08 + i * 0.07 });
    });
  }
  shine() {
    this.tone(2400, 0.25, { type: "sine", to: 4800, vol: 0.03 });
  }
  stamp() {
    this.noise(0.12, { vol: 0.28, from: 4000, to: 600 });
    this.tone(160, 0.1, { to: 60, vol: 0.12 });
  }
  press() {
    [72, 76, 79, 84, 88].forEach((n, i) => this.tone(note(n), 0.08, { vol: 0.07, at: i * 0.05 }));
  }

  // ── The fight ───────────────────────────────────────────────────────────────────────────
  shoot(heavy = false) {
    this.tone(heavy ? 620 : 980, 0.07, { to: 200, vol: 0.055, vary: 0.04 });
    this.noise(0.04, { vol: 0.05, from: 6000, to: 2000 });
  }
  pellets() {
    this.noise(0.14, { vol: 0.2, from: 3500, to: 400 });
    this.tone(260, 0.1, { to: 90, vol: 0.08 });
  }
  rocket() {
    this.noise(0.35, { vol: 0.12, from: 1200, to: 3000 });
  }
  flame() {
    this.noise(0.06, { vol: 0.06, from: 1800, to: 900 });
  }
  // A swish, a bite, and a low thump under it, so a blow is felt.
  slash() {
    this.noise(0.07, { vol: 0.16, from: 9000, to: 2500, pass: "highpass" });
    this.tone(1500, 0.05, { to: 420, vol: 0.05, vary: 0.05 });
    this.tone(110, 0.09, { type: "sine", to: 55, vol: 0.3, vary: 0.05 });
  }
  empty() {
    this.tone(220, 0.05, { vol: 0.06 });
    this.tone(180, 0.05, { vol: 0.06, at: 0.07 });
  }
  hit() {
    this.noise(0.08, { vol: 0.12, from: 3200, to: 600 });
    this.tone(180, 0.06, { type: "triangle", to: 90, vol: 0.1, vary: 0.06 });
  }
  // A kill in a chain: a note up the scale for each, so a streak sings.
  chain(n: number) {
    const note0 = chainNote(n);
    this.tone(note(note0), 0.12, { vol: 0.05 });
    this.tone(note(note0 + 12), 0.08, { type: "triangle", vol: 0.04, at: 0.03 });
  }
  // A parry: a bright bell and a crack of air.
  parry() {
    this.tone(note(96), 0.5, { type: "sine", vol: 0.12 });
    this.tone(note(103), 0.35, { type: "triangle", vol: 0.06 });
    this.noise(0.04, { vol: 0.2, from: 12000, to: 6000, pass: "highpass" });
  }
  crate() {
    this.noise(0.22, { vol: 0.22, from: 3000, to: 300 });
    this.tone(220, 0.16, { to: 70, vol: 0.1 });
  }
  // A quick climb up the C major chord with a sparkle on top.
  pickup() {
    [72, 76, 79, 84, 88].forEach((n, i) => {
      this.tone(note(n), 0.1, { vol: 0.07, at: i * 0.045 });
      this.tone(note(n + 12), 0.06, { type: "triangle", vol: 0.04, at: i * 0.045 + 0.02 });
    });
    this.tone(note(96), 0.4, { type: "sine", vol: 0.03, at: 0.22 });
  }
  oneUp() {
    [76, 79, 88, 84, 86, 91].forEach((n, i) =>
      this.tone(note(n), 0.08, { vol: 0.08, at: i * 0.07 }),
    );
  }
  free() {
    [67, 72, 67, 76].forEach((n, i) =>
      this.tone(note(n), 0.07, { type: "triangle", vol: 0.12, at: i * 0.08 }),
    );
  }
  squash() {
    this.tone(320, 0.12, { to: 60, vol: 0.1, vary: 0.08 });
  }
  enemyShot() {
    this.tone(520, 0.08, { to: 300, vol: 0.04 });
  }
  jump() {
    this.tone(300, 0.1, { to: 600, vol: 0.04 });
  }
  splash() {
    this.noise(0.18, { vol: 0.08, from: 4000, to: 1200 });
  }
  toss() {
    this.tone(500, 0.12, { to: 900, vol: 0.04, type: "triangle" });
  }
  // A crack, a roar and a deep body; a big one ducks the music.
  boom(big = false) {
    this.noise(0.02, { vol: 0.3, from: 12000, to: 4000, pass: "highpass" });
    this.noise(big ? 1.1 : 0.55, { vol: big ? 0.4 : 0.28, from: 2600, to: 60 });
    this.tone(big ? 85 : 110, big ? 0.8 : 0.45, { type: "sine", to: 28, vol: 0.42, vary: 0.05 });
    if (big) this.duck();
  }
  thud() {
    this.tone(110, 0.2, { type: "sine", to: 40, vol: 0.28 });
    this.noise(0.15, { vol: 0.12, from: 600, to: 100 });
  }
  charge() {
    this.tone(200, 0.8, { type: "sawtooth", to: 1200, vol: 0.035 });
  }
  roar() {
    this.tone(90, 1, { type: "sawtooth", to: 45, vol: 0.12 });
    this.noise(1, { vol: 0.15, from: 900, to: 150 });
  }
  death() {
    [64, 60, 57, 52, 48].forEach((n, i) => this.tone(note(n), 0.12, { vol: 0.08, at: i * 0.09 }));
    this.noise(0.3, { vol: 0.15, from: 2000, to: 200 });
  }
  type() {
    this.tone(1320, 0.02, { vol: 0.025 });
  }
  go() {
    this.tone(note(67), 0.12, { type: "triangle", vol: 0.2 });
    this.tone(note(79), 0.35, { type: "triangle", vol: 0.2, at: 0.13 });
  }
  warn() {
    for (let i = 0; i < 6; i++) this.tone(i % 2 ? 330 : 440, 0.18, { vol: 0.07, at: i * 0.2 });
  }
  tick() {
    this.tone(880, 0.05, { vol: 0.05 });
  }
  fanfare() {
    const tune: [number, number][] = [
      [67, 0.12],
      [72, 0.12],
      [76, 0.12],
      [79, 0.3],
      [76, 0.12],
      [79, 0.6],
    ];
    let at = 0;
    for (const [n, d] of tune) {
      this.tone(note(n), d + 0.05, { type: "square", vol: 0.07, at });
      this.tone(note(n - 12), d + 0.05, { type: "triangle", vol: 0.16, at });
      at += d;
    }
  }
  gameOver() {
    const tune: [number, number][] = [
      [64, 0.3],
      [62, 0.3],
      [60, 0.3],
      [59, 0.3],
      [57, 0.9],
    ];
    let at = 0;
    for (const [n, d] of tune) {
      this.tone(note(n), d, { type: "triangle", vol: 0.14, at });
      at += d;
    }
  }

  // ── The eggs (campaign/domain/levels/catalog/eggs.ts): five chimes of ours ──────────────────
  egg(id: ChimeId) {
    const [a, b, c] = chordAt(this.step).tones;
    const chimes = {
      // A secret found: four notes up the chord the song is on, the last one ringing.
      secret: () =>
        [a + 12, b + 12, c + 12, a + 24].forEach((n, i) => {
          this.tone(note(n), i === 3 ? 0.5 : 0.16, { type: "triangle", vol: 0.12, at: i * 0.09 });
          this.tone(note(n + 12), 0.1, { vol: 0.03, at: i * 0.09 + 0.02 });
        }),
      // Someone saw you first: two short notes, low then high.
      sting: () => {
        this.tone(note(81), 0.06, { vol: 0.09 });
        this.tone(note(88), 0.14, { vol: 0.09, at: 0.07 });
      },
      // A coin in the cup: a high tick that drops a fourth.
      coin: () => {
        this.tone(note(93), 0.05, { type: "triangle", vol: 0.1 });
        this.tone(note(88), 0.14, { type: "triangle", vol: 0.1, at: 0.06 });
      },
      // Up again: a low groan sliding down.
      undead: () => this.tone(note(43), 0.35, { type: "sawtooth", to: note(38), vol: 0.07 }),
      // A machine winding down: two slow sine notes, the second falling away.
      monolith: () => {
        this.tone(note(60), 0.5, { type: "sine", vol: 0.14 });
        this.tone(note(55), 0.9, { type: "sine", to: note(48), vol: 0.14, at: 0.55 });
      },
    } as const satisfies Record<ChimeId, () => void>;
    chimes[id]();
  }

  // The map's song, scheduled a little ahead so it never stumbles. How hot the fight is changes
  // what plays, from the next bar on; the boss is always the hottest, and a little faster.
  music(tune: Tune | undefined, boss = false) {
    if (this.loop !== undefined) clearInterval(this.loop);
    this.loop = undefined;
    const { ctx } = this;
    if (!tune || !ctx) return;
    this.boss = boss;
    this.step = 0;
    this.nextAt = ctx.currentTime + 0.05;
    let playing: Heat = boss ? 3 : this.wanted;
    this.loop = window.setInterval(() => {
      while (this.ctx && this.nextAt < this.ctx.currentTime + 0.12) {
        if (this.step % BAR === 0) playing = this.boss ? 3 : this.wanted;
        const at = this.nextAt - this.ctx.currentTime;
        const stepDur = tune.step * (playing === 3 ? BOSS_TEMPO : 1);
        this.stepDur = stepDur;
        for (const hit of hitsAt({ tune, step: this.step, heat: playing }))
          this.voice({ hit, at, stepDur, hot: playing === 3 });
        this.step++;
        this.nextAt += stepDur;
      }
    }, 25);
  }

  // Seconds until the song's next half bar, so a wave enters on the beat; nothing while no song
  // plays.
  untilHalfBar() {
    if (this.loop === undefined || !this.ctx) return undefined;
    const steps = (BAR / 2 - (this.step % (BAR / 2))) % (BAR / 2);
    return Math.max(0, this.nextAt - this.ctx.currentTime) + steps * this.stepDur;
  }

  // How hot the fight is, from the game, each frame; heard from the next bar.
  heat(heat: Heat) {
    this.wanted = heat;
  }

  private voice({
    hit,
    at,
    stepDur,
    hot,
  }: {
    hit: Hit;
    at: number;
    stepDur: number;
    hot: boolean;
  }) {
    const bus = "music";
    const ring = stepDur * hit.steps;
    const play = {
      bass: () =>
        this.tone(note(hit.note), stepDur * 0.9, {
          type: hot ? "sawtooth" : "triangle",
          vol: hot ? 0.1 : 0.2,
          at,
          bus,
        }),
      lead: () => this.tone(note(hit.note), ring * 0.95, { vol: 0.05 * hit.vol, at, bus }),
      echo: () =>
        this.tone(note(hit.note), ring * 0.9, {
          type: "triangle",
          vol: 0.07 * hit.vol,
          at: at + stepDur * 0.5,
          bus,
        }),
      arp: () => this.tone(note(hit.note), stepDur * 0.5, { vol: 0.022 * hit.vol, at, bus }),
      kick: () => this.tone(150, 0.14, { type: "sine", to: 42, vol: 0.36 * hit.vol, at, bus }),
      snare: () => {
        this.noise(0.12, { vol: 0.15 * hit.vol, from: 5000, to: 1200, at, pass: "bandpass", bus });
        this.tone(200, 0.06, { type: "triangle", to: 120, vol: 0.08 * hit.vol, at, bus });
      },
      hat: () =>
        this.noise(0.03, { vol: 0.045 * hit.vol, from: 9000, to: 6000, at, pass: "highpass", bus }),
    } as const satisfies Record<Hit["voice"], () => void>;
    play[hit.voice]();
  }
}
