export const SAMPLE_RATE = 44100;
const MAX_DURATION = 4;
export const DEFAULT_SETTINGS = { pitch: 0, duration: 100, echo: 25, brightness: 50, volume: 70 };
const SCALES = [[0, 2, 4, 7, 9], [0, 3, 5, 7, 10], [0, 2, 4, 5, 7, 9, 11], [0, 2, 4, 6, 7, 9, 11]];

// The keys are part of shared URLs and of the random seed, so they must not change.
export const STYLES = {
  sino:    { name: "Sino",    root: 67, notes: [1, 3], step: [.14, .26] },
  marimba: { name: "Marimba", root: 60, notes: [2, 4], step: [.09, .16] },
  bolha:   { name: "Bolha",   root: 67, notes: [1, 4], step: [.07, .13] },
  oito:    { name: "8-bit",   root: 67, notes: [2, 5], step: [.06, .11] },
  cristal: { name: "Cristal", root: 72, notes: [2, 4], step: [.10, .20] },
  harpa:   { name: "Harpa",   root: 60, notes: [3, 5], step: [.05, .12] },
};

function random(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const between = (r, min, max) => min + r() * (max - min);
const integer = (r, min, max) => Math.floor(between(r, min, max + 1));
export const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

function hash(text) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h;
}

function baseGenes(style, seed) {
  const s = STYLES[style];
  const r = random(seed ^ hash(style));
  const scale = SCALES[integer(r, 0, SCALES.length - 1)];
  const count = integer(r, s.notes[0], s.notes[1]);
  const contour = integer(r, 0, 3);
  const step = between(r, s.step[0], s.step[1]);
  const notes = [];
  let degree = integer(r, 0, scale.length);
  let t = 0;
  for (let i = 0; i < count; i++) {
    notes.push({ t, degree, velocity: between(r, .75, 1) });
    const leap = integer(r, 1, 2);
    const firstHalf = i < (count - 1) / 2;
    const direction = [1, -1, firstHalf ? 1 : -1, firstHalf ? -1 : 1][contour];
    degree += leap * direction;
    t += step * (r() < .2 ? 2 : 1);
  }
  return {
    style, scale, notes,
    root: s.root + integer(r, 0, 11),
    a: r(), b: r(), c: r(),
    echoTime: between(r, .09, .24),
    noise: integer(r, 1, 1e9),
  };
}

// Small variation: same scale and style, with one note and the timbre slightly different.
function mutate(g, seed) {
  const r = random(seed ^ 0x5bd1e995);
  const factor = between(r, .85, 1.15);
  const picked = integer(r, 0, g.notes.length - 1);
  const notes = g.notes.map((n, i) => {
    const changes = i === picked || r() < .25;
    return {
      t: n.t * factor,
      degree: n.degree + (changes ? (r() < .5 ? -1 : 1) : 0),
      velocity: clamp(n.velocity + between(r, -.08, .08), .6, 1),
    };
  });
  const jitter = (v) => clamp(v + between(r, -.15, .15), 0, 1);
  return { ...g, notes, a: jitter(g.a), b: jitter(g.b), c: jitter(g.c), noise: integer(r, 1, 1e9) };
}

export function genes(style, path) {
  const [base, ...mutations] = path.split(".").map(Number);
  return mutations.reduce(mutate, baseGenes(style, base));
}

function frequency(g, degree, pitch) {
  const n = g.scale.length;
  const octave = Math.floor(degree / n);
  const midi = g.root + g.scale[((degree % n) + n) % n] + 12 * octave + pitch;
  return 440 * Math.pow(2, (midi - 69) / 12);
}

function partials(out, n0, f, velocity, list, attack) {
  const attackSteps = Math.max(1, attack * SAMPLE_RATE);
  for (const [ratio, amp, d] of list) {
    const w = 2 * Math.PI * f * ratio / SAMPLE_RATE;
    if (w >= Math.PI * .9 || amp <= 0) continue;
    const end = Math.min(out.length, n0 + Math.ceil(d * 7 * SAMPLE_RATE));
    const decay = Math.exp(-1 / (d * SAMPLE_RATE));
    let env = 1;
    for (let i = n0; i < end; i++) {
      const j = i - n0;
      out[i] += velocity * amp * env * Math.min(1, j / attackSteps) * Math.sin(w * j);
      env *= decay;
    }
  }
}

const VOICES = {
  sino(out, n0, f, velocity, g, o) {
    const d = (.28 + g.b * .3) * o.dur;
    const h = o.clarity;
    partials(out, n0, f, velocity, [
      [1, 1, d],
      [2, .6 * h, d * .7],
      [2.4 + g.a * .4, .35 * h * h, d * .5],
      [3.01, .25 * h * h, d * .35],
      [4.17, .15 * h * h, d * .25],
      [5.43, .08 * h * h, d * .15],
    ], .002);
  },
  marimba(out, n0, f, velocity, g, o) {
    const d = (.12 + g.b * .1) * o.dur;
    partials(out, n0, f, velocity, [
      [1, 1, d],
      [3.93 + g.a * .2, .35 * o.clarity, d * .25],
      [9.2, .12 * o.clarity * o.clarity, d * .1],
    ], .003);
  },
  bolha(out, n0, f, velocity, g, o) {
    const d = (.07 + g.c * .12) * o.dur;
    const rise = .5 + g.a * .9;
    const k = 16 + g.b * 30;
    const end = Math.min(out.length, n0 + Math.ceil(d * 7 * SAMPLE_RATE));
    let phase = 0;
    for (let i = n0; i < end; i++) {
      const j = i - n0;
      const t = j / SAMPLE_RATE;
      phase += 2 * Math.PI * f * (.72 + rise * (1 - Math.exp(-t * k))) / SAMPLE_RATE;
      const env = Math.exp(-t / d) * Math.min(1, j / (.003 * SAMPLE_RATE));
      out[i] += velocity * env * (Math.sin(phase) + .15 * o.clarity * Math.sin(2 * phase));
    }
  },
  oito(out, n0, f, velocity, g, o) {
    const duty = [.125, .25, .5][Math.floor(g.a * 2.999)];
    const d = (.12 + g.b * .18) * o.dur;
    const end = Math.min(out.length, n0 + Math.ceil(d * 2.2 * SAMPLE_RATE));
    const mean = 2 * duty - 1;
    let phase = 0;
    for (let i = n0; i < end; i++) {
      const t = (i - n0) / SAMPLE_RATE;
      phase += f / SAMPLE_RATE;
      phase -= Math.floor(phase);
      const level = Math.floor(Math.exp(-t / d) * 8) / 8;
      out[i] += velocity * .4 * level * ((phase < duty ? 1 : -1) - mean);
    }
  },
  cristal(out, n0, f, velocity, g, o) {
    const d = (.16 + g.c * .22) * o.dur;
    const ratio = [2, 3, 3.5, 4, 5, 7][Math.floor(g.a * 5.999)];
    const index = (.5 + 2.2 * g.b) * o.clarity;
    const end = Math.min(out.length, n0 + Math.ceil(d * 7 * SAMPLE_RATE));
    const w = 2 * Math.PI * f / SAMPLE_RATE;
    for (let i = n0; i < end; i++) {
      const j = i - n0;
      const t = j / SAMPLE_RATE;
      const mod = index * Math.exp(-t / (d * .3)) * Math.sin(w * ratio * j);
      out[i] += velocity * Math.exp(-t / d) * Math.min(1, j / (.001 * SAMPLE_RATE)) * Math.sin(w * j + mod);
    }
  },
  // Karplus-Strong: a short burst of noise circulates in a delay line and becomes a string.
  harpa(out, n0, f, velocity, g, o) {
    const T = (.9 + g.b * .9) * o.dur;
    const P = Math.max(2, Math.round(SAMPLE_RATE / f - .5));
    const gain = Math.pow(.001, P / (T * SAMPLE_RATE));
    const line = new Float32Array(P);
    const r = random(g.noise + n0);
    const a = .25 + .375 * o.clarity;
    let smooth = 0, sum = 0;
    for (let i = 0; i < P; i++) {
      smooth += a * (r() * 2 - 1 - smooth);
      line[i] = smooth;
      sum += smooth;
    }
    for (let i = 0; i < P; i++) line[i] -= sum / P;
    const end = Math.min(out.length, n0 + Math.ceil(T * SAMPLE_RATE));
    let k = 0;
    for (let i = n0; i < end; i++) {
      const next = (k + 1) % P;
      out[i] += velocity * .8 * line[k];
      line[k] = gain * .5 * (line[k] + line[next]);
      k = next;
    }
  },
};

export function synthesize(g, settings) {
  const brightness = settings.brightness / 100;
  const o = { dur: settings.duration / 100, clarity: brightness * 2 };
  const out = new Float32Array(Math.floor(MAX_DURATION * SAMPLE_RATE));

  for (const note of g.notes) {
    const n0 = Math.floor(note.t * o.dur * SAMPLE_RATE);
    if (n0 < out.length) VOICES[g.style](out, n0, frequency(g, note.degree, settings.pitch), note.velocity, g, o);
  }

  const cutoff = 900 + brightness * brightness * 17000;
  const c = 1 - Math.exp(-2 * Math.PI * cutoff / SAMPLE_RATE);
  let filtered = 0;
  for (let i = 0; i < out.length; i++) {
    filtered += c * (out[i] - filtered);
    out[i] = filtered;
  }

  const feedback = (settings.echo / 100) * .62;
  if (feedback > 0) {
    const delay = Math.max(1, Math.round(g.echoTime * o.dur * SAMPLE_RATE));
    for (let i = delay; i < out.length; i++) out[i] += out[i - delay] * feedback;
  }

  let peak = 0;
  for (let i = 0; i < out.length; i++) peak = Math.max(peak, Math.abs(out[i]));
  const gain = peak > 0 ? .89 / peak : 1;
  let last = 0;
  for (let i = 0; i < out.length; i++) {
    out[i] *= gain;
    if (Math.abs(out[i]) > .008) last = i;
  }

  const sound = out.slice(0, Math.max(SAMPLE_RATE * .1, last + 1) | 0);
  const fadeOut = Math.min(sound.length, Math.floor(.03 * SAMPLE_RATE));
  for (let i = 0; i < fadeOut; i++) sound[sound.length - 1 - i] *= i / fadeOut;
  const fadeIn = Math.min(sound.length, Math.floor(.001 * SAMPLE_RATE));
  for (let i = 0; i < fadeIn; i++) sound[i] *= i / fadeIn;
  // Only at the end, so the volume does not change where the sound is trimmed.
  for (let i = 0; i < sound.length; i++) sound[i] *= settings.volume / 100;
  return sound;
}

export function toWav(samples) {
  const view = new DataView(new ArrayBuffer(44 + samples.length * 2));
  const text = (pos, t) => { for (let i = 0; i < t.length; i++) view.setUint8(pos + i, t.charCodeAt(i)); };
  text(0, "RIFF");
  view.setUint32(4, 36 + samples.length * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, SAMPLE_RATE, true);
  view.setUint32(28, SAMPLE_RATE * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, samples.length * 2, true);
  for (let i = 0; i < samples.length; i++) {
    view.setInt16(44 + i * 2, Math.round(clamp(samples[i], -1, 1) * 32767), true);
  }
  return new Blob([view], { type: "audio/wav" });
}
