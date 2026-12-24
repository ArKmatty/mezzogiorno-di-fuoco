'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - audio.js
   Audio WebAudio, in stile pixel/chiptune.
   - spari: sintetizzati e pre-renderizzati in buffer (grana 7/8-bit, echi del canyon);
     ogni arma ha il suo carattere, con layer meccanici (otturatore, leva) e pan
   - effetti: ricarica tamburo, bossoli, cane, impatti con rimbalzi, schivata...
   - ambiente: vento a più strati (rombo, raffiche, fischio)
   - musica: western da film in stile pixel (twang, galoppo, fischio)
   ============================================================ */
const Sfx = (function () {
  let ctx = null, comp = null, master = null, sfxBus = null, shotBus = null, musicBus = null, percBus = null;
  let mTone = null, mDelay = null, mWet = null;
  let noiseBuf = null;
  let ready = false, muted = false, volume = 0.7;
  let audioUnavailable = false; // Track if WebAudio is unavailable

  // Fallback no-op functions for when WebAudio is unavailable
  const noop = function () {};
  let windGain = null, windLevel = 0.05, windLfo = null;
  let musicTimer = null, nextStep = 0, stepIdx = 0, mood = 'explore';
  const pluckCache = {};

  // ---------------- umori musicali (adattivi) ----------------
  const MOODS = {
    explore: { bpm: 98, music: 0.34, perc: 0.32, tone: 2600, delay: 0.18, wet: 0.22 },
    combat: { bpm: 126, music: 0.37, perc: 0.38, tone: 3200, delay: 0.15, wet: 0.18 },
    boss: { bpm: 140, music: 0.40, perc: 0.43, tone: 3500, delay: 0.13, wet: 0.15 },
    hub: { bpm: 82, music: 0.30, perc: 0.22, tone: 1900, delay: 0.24, wet: 0.28 },
  };
  function moodCfg() { return MOODS[mood] || MOODS.explore; }
  function stepDur() { return 60 / moodCfg().bpm / 2; }
  function applyMoodMix(instant) {
    if (!ctx || !musicBus || !percBus || !mTone || !mDelay || !mWet) return;
    const m = moodCfg(), t = ctx.currentTime;
    const set = function (param, v) { if (instant) param.value = v; else param.setTargetAtTime(v, t, 0.25); };
    set(musicBus.gain, m.music); set(percBus.gain, m.perc);
    set(mTone.frequency, m.tone); set(mDelay.delayTime, m.delay); set(mWet.gain, m.wet);
  }
  function setMusicMood(name) {
    const m = MOODS[name] ? name : 'explore';
    if (m === mood) return mood;
    mood = m;
    applyMoodMix(false);
    return mood;
  }

  function AC() { return window.AudioContext || window.webkitAudioContext; }

  // ---------------- init (al primo gesto utente) ----------------
  function init() {
    if (ctx) {
      if (ctx.state === 'suspended') {
        try { ctx.resume(); } catch (e) {
          ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'resume' } });
        }
      }
      return;
    }
    if (audioUnavailable) return; // Already determined unavailable

    const Ctor = AC();
    if (!Ctor) {
      audioUnavailable = true;
      ErrorHandler.log(new Error('WebAudio API not supported'), { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.MEDIUM });
      return;
    }
    try { ctx = new Ctor(); } catch (e) {
      audioUnavailable = true;
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.MEDIUM, extra: { operation: 'AudioContext constructor' } });
      return;
    }

    try {
      // compressore gentile: tiene insieme il mix senza pompare
      comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -12; comp.knee.value = 16;
      comp.ratio.value = 4.5; comp.attack.value = 0.004; comp.release.value = 0.16;
      master = ctx.createGain();
      master.gain.value = muted ? 0 : volume;
      comp.connect(master); master.connect(ctx.destination);
      loadSamples();

      // bus effetti e bus dedicato agli spari: i colpi devono restare davanti alla musica
      sfxBus = ctx.createGain(); sfxBus.gain.value = 0.68; sfxBus.connect(comp);
      shotBus = ctx.createGain(); shotBus.gain.value = 0.8; shotBus.connect(comp);

      // bus musica: twang con slapback + percussioni separate
      musicBus = ctx.createGain(); musicBus.gain.value = 0.34;
      mTone = ctx.createBiquadFilter(); mTone.type = 'lowpass'; mTone.frequency.value = 2600; mTone.Q.value = 0.5;
      mDelay = ctx.createDelay(0.6); mDelay.delayTime.value = 0.18;
      const mFb = ctx.createGain(); mFb.gain.value = 0.16;
      mWet = ctx.createGain(); mWet.gain.value = 0.22;
      musicBus.connect(mTone);
      mTone.connect(comp);
      mTone.connect(mDelay);
      mDelay.connect(mFb); mFb.connect(mDelay);
      mDelay.connect(mWet); mWet.connect(comp);
      percBus = ctx.createGain(); percBus.gain.value = 0.32; percBus.connect(comp);
      applyMoodMix(true);

      // rumore bianco (1s)
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

      // il bank di spari viene pre-riscaldato a poco a poco; il revolver è subito pronto
      prewarmShots();

      startWind();
      startMusic();
      loadTrack();
      ready = true;
    } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.HIGH, extra: { operation: 'audio graph setup' } });
      // Clean up on failure
      ctx = null; comp = null; master = null; sfxBus = null; shotBus = null; musicBus = null; percBus = null;
      mTone = null; mDelay = null; mWet = null; noiseBuf = null;
      audioUnavailable = true;
    }
  }

  function now() { return ctx ? ctx.currentTime : 0; }

  // ---------------- spari: sintesi western pixel-art ----------------
// PRNG deterministico: ogni variante è riproducibile e leggera da generare.
  function mulberry32(a) {
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  /*
   * Sintesi di uno sparo in stile western pixel-art:
   *   crack  = schiocco iper-acuto (transiente)
   *   snap   = pop risonante medio-acuto
   *   body   = pugno risonante di corpo (medi)
   *   blast  = soffio largo con filtro che scende
   *   thump  = tonfo sinusoidale che cala di tono
   *   sub    = coda sub-bassa
   *   zing   = fischio del proiettile
   *   poi saturazione tanh + campionamento tenuto (sample & hold) + quantizzazione a 7/8 bit:
   *   il nucleo "secco" diventa ruvido come un chip sonoro, mentre gli echi sono filtrati e morbidi.
   *   echoes / dust = strascico del canyon e polvere sollevata.
   */
  function renderGunshot(spec, seed, sr) {
    const rng = mulberry32(seed);
    const rnd = () => rng() * 2 - 1;
    const pitch = spec.pitch || 1;
    const dur = spec.dur;
    const len = Math.ceil(dur * sr);
    const dry = new Float32Array(len);

    if (spec.crack) {
      const c = spec.crack;
      const hp = (c.hp || 2400) * pitch;
      const a = 1 / (1 + 2 * Math.PI * hp / sr);
      const a2 = 1 / (1 + 2 * Math.PI * hp * 0.55 / sr);
      const decay = (c.decay || 0.014) / Math.sqrt(pitch);
      let x1 = 0, y1 = 0, x2 = 0, y2 = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = (1 - Math.exp(-t / 0.00045)) * Math.exp(-t / decay);
        if (env < 0.0002) continue;
        const x = rnd();
        const h1 = a * (y1 + x - x1); x1 = x; y1 = h1;
        const h2 = a2 * (y2 + h1 - x2); x2 = h1; y2 = h2;
        dry[i] += h2 * env * c.vol;
      }
    }

    // risonatore passa-banda (Chamberlin) riusato per snap e body
    function bandNoise(fc, q, decay, attack, vol) {
      const f = 2 * Math.sin(Math.PI * Math.min(sr * 0.22, fc) / sr);
      const damp = 1 / (q || 0.8);
      let low = 0, band = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = (1 - Math.exp(-t / attack)) * Math.exp(-t / decay);
        if (env < 0.0002) continue;
        const x = rnd() * env;
        low += f * band;
        const high = x - low - damp * band;
        band += f * high;
        dry[i] += band * vol;
      }
    }
    if (spec.snap) {
      const s = spec.snap;
      bandNoise((s.f || 2600) * pitch, s.q || 1.2, s.decay || 0.02, 0.0006, s.vol);
    }
    if (spec.body) {
      const bd = spec.body;
      bandNoise((bd.f || 850) * Math.sqrt(pitch), bd.q || 0.8, bd.decay || 0.07, 0.0012, bd.vol);
    }

    if (spec.blast) {
      const b = spec.blast;
      const f0 = (b.f0 || 5200) * pitch;
      const f1 = (b.f1 || 420) * Math.sqrt(pitch);
      const hp = (b.hp || 150) * Math.sqrt(pitch);
      const ahp = 1 / (1 + 2 * Math.PI * hp / sr);
      const decay = b.decay || 0.07;
      const sweep = b.sweep || decay * 0.8;
      const mix = b.mix === undefined ? 0.75 : b.mix;
      let hx = 0, hy = 0, lp = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = (1 - Math.exp(-t / 0.001)) * Math.exp(-t / decay);
        if (env < 0.0002) continue;
        const x = rnd();
        const h = ahp * (hy + x - hx); hx = x; hy = h;
        const fc = f1 + (f0 - f1) * Math.exp(-t / sweep);
        const alpha = 1 - Math.exp(-2 * Math.PI * fc / sr);
        lp += alpha * (h - lp);
        dry[i] += (h * (1 - mix) + lp * mix * 1.8) * env * b.vol;
      }
    }

    if (spec.thump) {
      const th = spec.thump;
      const f0 = (th.f0 || 190) * pitch;
      const f1 = (th.f1 || 52) * Math.sqrt(pitch);
      const pt = th.tau || 0.022;
      const decay = th.decay || 0.105;
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr;
        const env = (1 - Math.exp(-t / 0.0012)) * Math.exp(-t / decay);
        if (env < 0.0002) continue;
        const f = f1 + (f0 - f1) * Math.exp(-t / pt);
        phase += 2 * Math.PI * f / sr;
        const s = Math.sin(phase) + 0.24 * Math.sin(phase * 2 + 0.4) + 0.10 * Math.sin(phase * 3);
        dry[i] += s * env * th.vol * 0.85;
      }
    }

    if (spec.sub) {
      const sb = spec.sub;
      const f0 = (sb.f0 || 62) * Math.sqrt(pitch);
      const f1 = (sb.f1 || 38) * Math.sqrt(pitch);
      const decay = sb.decay || 0.22;
      const delay = sb.delay || 0;
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr - delay;
        if (t < 0) continue;
        const env = (1 - Math.exp(-t / 0.006)) * Math.exp(-t / decay);
        if (env < 0.0002) continue;
        const f = f1 + (f0 - f1) * Math.exp(-t / 0.06);
        phase += 2 * Math.PI * f / sr;
        dry[i] += Math.sin(phase) * env * sb.vol;
      }
    }

    if (spec.zing) {
      const z = spec.zing;
      const f0 = (z.f0 || 2400) * pitch, f1 = (z.f1 || 1500) * pitch;
      const decay = z.decay || 0.09, delay = z.delay || 0.02;
      let phase = 0;
      for (let i = 0; i < len; i++) {
        const t = i / sr - delay;
        if (t < 0) continue;
        const env = (1 - Math.exp(-t / 0.004)) * Math.exp(-t / decay);
        if (env < 0.0002) continue;
        const f = f1 + (f0 - f1) * Math.exp(-t / decay);
        phase += 2 * Math.PI * f / sr;
        dry[i] += Math.sin(phase) * env * z.vol;
      }
    }

    // Normalizza, satura, campiona a tenuta e quantizza: grana ruvida da pixel.
    let peak = 0;
    for (let i = 0; i < len; i++) { const v = Math.abs(dry[i]); if (v > peak) peak = v; }
    const pre = peak > 0 ? 0.92 / peak : 1;
    const drive = spec.drive || 2;
    const tanhDrive = Math.tanh(drive);
    const bits = spec.bits || 8;
    const q = Math.pow(2, bits - 1);
    const hold = Math.max(1, Math.round(sr / 22050 * (spec.hold || 1)));
    const wet = new Float32Array(len);
    let heldIn = 0;
    for (let i = 0; i < len; i++) {
      if (i % hold === 0) heldIn = dry[i] * pre;
      const y = Math.tanh(heldIn * drive) / tanhDrive;
      wet[i] = Math.round(y * q) / q;
    }

    const out = new Float32Array(len);
    out.set(wet);

    // Echi lontani: copie ritardate e filtrate = slapback del canyon.
    if (spec.echoes) {
      for (let e = 0; e < spec.echoes.length; e++) {
        const ec = spec.echoes[e];
        const d = Math.round((ec.delay || 0.1) * sr);
        if (d >= len) continue;
        const lpFc = ec.lp || 1000;
        const a = 1 - Math.exp(-2 * Math.PI * lpFc / sr);
        const tail = ec.decay ? ec.decay : 0;
        let lp = 0;
        for (let i = d; i < len; i++) {
          const src = wet[i - d];
          lp += a * (src - lp);
          const te = (i - d) / sr;
          out[i] += lp * ec.vol * (tail ? Math.exp(-te / tail) : 1);
        }
      }
    }
    // Letto di polvere e rimbombo dopo lo sparo.
    if (spec.dust) {
      const du = spec.dust;
      const start = Math.round((du.delay || 0) * sr);
      const decay = du.decay || 0.2;
      const lpFc = du.lp || 700;
      const a = 1 - Math.exp(-2 * Math.PI * lpFc / sr);
      const damp = 1 - Math.exp(-2 * Math.PI * 180 / sr);
      let lp = 0, hp = 0;
      for (let i = start; i < len; i++) {
        const t = (i - start) / sr;
        const env = (1 - Math.exp(-t / 0.015)) * Math.exp(-t / decay);
        if (env < 0.0004) continue;
        const x = rnd();
        lp += a * (x - lp);
        hp += damp * (lp - hp);
        out[i] += (lp - hp) * env * du.vol;
      }
    }

    let p2 = 0;
    for (let i = 0; i < len; i++) { const v = Math.abs(out[i]); if (v > p2) p2 = v; }
    const gain = p2 > 0 ? (spec.peak || 0.94) / p2 : 1;
    const fade = Math.min(len, Math.round(0.012 * sr));
    for (let i = 0; i < len; i++) {
      let v = out[i] * gain;
      if (i >= len - fade) v *= (len - 1 - i) / fade;
      out[i] = v;
    }
    return out;
  }

  const SHOT_SPECS = {
    // Revolver: il colpo firma. Schiocco brillante, pugno pieno, tonfo rotondo e slapback corto.
    shoot: {
      dur: 0.46, pitch: 1.0, drive: 2.55, bits: 8, hold: 2, peak: 0.95,
      crack: { hp: 2200, decay: 0.018, vol: 0.9 },
      snap: { f: 1900, q: 0.9, decay: 0.035, vol: 0.65 },
      body: { f: 700, q: 0.9, decay: 0.14, vol: 2.6 },
      blast: { f0: 3600, f1: 320, hp: 80, decay: 0.14, sweep: 0.04, vol: 1.3, mix: 0.82 },
      thump: { f0: 175, f1: 54, tau: 0.02, decay: 0.08, vol: 0.8 },
      zing: { f0: 3100, f1: 900, decay: 0.16, vol: 0.09, delay: 0.05 },
      echoes: [
        { delay: 0.143, vol: 0.225, lp: 1150, decay: 0.2 },
        { delay: 0.292, vol: 0.100, lp: 700, decay: 0.22 },
      ],
      dust: { delay: 0.006, decay: 0.16, vol: 0.45, lp: 900 },
    },
    // Doppietta: canne pesanti, rimbombo basso e polvere (il secondo colpo è un layer in SHOT_VOICE).
    shootHeavy: {
      dur: 0.66, pitch: 0.95, drive: 2.85, bits: 8, hold: 2, peak: 0.96,
      crack: { hp: 1700, decay: 0.022, vol: 0.88 },
      snap: { f: 1600, q: 0.85, decay: 0.04, vol: 0.62 },
      body: { f: 560, q: 0.85, decay: 0.17, vol: 2.9 },
      blast: { f0: 3200, f1: 260, hp: 70, decay: 0.18, sweep: 0.055, vol: 1.35, mix: 0.84 },
      thump: { f0: 140, f1: 42, tau: 0.026, decay: 0.11, vol: 0.95 },
      sub: { f0: 64, f1: 34, decay: 0.2, vol: 0.25, delay: 0.012 },
      echoes: [
        { delay: 0.165, vol: 0.237, lp: 900, decay: 0.24 },
        { delay: 0.345, vol: 0.112, lp: 540, decay: 0.26 },
      ],
      dust: { delay: 0.008, decay: 0.24, vol: 0.7, lp: 780 },
    },
    // Carabina: schiocco secco e strettissimo, coda minima, più lo scatto dell'otturatore.
    shootRifle: {
      dur: 0.24, pitch: 1.1, drive: 2.25, bits: 8, hold: 2, peak: 0.92,
      crack: { hp: 3200, decay: 0.009, vol: 0.95 },
      snap: { f: 2600, q: 0.95, decay: 0.02, vol: 0.6 },
      body: { f: 900, q: 0.95, decay: 0.06, vol: 2.1 },
      blast: { f0: 4400, f1: 560, hp: 110, decay: 0.07, sweep: 0.032, vol: 1.1, mix: 0.72 },
      thump: { f0: 230, f1: 86, tau: 0.01, decay: 0.035, vol: 0.5 },
      zing: { f0: 3100, f1: 900, decay: 0.16, vol: 0.09, delay: 0.05 },
      echoes: [
        { delay: 0.083, vol: 0.094, lp: 1800, decay: 0.1 },
      ],
      dust: { delay: 0.004, decay: 0.08, vol: 0.22, lp: 1100 },
    },
    // Long Colt: ferro pesante, tuono profondo, fischio del proiettile e coda lunga.
    shootLong: {
      dur: 0.6, pitch: 0.92, drive: 2.65, bits: 8, hold: 2, peak: 0.96,
      crack: { hp: 2100, decay: 0.018, vol: 0.92 },
      snap: { f: 1700, q: 0.88, decay: 0.042, vol: 0.65 },
      body: { f: 600, q: 0.82, decay: 0.16, vol: 2.8 },
      blast: { f0: 3400, f1: 280, hp: 70, decay: 0.17, sweep: 0.045, vol: 1.3, mix: 0.84 },
      thump: { f0: 150, f1: 42, tau: 0.022, decay: 0.095, vol: 0.85 },
      sub: { f0: 56, f1: 32, decay: 0.16, vol: 0.2, delay: 0.01 },
      zing: { f0: 2550, f1: 1750, decay: 0.09, vol: 0.12, delay: 0.03 },
      echoes: [
        { delay: 0.158, vol: 0.250, lp: 950, decay: 0.23 },
        { delay: 0.330, vol: 0.125, lp: 540, decay: 0.25 },
        { delay: 0.540, vol: 0.056, lp: 400, decay: 0.25 },
      ],
      dust: { delay: 0.006, decay: 0.22, vol: 0.6, lp: 820 },
    },
    // Winchester: crepitio acuto da fucile a leva, meno basso del revolver, più "crack" secco.
    shootLever: {
      dur: 0.46, pitch: 1.03, drive: 2.5, bits: 8, hold: 2, peak: 0.94,
      crack: { hp: 2800, decay: 0.012, vol: 0.95 },
      snap: { f: 2400, q: 0.95, decay: 0.028, vol: 0.62 },
      body: { f: 800, q: 0.9, decay: 0.1, vol: 2.2 },
      blast: { f0: 4200, f1: 420, hp: 100, decay: 0.115, sweep: 0.034, vol: 1.2, mix: 0.78 },
      thump: { f0: 190, f1: 60, tau: 0.014, decay: 0.055, vol: 0.6 },
      zing: { f0: 3100, f1: 900, decay: 0.16, vol: 0.09, delay: 0.05 },
      echoes: [
        { delay: 0.135, vol: 0.200, lp: 1100, decay: 0.2 },
        { delay: 0.285, vol: 0.088, lp: 660, decay: 0.22 },
      ],
      dust: { delay: 0.005, decay: 0.14, vol: 0.35, lp: 950 },
    },
    // Colt gemelli: colpetto leggero e brevissimo (sparato in raffica, con pan alternato).
    shootTwin: {
      dur: 0.22, pitch: 1.06, drive: 2.15, bits: 7, hold: 2, peak: 0.9,
      crack: { hp: 3200, decay: 0.008, vol: 0.9 },
      snap: { f: 2600, q: 1.0, decay: 0.018, vol: 0.55 },
      body: { f: 980, q: 0.98, decay: 0.05, vol: 1.7 },
      blast: { f0: 4600, f1: 620, hp: 130, decay: 0.06, sweep: 0.028, vol: 0.95, mix: 0.72 },
      thump: { f0: 220, f1: 90, tau: 0.008, decay: 0.026, vol: 0.36 },
      echoes: [
        { delay: 0.078, vol: 0.075, lp: 1900, decay: 0.09 },
      ],
      dust: { delay: 0.004, decay: 0.07, vol: 0.16, lp: 1100 },
    },
    // Cannotto: il tuono più grosso del gioco. Sub, rimbombo e tre echi nel canyon.
    shootCannon: {
      dur: 0.8, pitch: 0.85, drive: 3.0, bits: 8, hold: 2, peak: 0.97,
      crack: { hp: 1800, decay: 0.024, vol: 0.92 },
      snap: { f: 1400, q: 0.8, decay: 0.05, vol: 0.7 },
      body: { f: 480, q: 0.78, decay: 0.2, vol: 3.2 },
      blast: { f0: 3000, f1: 220, hp: 60, decay: 0.22, sweep: 0.06, vol: 1.4, mix: 0.86 },
      thump: { f0: 125, f1: 36, tau: 0.03, decay: 0.13, vol: 1.0 },
      sub: { f0: 54, f1: 30, decay: 0.24, vol: 0.3, delay: 0.012 },
      echoes: [
        { delay: 0.188, vol: 0.250, lp: 800, decay: 0.3 },
        { delay: 0.390, vol: 0.138, lp: 460, decay: 0.32 },
        { delay: 0.645, vol: 0.062, lp: 340, decay: 0.3 },
      ],
      dust: { delay: 0.008, decay: 0.32, vol: 0.9, lp: 680 },
    },
    // Pistolero: colpo più leggero, lontano e "granuloso", per non coprire quello del giocatore.
    enemyShoot: {
      dur: 0.22, pitch: 1.14, drive: 1.95, bits: 7, hold: 3, peak: 0.82,
      crack: { hp: 2300, decay: 0.011, vol: 0.85 },
      snap: { f: 2000, q: 0.95, decay: 0.022, vol: 0.6 },
      body: { f: 900, q: 1.0, decay: 0.07, vol: 1.6 },
      blast: { f0: 3400, f1: 560, hp: 160, decay: 0.08, sweep: 0.035, vol: 1.0, mix: 0.7 },
      thump: { f0: 165, f1: 66, tau: 0.01, decay: 0.032, vol: 0.36 },
      echoes: [
        { delay: 0.098, vol: 0.106, lp: 1250, decay: 0.13 },
      ],
      dust: { delay: 0.006, decay: 0.1, vol: 0.18, lp: 1000 },
    },
    // Tiratore nemico: fucile a leva avversario, secco e con più coda del Winchester del giocatore.
    tiratoreShot: {
      dur: 0.46, pitch: 1.04, drive: 2.1, bits: 7, hold: 2, peak: 0.86,
      crack: { hp: 3300, decay: 0.01, vol: 0.92 },
      snap: { f: 2800, q: 1.0, decay: 0.022, vol: 0.58 },
      body: { f: 960, q: 0.95, decay: 0.08, vol: 1.9 },
      blast: { f0: 4500, f1: 520, hp: 140, decay: 0.1, sweep: 0.035, vol: 1.08, mix: 0.72 },
      thump: { f0: 185, f1: 64, tau: 0.012, decay: 0.05, vol: 0.45 },
      echoes: [
        { delay: 0.150, vol: 0.188, lp: 1350, decay: 0.2 },
        { delay: 0.330, vol: 0.094, lp: 800, decay: 0.22 },
      ],
      dust: { delay: 0.005, decay: 0.13, vol: 0.25, lp: 950 },
    },
    // Cecchino: schianto sonico, coda lunga nel canyon e fischio del proiettile.
    sniperShot: {
      dur: 0.7, pitch: 0.98, drive: 2.3, bits: 8, hold: 2, peak: 0.94,
      crack: { hp: 3800, decay: 0.014, vol: 0.95 },
      snap: { f: 3000, q: 1.0, decay: 0.026, vol: 0.58 },
      body: { f: 720, q: 0.85, decay: 0.11, vol: 2.5 },
      blast: { f0: 4200, f1: 360, hp: 90, decay: 0.14, sweep: 0.05, vol: 1.25, mix: 0.82 },
      thump: { f0: 148, f1: 46, tau: 0.02, decay: 0.075, vol: 0.72 },
      zing: { f0: 3200, f1: 2100, decay: 0.085, vol: 0.09, delay: 0.03 },
      echoes: [
        { delay: 0.180, vol: 0.250, lp: 1250, decay: 0.26 },
        { delay: 0.375, vol: 0.138, lp: 700, decay: 0.28 },
        { delay: 0.600, vol: 0.062, lp: 460, decay: 0.28 },
      ],
      dust: { delay: 0.006, decay: 0.24, vol: 0.4, lp: 850 },
    },
  };

  // Come ogni sparo viene suonato: guadagno, pan, intonazione base, layer extra e meccanica.
  const SHOT_VOICE = {
    shoot:        { gain: 0.86, pan: 0.06, rate: 0.985 },
    shootHeavy:   { gain: 0.9,  pan: 0.08, rate: 0.975, layers: [{ delay: 0.027, gain: 0.74, rate: 0.96, pan: -0.14 }] },
    shootRifle:   { gain: 0.72, pan: 0.06, rate: 0.97,  mech: 'bolt' },
    shootLong:    { gain: 0.9,  pan: 0.05, rate: 0.98 },
    shootLever:   { gain: 0.84, pan: 0.06, rate: 0.98,  mech: 'lever' },
    shootTwin:    { gain: 0.58, pan: 0.2,  rate: 0.95,  alt: true, layers: [{ delay: 0.024, gain: 0.62, rate: 1.05, pan: -1 }] },
    shootCannon:  { gain: 1.0,  pan: 0.1,  rate: 0.985 },
    enemyShoot:   { gain: 0.56, pan: 0.24, rate: 0.95 },
    tiratoreShot: { gain: 0.6,  pan: 0.2,  rate: 0.95 },
    sniperShot:   { gain: 0.86, pan: 0.16, rate: 0.965 },
  };

  // ---------------- riproduzione degli spari ----------------
  const SHOT_VARIANTS = 4;
  const shotBank = {}, shotLast = {};
  let twinAlt = -1, shotPrewarm = false;

  function shotSeed(name, v) {
    let h = 2166136261;
    for (let i = 0; i < name.length; i++) { h ^= name.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h + v * 7919) >>> 0;
  }

  // Ogni tipo di sparo ha 4 varianti pre-renderizzate: stessa anima, grana diversa a ogni colpo.
  function shotBankFor(name) {
    if (shotBank[name]) return shotBank[name];
    const spec = SHOT_SPECS[name];
    if (!spec || !ctx) return null;
    const sr = ctx.sampleRate, bank = [];
    for (let v = 0; v < SHOT_VARIANTS; v++) {
      const data = renderGunshot(spec, shotSeed(name, v), sr);
      const buf = ctx.createBuffer(1, data.length, sr);
      buf.getChannelData(0).set(data);
      bank.push(buf);
    }
    shotBank[name] = bank;
    return bank;
  }

  // Pre-riscalda un tipo di sparo per volta durante i tempi morti: il primo colpo è già pronto.
  function prewarmShots() {
    if (!ctx || shotPrewarm) return;
    shotPrewarm = true;
    const names = Object.keys(SHOT_SPECS);
    const first = names.indexOf('shoot');
    if (first > 0) { names.splice(first, 1); names.unshift('shoot'); }
    let i = 0;
    const step = function () {
      if (!ctx || i >= names.length) return;
      shotBankFor(names[i++]);
      if (i < names.length) setTimeout(step, 140);
    };
    step();
  }

  function playShotLayer(buf, when, gain, rate, pan, bus) {
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = Math.max(0.25, Math.min(4, rate));
    const g = ctx.createGain();
    g.gain.value = gain;
    src.connect(g);
    routeOut(g, bus, pan);
    src.start(Math.max(when, ctx.currentTime));
  }

  // Piccoli strati meccanici (otturatore, leva) per rendere riconoscibile ogni arma.
  function playMech(kind, o) {
    const bus = (o && o.bus) || shotBus || sfxBus;
    const d = (o && o.delay) || 0, pan = (o && o.pan) || 0, k = (o && o.rate) || 1;
    if (kind === 'bolt') {
      // carabina: l'otturatore scatta all'indietro e si richiude
      noise({ type: 'bandpass', f0: 2900 * k, f1: 1650 * k, dur: 0.022, vol: 0.17, q: 2.2, attack: 0.001, delay: d, bus: bus, pan: pan });
      tone({ type: 'square', f0: 760 * k, f1: 430, dur: 0.03, vol: 0.055, slide: 0.022, attack: 0.001, delay: d, bus: bus, pan: pan });
      noise({ type: 'bandpass', f0: 2150 * k, f1: 2950 * k, dur: 0.018, vol: 0.11, q: 2.4, attack: 0.001, delay: d + 0.046, bus: bus, pan: pan });
      tone({ type: 'triangle', f0: 520 * k, f1: 690, dur: 0.024, vol: 0.036, slide: 0.018, attack: 0.001, delay: d + 0.046, bus: bus, pan: pan });
    } else if (kind === 'lever') {
      // winchester: click della leva e clack di chiusura
      noise({ type: 'bandpass', f0: 2800 * k, f1: 2000 * k, dur: 0.02, vol: 0.15, q: 2.5, attack: 0.001, delay: d, bus: bus, pan: pan });
      tone({ type: 'square', f0: 560 * k, f1: 360, dur: 0.032, vol: 0.065, slide: 0.024, attack: 0.001, delay: d, bus: bus, pan: pan });
      noise({ type: 'bandpass', f0: 1900 * k, f1: 1500 * k, dur: 0.026, vol: 0.14, q: 2.0, attack: 0.001, delay: d + 0.043, bus: bus, pan: pan });
      tone({ type: 'triangle', f0: 430 * k, f1: 270, dur: 0.038, vol: 0.06, slide: 0.03, attack: 0.001, delay: d + 0.043, bus: bus, pan: pan });
    }
  }

  function playShotVoice(name) {
    const bank = shotBankFor(name);
    if (!bank) return;
    const voice = SHOT_VOICE[name] || {};
    const bus = shotBus || sfxBus;
    const t0 = now() + 0.002;
    const n = bank.length;
    let vi = (Math.random() * n) | 0;
    if (n > 1 && vi === shotLast[name]) vi = (vi + 1 + ((Math.random() * (n - 1)) | 0)) % n;
    shotLast[name] = vi;
    const baseGain = voice.gain === undefined ? 0.8 : voice.gain;
    const rate = (voice.rate || 1) * (0.98 + Math.random() * 0.04);
    let pan;
    if (voice.alt) {
      // gemelli: il pan alterna a ogni colpo e il secondo strato risponde dall'altro lato
      twinAlt = -twinAlt;
      pan = twinAlt * Math.abs(voice.pan || 0.2) + (Math.random() * 2 - 1) * 0.03;
    } else pan = (voice.pan || 0) + (Math.random() * 2 - 1) * 0.05;
    pan = clampPan(pan);
    playShotLayer(bank[vi], t0, baseGain, rate, pan, bus);
    if (voice.layers) {
      for (let i = 0; i < voice.layers.length; i++) {
        const ly = voice.layers[i];
        const lpan = ly.pan === -1 ? -pan : clampPan((ly.pan || 0) + (voice.alt ? 0 : (Math.random() * 2 - 1) * 0.04));
        playShotLayer(bank[(vi + 1 + i) % n], t0 + (ly.delay || 0), baseGain * (ly.gain || 0.7), rate * (ly.rate || 1), lpan, bus);
      }
    }
    if (voice.mech === 'bolt') playMech('bolt', { delay: 0.058, pan: pan * 0.7, rate: (voice.rate || 1) * 0.98, bus: bus });
    else if (voice.mech === 'lever') playMech('lever', { delay: 0.125, pan: pan * 0.7, rate: (voice.rate || 1) * 0.98, bus: bus });
  }

  // ---------------- generatori ----------------
  // Uscita verso il bus, con pan equal-power se il browser lo supporta.
  function clampPan(p) { return p < -1 ? -1 : p > 1 ? 1 : p; }
  function routeOut(node, bus, pan) {
    const b = bus || sfxBus;
    if (pan && typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner();
      p.pan.value = clampPan(pan);
      node.connect(p); p.connect(b);
    } else node.connect(b);
  }

  function noise(o) {
    const t0 = now() + (o.delay || 0);
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf; src.loop = true;
    if (o.rate) src.playbackRate.value = o.rate;
    const f = ctx.createBiquadFilter();
    f.type = o.type || 'lowpass';
    f.frequency.setValueAtTime(Math.max(30, o.f0 || 1000), t0);
    if (o.f1) f.frequency.exponentialRampToValueAtTime(Math.max(30, o.f1), t0 + (o.dur || 0.1));
    f.Q.value = o.q || 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol || 0.3), t0 + (o.attack || 0.004));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + (o.dur || 0.1));
    src.connect(f); f.connect(g); routeOut(g, o.bus, o.pan);
    src.start(t0, Math.random() * 0.4);
    src.stop(t0 + (o.dur || 0.1) + 0.05);
  }

  function tone(o) {
    const t0 = now() + (o.delay || 0);
    const osc = ctx.createOscillator();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(Math.max(20, o.f0), t0);
    const dur = o.dur || 0.1;
    if (o.f1) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f1), t0 + (o.slide || dur));
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.vol || 0.2), t0 + (o.attack || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); routeOut(g, o.bus, o.pan);
    osc.start(t0); osc.stop(t0 + dur + 0.04);
  }

  // ---------------- ambiente: vento ----------------
  // Tre strati: rombo basso del deserto, raffiche di sabbia e un fischio lontano nel canyon.
  function startWind() {
    const len = ctx.sampleRate * 3;
    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
    const d = buf.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      last = last * 0.96 + (Math.random() * 2 - 1) * 0.04;
      d[i] = last * 6;
    }
    windGain = ctx.createGain(); windGain.gain.value = windLevel;
    windGain.connect(comp);

    // rombo basso
    const low = ctx.createBufferSource(); low.buffer = buf; low.loop = true;
    const lowF = ctx.createBiquadFilter(); lowF.type = 'lowpass'; lowF.frequency.value = 420; lowF.Q.value = 0.4;
    const lowG = ctx.createGain(); lowG.gain.value = 0.7;
    low.connect(lowF); lowF.connect(lowG); lowG.connect(windGain);
    low.start();
    // raffiche di sabbia, spostate a destra
    const mid = ctx.createBufferSource(); mid.buffer = noiseBuf; mid.loop = true;
    const midF = ctx.createBiquadFilter(); midF.type = 'bandpass'; midF.frequency.value = 680; midF.Q.value = 0.65;
    const midG = ctx.createGain(); midG.gain.value = 0.42;
    mid.connect(midF); midF.connect(midG);
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner(); p.pan.value = 0.28; midG.connect(p); p.connect(windGain);
    } else midG.connect(windGain);
    mid.start();
    // fischio lontano, a sinistra
    const wh = ctx.createBufferSource(); wh.buffer = noiseBuf; wh.loop = true; wh.playbackRate.value = 0.83;
    const whF = ctx.createBiquadFilter(); whF.type = 'bandpass'; whF.frequency.value = 1350; whF.Q.value = 6.5;
    const whG = ctx.createGain(); whG.gain.value = 0.15;
    wh.connect(whF); whF.connect(whG);
    if (typeof ctx.createStereoPanner === 'function') {
      const p = ctx.createStereoPanner(); p.pan.value = -0.34; whG.connect(p); p.connect(windGain);
    } else whG.connect(windGain);
    wh.start();

    // lento respiro di ogni strato
    const lfo = function (freq, depth, target) {
      const o = ctx.createOscillator(); o.frequency.value = freq;
      const g = ctx.createGain(); g.gain.value = depth;
      o.connect(g); g.connect(target); o.start();
      return o;
    };
    windLfo = lfo(0.07, 0.26, lowG.gain);
    lfo(0.113, 0.24, midG.gain);
    lfo(0.049, 0.12, whG.gain);
    lfo(0.041, 380, whF.frequency);
  }

  function setWind(level) {
    windLevel = level;
    if (windGain && ctx) { try { windGain.gain.setTargetAtTime(level, now(), 0.5); } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'setWind' } });
    } }
  }

  // ---------------- musica: western da film, in stile pixel ----------------
  // 100 bpm, cadenza andalusa di 8 battute (Mi- Mi- Re Re Do Do Si Si):
  // chitarra twang con slapback, ritmo a galoppo, basso, fischio e legnetti.
  function pluckBuffer(freq, dur, damp) {
    const key = Math.round(freq * 10) + '_' + dur + '_' + (damp || 0);
    if (pluckCache[key]) return pluckCache[key];
    const sr = ctx.sampleRate;
    const len = Math.floor(sr * dur);
    const N = Math.max(2, Math.round(sr / freq));
    const buf = ctx.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    const ring = new Float32Array(N);
    let prev = 0;
    for (let i = 0; i < N; i++) {
      prev = prev * 0.42 + (Math.random() * 2 - 1) * 0.58;
      ring[i] = prev;
    }
    let idx = 0;
    const dp = damp || 0.995;
    for (let i = 0; i < len; i++) {
      const cur = ring[idx];
      const nxt = ring[(idx + 1) % N];
      ring[idx] = (cur + nxt) * 0.5 * dp;
      d[i] = cur;
      idx = (idx + 1) % N;
    }
    const fade = Math.min(600, len);
    for (let i = 0; i < fade; i++) d[len - 1 - i] *= i / fade;
    pluckCache[key] = buf;
    return buf;
  }

  function playPluck(freq, t0, vol, dur, damp, cutoff, bus) {
    if (t0 < ctx.currentTime - 0.02) return;
    const src = ctx.createBufferSource();
    src.buffer = pluckBuffer(freq, dur || 0.5, damp || 0.993);
    const g = ctx.createGain(); g.gain.value = vol;
    if (cutoff) {
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = cutoff; f.Q.value = 0.6;
      src.connect(f); f.connect(g);
    } else src.connect(g);
    g.connect(bus || musicBus);
    src.start(Math.max(t0, ctx.currentTime));
  }

  // chitarra twang (baritono): corda che ringhia, filtrata e con slapback
  function playTwang(m, t0, vol, dur, bus) {
    const f = midi(m);
    playPluck(f, t0, vol, dur || 0.6, 0.9935, 1250, bus);
    playPluck(f * 0.5, t0, vol * 0.45, (dur || 0.6) * 0.9, 0.995, 700, bus);
  }
  // accordo stoppato (pennata muta)
  function playMute(m, t0, vol) {
    playPluck(midi(m), t0, vol, 0.11, 0.985, 1500);
  }

  // nota morbida e sostenuta (basso, pad) programmata a un orario preciso
  function playSoft(freq, t0, vol, dur, attack, type, scoop) {
    if (t0 < ctx.currentTime - 0.02) return;
    const t = Math.max(t0, ctx.currentTime);
    const o = ctx.createOscillator(); o.type = type || 'sine';
    if (scoop) {
      o.frequency.setValueAtTime(freq * 0.982, t);
      o.frequency.exponentialRampToValueAtTime(freq, t + 0.07);
    } else o.frequency.setValueAtTime(freq, t);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + (attack || 0.05));
    g.gain.setValueAtTime(vol, t + Math.max((attack || 0.05) + 0.02, dur - 0.08));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musicBus);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // fischio con vibrato e attacco in scivolata
  function playWhistle(freq, t0, dur, vol) {
    if (t0 < ctx.currentTime - 0.02) return;
    const t = Math.max(t0, ctx.currentTime);
    const o = ctx.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(freq * 0.94, t);
    o.frequency.exponentialRampToValueAtTime(freq, t + 0.09);
    const lfo = ctx.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 5.6;
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, t);
    lg.gain.linearRampToValueAtTime(freq * 0.014, t + Math.min(0.35, dur * 0.6));
    lfo.connect(lg); lg.connect(o.frequency);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.06);
    g.gain.setValueAtTime(vol, t + Math.max(0.09, dur - 0.12));
    g.gain.linearRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(musicBus);
    o.start(t); o.stop(t + dur + 0.05);
    lfo.start(t); lfo.stop(t + dur + 0.05);
  }

  // tromba mariachi: due denti di sega appena scordati, con vibrato che cresce
  function playTrumpet(freq, t0, dur, vol) {
    playSoft(freq * 0.997, t0, vol * 0.6, dur, 0.035, 'sawtooth', true);
    playSoft(freq * 1.004, t0, vol * 0.4, dur, 0.05, 'sawtooth', true);
    playSoft(freq * 2, t0, vol * 0.12, dur, 0.06, 'square');
  }
  // scacciapensieri: dente di sega in un filtro stretto che si apre e si chiude
  function playJawHarp(freq, t0, vol) {
    if (t0 < ctx.currentTime - 0.02) return;
    const t = Math.max(t0, ctx.currentTime);
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = freq * 2;
    const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.Q.value = 9;
    f.frequency.setValueAtTime(420, t);
    f.frequency.exponentialRampToValueAtTime(1800, t + 0.07);
    f.frequency.exponentialRampToValueAtTime(500, t + 0.22);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.24);
    o.connect(f); f.connect(g); g.connect(musicBus);
    o.start(t); o.stop(t + 0.27);
  }
  // campana: parziali non armonici con code diverse
  function playBell(freq, t0, vol) {
    if (t0 < ctx.currentTime - 0.02) return;
    const t = Math.max(t0, ctx.currentTime);
    [[1, 1, 2.2], [2.76, 0.45, 1.3], [5.4, 0.2, 0.6]].forEach(([ratio, level, dur]) => {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = freq * ratio;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(vol * level, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(musicBus);
      o.start(t); o.stop(t + dur + 0.05);
    });
  }

  // percussioni: cassa profonda, spazzola, legnetti, campanaccio
  function playPerc(kind, t0, vol) {
    if (t0 < ctx.currentTime - 0.02) return;
    const t = Math.max(t0, ctx.currentTime);
    if (kind === 'boom') {
      const o = ctx.createOscillator(); o.type = 'sine';
      o.frequency.setValueAtTime(84, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.13);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      o.connect(g); g.connect(percBus); o.start(t); o.stop(t + 0.2);
      return;
    }
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); const g = ctx.createGain();
    let dur = 0.04;
    if (kind === 'chk') { f.type = 'bandpass'; f.frequency.value = 2300; f.Q.value = 0.9; dur = 0.045; }
    else if (kind === 'clop') { f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 3.5; dur = 0.028; }
    else { f.type = 'bandpass'; f.frequency.value = 5200; f.Q.value = 1.2; dur = 0.5; }
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(f); f.connect(g); g.connect(percBus);
    src.start(t, Math.random() * 0.4); src.stop(t + dur + 0.03);
  }

  function midi(n) { return 440 * Math.pow(2, (n - 69) / 12); }

  // accordi: arpeggio twang, nota di basso, triade per le pennate mute
  const CH = {
    Em: { arp: [52, 59, 64, 67, 71, 67, 64, 59], bass: 40, chord: [52, 55, 59] },
    D: { arp: [50, 57, 62, 66, 69, 66, 62, 57], bass: 38, chord: [50, 54, 57] },
    C: { arp: [48, 55, 60, 64, 67, 64, 60, 55], bass: 36, chord: [48, 52, 55] },
    B: { arp: [47, 54, 59, 63, 66, 63, 59, 54], bass: 35, chord: [47, 51, 54] },
  };
  const PROG = ['Em', 'Em', 'D', 'D', 'C', 'C', 'B', 'B'];
  const BOSS_PROG = ['Em', 'Em', 'D', 'D', 'C', 'C', 'B', 'B'];
  // melodia twang: [passo nella battuta, midi, durata in crome]
  const MELODY = {
    0: [[0, 76, 3], [3, 74, 1], [4, 71, 2], [6, 69, 2]],
    1: [[0, 71, 3], [3, 67, 1], [4, 64, 4]],
    2: [[0, 74, 2], [2, 76, 2], [4, 74, 1], [5, 72, 1], [6, 71, 2]],
    3: [[0, 69, 3], [3, 66, 1], [4, 69, 4]],
    4: [[0, 76, 3], [3, 74, 1], [4, 72, 2], [6, 71, 2]],
    5: [[0, 72, 3], [3, 69, 1], [4, 71, 4]],
    6: [[0, 74, 2], [2, 71, 2], [4, 69, 2], [6, 66, 2]],
    7: [[0, 71, 4], [4, 74, 2], [6, 71, 2]],
  };
  // giro da saloon per il rifugio (Do La- Fa Sol)
  const HUB_CH = {
    C: { arp: [48, 55, 60, 64, 67, 64, 60, 55], bass: 36, chord: [48, 52, 55] },
    Am: { arp: [45, 52, 57, 60, 64, 60, 57, 52], bass: 33, chord: [45, 48, 52] },
    F: { arp: [41, 48, 53, 57, 60, 57, 53, 48], bass: 29, chord: [41, 45, 48] },
    G: { arp: [43, 50, 55, 59, 62, 59, 55, 50], bass: 31, chord: [43, 47, 50] },
  };
  const HUB_PROG = ['C', 'Am', 'F', 'G', 'C', 'Am', 'F', 'G'];
  const HUB_MELODY = {
    0: [[0, 76, 2], [2, 79, 2], [4, 76, 1], [5, 74, 1], [6, 72, 2]],
    1: [[0, 72, 2], [2, 76, 2], [4, 72, 3], [7, 69, 1]],
    2: [[0, 69, 2], [2, 72, 2], [4, 77, 2], [6, 76, 2]],
    3: [[0, 74, 2], [2, 71, 2], [4, 67, 2], [6, 74, 2]],
    4: [[0, 76, 2], [2, 79, 2], [4, 84, 2], [6, 79, 2]],
    5: [[0, 76, 2], [2, 72, 2], [4, 69, 2], [6, 72, 2]],
    6: [[0, 77, 2], [2, 72, 2], [4, 69, 2], [6, 72, 2]],
    7: [[0, 74, 2], [2, 71, 2], [4, 67, 2], [6, 71, 2]],
  };

  function scheduleStep(step, t0) {
    const bar = Math.floor(step / 8) % 8, b = step % 8;
    const loop = Math.floor(step / 64) % 2;
    const sd = stepDur(), m = mood;
    if (m === 'hub') { scheduleHubStep(bar, b, loop, t0, sd); return; }
    const ch = CH[(m === 'boss' ? BOSS_PROG : PROG)[bar]];
    const drive = m === 'combat' || m === 'boss';
    // arpeggio twang sui tempi forti
    if (b === 0 || b === 4) playTwang(ch.arp[b === 0 ? 0 : 4] + 12, t0, drive ? 0.21 : 0.20, 0.55);
    else if (b === 2 || b === 6) playTwang(ch.arp[b === 2 ? 2 : 6] + 12, t0, drive ? 0.16 : 0.14, 0.38);
    if (drive && (b === 3 || b === 7)) playTwang(ch.arp[b === 3 ? 3 : 7] + 12, t0, 0.08, 0.22);
    // basso su 1 e 3 (con ottave di spinta in combattimento)
    if (b === 0) { playSoft(midi(ch.bass), t0, 0.11, sd * 1.9, 0.015, 'triangle'); playSoft(midi(ch.bass), t0, 0.06, sd * 1.9, 0.015, 'sine'); }
    else if (b === 4) { playSoft(midi(ch.bass), t0, 0.09, sd * 1.6, 0.015, 'triangle'); }
    if (drive && (b === 2 || b === 6)) playSoft(midi(ch.bass + 12), t0, 0.055, sd * 0.8, 0.01, 'triangle');
    if (m === 'boss' && b === 0) playSoft(midi(ch.bass - 12), t0, 0.10, sd * 7.6, 0.12, 'sawtooth');
    // ritmo a galoppo: accordi stoppati
    if (b === 2 || b === 6) { for (let i = 0; i < 3; i++) playMute(ch.chord[i], t0, i === 0 ? 0.11 : 0.085); }
    else if (b === 3 || b === 5 || b === 7) { for (let i = 0; i < 3; i++) playMute(ch.chord[i], t0, i === 0 ? (drive ? 0.08 : 0.07) : 0.055); }
    if (m === 'boss' && (b === 1 || b === 5)) { playMute(ch.chord[0] + 12, t0, 0.06); playMute(ch.chord[2] + 12, t0, 0.05); }
    // scacciapensieri sul levare e campana a morto che apre il giro
    if (b === 3 || (drive && b === 7)) playJawHarp(midi(ch.bass), t0, 0.06);
    if (bar === 0 && b === 0 && (m === 'boss' || loop === 0)) playBell(midi(ch.bass + 24), t0, m === 'boss' ? 0.12 : 0.07);
    // percussioni
    if (b === 0) playPerc('boom', t0, 0.62);
    else if (b === 4) playPerc('boom', t0, drive ? 0.48 : 0.42);
    else if (b === 2 || b === 6) playPerc('chk', t0, drive ? 0.38 : 0.34);
    else playPerc('clop', t0, m === 'boss' ? 0.30 : 0.24);
    if (drive) {
      if (b === 1 || b === 5) playPerc('chk', t0, 0.17);
      if (b === 3 || b === 7) playPerc('clop', t0, 0.18);
      if ((bar === 3 || bar === 7) && b >= 5) {
        playPerc('clop', t0 + sd * 0.5, 0.20);
        if (b === 7) playPerc('chk', t0 + sd * 0.5, 0.24);
      }
    }
    if (m === 'boss' && b === 0) playPerc('ding', t0, 0.08);
    else if (b === 0 && bar === 0) playPerc('ding', t0, loop ? 0.10 : 0.07);
    // melodia: twang sempre, fischio nella seconda meta e nelle riprese dispari
    if (b === 0 && MELODY[bar]) {
      const evs = MELODY[bar];
      for (let i = 0; i < evs.length; i++) {
        const ev = evs[i], mt = t0 + ev[0] * sd, md = ev[2] * sd;
        playTwang(ev[1], mt, 0.26, Math.min(0.9, md + 0.12));
        if (m === 'boss') playTwang(ev[1] - 12, mt, 0.15, Math.min(0.8, md + 0.1));
        if (m === 'boss') playTrumpet(midi(ev[1]), mt, md + 0.1, 0.07);
        else playWhistle(midi(ev[1]), mt, md + 0.14, 0.095);
        if (loop === 1 && ev[2] >= 2) playTwang(ev[1] - 12, mt + sd * 0.5, 0.10, md);
        if (m === 'combat' && loop === 1 && i === 0) playTwang(ev[1] + 12, mt + sd, 0.09, md * 0.8);
      }
    }
  }
  function scheduleHubStep(bar, b, loop, t0, sd) {
    const ch = HUB_CH[HUB_PROG[bar]];
    if (b === 0) { playSoft(midi(ch.bass), t0, 0.10, sd * 3.2, 0.03, 'triangle'); playSoft(midi(ch.bass), t0, 0.05, sd * 3.2, 0.03, 'sine'); }
    else if (b === 4) playSoft(midi(ch.bass + 7), t0, 0.07, sd * 2.2, 0.03, 'triangle');
    if (b % 2 === 0) {
      for (let i = 0; i < 3; i++) {
        const n = ch.chord[i] + (b === 0 ? 0 : 12);
        playSoft(midi(n), t0 + i * 0.012, 0.055, sd * 1.7, 0.012, 'triangle');
        playPluck(midi(n + 12), t0 + i * 0.012, 0.07, 0.5, 0.992, 2200);
      }
    } else if (b === 5 || b === 7) playMute(ch.chord[1], t0, 0.05);
    if (b === 0) playPerc('boom', t0, 0.26);
    else if (b === 2 || b === 6) playPerc('chk', t0, 0.16);
    else if (b === 4) playPerc('clop', t0, 0.20);
    else if (b === 1 || b === 3 || b === 5) playPerc('clop', t0, 0.12);
    if (b === 0 && HUB_MELODY[bar]) {
      const evs = HUB_MELODY[bar];
      for (let i = 0; i < evs.length; i++) {
        const ev = evs[i], mt = t0 + ev[0] * sd, md = ev[2] * sd;
        playSoft(midi(ev[1]), mt, 0.12, md + 0.1, 0.02, 'triangle');
        playPluck(midi(ev[1]), mt, 0.11, Math.min(0.7, md + 0.1), 0.994, 2400);
        if (loop === 1 && bar >= 4) playWhistle(midi(ev[1]), mt, md + 0.12, 0.055);
      }
    }
  }

  // ---------------- brano registrato per menu e rifugio ----------------
  // Se il file manca (o non si carica) resta la musica sintetizzata.
  const TRACK_SRC = 'assets/audio/menu-theme.mp3';
  const TRACK_LEVEL = { menu: 1, help: 1, hub: 0.45 };
  const TRACK_GAIN = 0.6, TRACK_FADE = 0.8; // volume a pieno livello, secondi di dissolvenza
  let track = null, trackLevel = 0, trackOn = false;

  function loadTrack() {
    if (track || typeof Audio === 'undefined') return;
    track = new Audio(TRACK_SRC);
    track.loop = true; track.preload = 'auto'; track.volume = 0;
  }
  // chiamata a ogni fotogramma con la schermata corrente
  function updateTrack(dt, scene) {
    if (!track || track.error || track.readyState < 2) { trackOn = false; return; }
    const target = TRACK_LEVEL[scene] || 0, step = dt / TRACK_FADE;
    trackLevel = trackLevel < target ? Math.min(target, trackLevel + step) : Math.max(target, trackLevel - step);
    trackOn = target > 0;
    track.volume = clamp01(trackLevel * TRACK_GAIN * (muted ? 0 : volume));
    if (trackLevel > 0 && track.paused) { const p = track.play(); if (p) p.catch(function () {}); }
    else if (trackLevel === 0 && !track.paused) track.pause();
  }

  function startMusic() {
    stepIdx = 0;
    nextStep = ctx.currentTime + 0.5;
    musicTimer = setInterval(() => {
      if (!ctx || ctx.state !== 'running') return;
      if (nextStep < ctx.currentTime - 1.2) nextStep = ctx.currentTime + 0.15;
      while (nextStep < ctx.currentTime + 0.7) {
        if (!trackOn) scheduleStep(stepIdx, nextStep);
        nextStep += stepDur();
        stepIdx++;
      }
    }, 90);
  }

  // ---------------- effetti ----------------
  // Gli spari (shoot, shootHeavy, enemyShoot, sniperShot...) non stanno qui: arrivano da SHOT_SPECS.
  const SOUNDS = {
    dry() {
      // scatto a vuoto: click metallico secco e molla che ritorna
      noise({ type: 'bandpass', f0: 3100, dur: 0.014, vol: 0.24, q: 2.4, attack: 0.001 });
      tone({ type: 'square', f0: 1000, f1: 620, dur: 0.02, vol: 0.05, slide: 0.014, attack: 0.001 });
      noise({ type: 'bandpass', f0: 1800, dur: 0.018, vol: 0.09, q: 2.2, delay: 0.035 });
      tone({ type: 'triangle', f0: 720, f1: 500, dur: 0.025, vol: 0.03, delay: 0.035 });
    },
    dash() {
      noise({ type: 'highpass', f0: 1800, f1: 7000, dur: 0.09, vol: 0.09, attack: 0.07 }); // schiocco di frusta
      // scatto: frustata d'aria, fruscio di cuoio e spinta bassa
      const pan = (Math.random() * 2 - 1) * 0.15;
      noise({ type: 'bandpass', f0: 420, f1: 2100, dur: 0.15, vol: 0.28, q: 1.2, attack: 0.015, pan: pan });
      noise({ type: 'bandpass', f0: 1900, f1: 520, dur: 0.2, vol: 0.22, q: 1.0, attack: 0.025, delay: 0.06, pan: -pan });
      noise({ type: 'lowpass', f0: 520, f1: 180, dur: 0.12, vol: 0.12, attack: 0.01, pan: pan });
      tone({ type: 'sine', f0: 150, f1: 52, dur: 0.18, vol: 0.22, slide: 0.13, attack: 0.004, pan: pan });
      if (Math.random() < 0.5) noise({ type: 'highpass', f0: 4200, f1: 2400, dur: 0.08, vol: 0.045, attack: 0.01, delay: 0.03, pan: -pan });
    },
    dodgeOk() {
      tone({ type: 'square', f0: 1318.5, dur: 0.16, vol: 0.10, attack: 0.002 });
      tone({ type: 'triangle', f0: 1975.5, dur: 0.24, vol: 0.12, delay: 0.04 });
      tone({ type: 'sine', f0: 2637, dur: 0.14, vol: 0.045, delay: 0.03 });
      noise({ type: 'highpass', f0: 5200, dur: 0.1, vol: 0.07 });
    },
    hit() {
      // colpo a segno: schiocco, tonfo di corpo e coda di polvere, con tono e stereo variabili
      const r = 0.9 + Math.random() * 0.2, pan = (Math.random() * 2 - 1) * 0.18;
      noise({ type: 'highpass', f0: 3200 * r, f1: 1500, dur: 0.014, vol: 0.10, attack: 0.001, pan: pan });
      noise({ type: 'bandpass', f0: 1150 * r, f1: 320, dur: 0.07, vol: 0.30, q: 0.9, attack: 0.001, pan: pan });
      tone({ type: 'square', f0: 242 * r, f1: 96, dur: 0.05, vol: 0.085, slide: 0.04, attack: 0.001, pan: pan });
      tone({ type: 'triangle', f0: 165 * r, f1: 58, dur: 0.095, vol: 0.23, slide: 0.075, attack: 0.001, pan: pan });
      tone({ type: 'sine', f0: 92 * r, f1: 48, dur: 0.11, vol: 0.15, slide: 0.08, attack: 0.001, pan: pan });
      noise({ type: 'lowpass', f0: 820, f1: 200, dur: 0.12, vol: 0.08, delay: 0.02, pan: pan });
      if (Math.random() < 0.3) noise({ type: 'bandpass', f0: 2500 * r, f1: 900, dur: 0.055, vol: 0.085, q: 1.4, delay: 0.02, pan: -pan });
    },
    kill() {
      // il bandito stramazza: tonfo sordo, polvere e speroni che tintinnano
      const r = 0.9 + Math.random() * 0.2, pan = (Math.random() * 2 - 1) * 0.2;
      noise({ type: 'lowpass', f0: 900 * r, f1: 110, dur: 0.24, vol: 0.36, attack: 0.002, pan: pan });
      tone({ type: 'sine', f0: 115 * r, f1: 38, dur: 0.24, vol: 0.34, slide: 0.19, attack: 0.001, pan: pan });
      tone({ type: 'triangle', f0: 190 * r, f1: 66, dur: 0.13, vol: 0.16, slide: 0.1, attack: 0.001, pan: pan });
      noise({ type: 'bandpass', f0: 1250 * r, f1: 420, dur: 0.18, vol: 0.10, q: 0.8, attack: 0.002, pan: pan });
      if (Math.random() < 0.75) {
        // speroni: piccoli tintinnii in ritardo
        const sp = 0.11 + Math.random() * 0.05, sr = 0.9 + Math.random() * 0.25;
        tone({ type: 'triangle', f0: 2450 * sr, f1: 2280 * sr, dur: 0.07, vol: 0.045, slide: 0.05, delay: sp, pan: pan + 0.15 });
        noise({ type: 'highpass', f0: 5200, dur: 0.022, vol: 0.035, delay: sp + 0.01, pan: pan });
        tone({ type: 'sine', f0: 3320 * sr, f1: 3120 * sr, dur: 0.09, vol: 0.035, slide: 0.06, delay: sp + 0.045, pan: pan - 0.1 });
        if (Math.random() < 0.5) tone({ type: 'triangle', f0: 2780 * sr, dur: 0.055, vol: 0.03, delay: sp + 0.1, pan: pan + 0.2 });
      }
      if (Math.random() < 0.35) tone({ type: 'triangle', f0: 310 * r, f1: 132, dur: 0.075, vol: 0.05, delay: 0.06, pan: pan });
    },
    hurt() {
      // il giocatore incassa: pugno sordo, schiocco e trascinamento basso
      const r = 0.94 + Math.random() * 0.12;
      tone({ type: 'sawtooth', f0: 170 * r, f1: 52, dur: 0.22, vol: 0.24, slide: 0.16, attack: 0.002 });
      tone({ type: 'triangle', f0: 98 * r, f1: 50, dur: 0.2, vol: 0.26, slide: 0.15, attack: 0.002 });
      noise({ type: 'lowpass', f0: 1200 * r, f1: 140, dur: 0.18, vol: 0.30, attack: 0.001 });
      noise({ type: 'bandpass', f0: 1900 * r, f1: 600, dur: 0.06, vol: 0.11, q: 1.1, attack: 0.001 });
      tone({ type: 'square', f0: 330 * r, f1: 120, dur: 0.07, vol: 0.055, slide: 0.05, attack: 0.001, delay: 0.015 });
    },
    playerDie() {
      tone({ type: 'triangle', f0: 440, dur: 0.26, vol: 0.26 });
      tone({ type: 'triangle', f0: 392, dur: 0.26, vol: 0.26, delay: 0.24 });
      tone({ type: 'triangle', f0: 329.6, dur: 0.28, vol: 0.26, delay: 0.48 });
      tone({ type: 'triangle', f0: 293.7, dur: 0.6, vol: 0.28, delay: 0.74 });
      tone({ type: 'sine', f0: 70, f1: 34, dur: 0.7, vol: 0.6 });
      noise({ type: 'lowpass', f0: 900, f1: 120, dur: 0.5, vol: 0.45 });
    },
    impact() {
      // proiettile su muro/legno: thwack polveroso, a volte con fischio di rimbalzo
      const r = 0.85 + Math.random() * 0.3, pan = (Math.random() * 2 - 1) * 0.24;
      noise({ type: 'bandpass', f0: 1700 * r, f1: 520, dur: 0.045, vol: 0.17, q: 1.2, attack: 0.001, pan: pan });
      noise({ type: 'lowpass', f0: 760 * r, f1: 180, dur: 0.07, vol: 0.12, attack: 0.001, pan: pan });
      tone({ type: 'square', f0: 430 * r, f1: 170, dur: 0.03, vol: 0.045, slide: 0.022, attack: 0.001, pan: pan });
      if (Math.random() < 0.3) noise({ type: 'highpass', f0: 3600, dur: 0.022, vol: 0.05, delay: 0.012, pan: -pan });
      if (Math.random() < 0.24) {
        // rimbalzo: fischio che scende e si spegne lontano
        const f = 2500 + Math.random() * 900;
        const rp = pan * 0.7 + (Math.random() * 2 - 1) * 0.3;
        tone({ type: 'sine', f0: f, f1: f * 0.42, dur: 0.24, vol: 0.075, slide: 0.2, delay: 0.02, pan: rp });
        tone({ type: 'triangle', f0: f * 1.5, f1: f * 0.62, dur: 0.16, vol: 0.03, slide: 0.14, delay: 0.02, pan: rp });
      }
    },
    slash() {
      // fendente: soffio rapido e stridio d'acciaio
      const r = 0.9 + Math.random() * 0.2, pan = (Math.random() * 2 - 1) * 0.2;
      noise({ type: 'bandpass', f0: 1450 * r, f1: 3300, dur: 0.085, vol: 0.20, q: 1.6, attack: 0.01, pan: pan });
      noise({ type: 'bandpass', f0: 2500 * r, f1: 480, dur: 0.13, vol: 0.17, q: 1.3, attack: 0.03, delay: 0.02, pan: pan });
      noise({ type: 'highpass', f0: 3200 * r, f1: 5200, dur: 0.055, vol: 0.055, delay: 0.035, pan: -pan });
      tone({ type: 'triangle', f0: 2550 * r, f1: 1950 * r, dur: 0.09, vol: 0.028, slide: 0.07, delay: 0.05, pan: pan });
    },
    windup() {
      tone({ type: 'triangle', f0: 1900, f1: 2500, dur: 0.1, vol: 0.07 });
      noise({ type: 'highpass', f0: 4000, dur: 0.05, vol: 0.1 });
    },
    aim() {
      tone({ type: 'square', f0: 620, f1: 900, dur: 0.055, vol: 0.045 });
    },
    locked() {
      tone({ type: 'sine', f0: 96, f1: 50, dur: 0.13, vol: 0.3 });
      noise({ type: 'lowpass', f0: 320, dur: 0.09, vol: 0.22 });
    },
    reloadStart() {
      // si apre il tamburo: click secco, perno e breve cigolio
      noise({ type: 'bandpass', f0: 2100, dur: 0.02, vol: 0.22, q: 2.2, attack: 0.001 });
      tone({ type: 'square', f0: 540, f1: 310, dur: 0.028, vol: 0.055, slide: 0.02, attack: 0.001 });
      noise({ type: 'bandpass', f0: 1500, dur: 0.018, vol: 0.13, q: 2.0, delay: 0.048 });
      tone({ type: 'triangle', f0: 1300, f1: 760, dur: 0.07, vol: 0.035, slide: 0.055, delay: 0.05 });
      noise({ type: 'bandpass', f0: 900, f1: 1400, dur: 0.08, vol: 0.05, q: 1.4, delay: 0.085 });
    },
    eject() {
      // bossoli espulsi: tintinnii metallici brevi con rimbalzo, sparsi in stereo
      const r = 0.94 + Math.random() * 0.12, pan = (Math.random() * 2 - 1) * 0.22;
      tone({ type: 'triangle', f0: 1850 * r, f1: 2380 * r, dur: 0.05, vol: 0.055, slide: 0.035, attack: 0.001, pan: pan });
      noise({ type: 'highpass', f0: 4200, dur: 0.02, vol: 0.07, pan: pan });
      tone({ type: 'triangle', f0: 2140 * r, f1: 1680 * r, dur: 0.05, vol: 0.045, slide: 0.04, attack: 0.001, delay: 0.068, pan: -pan * 0.7 });
      noise({ type: 'highpass', f0: 4600, dur: 0.016, vol: 0.05, delay: 0.068, pan: -pan * 0.7 });
      tone({ type: 'sine', f0: 2680 * r, dur: 0.035, vol: 0.025, delay: 0.118, pan: pan * 0.5 });
      noise({ type: 'bandpass', f0: 3100, dur: 0.016, vol: 0.028, q: 2.4, delay: 0.118, pan: pan * 0.5 });
    },
    reloadDone() {
      // tamburo che gira a scatti e si chiude: crepitio breve e pulito
      for (let i = 0; i < 4; i++) {
        const d = 0.02 + i * 0.04;
        noise({ type: 'bandpass', f0: 2300 + (i % 2) * 400, dur: 0.014, vol: 0.11 + i * 0.012, q: 2.4, delay: d });
        tone({ type: 'square', f0: 860 + i * 50, f1: 600, dur: 0.016, vol: 0.032, slide: 0.012, delay: d });
        tone({ type: 'triangle', f0: 1500 + i * 90, dur: 0.02, vol: 0.022, delay: d + 0.004 });
      }
      noise({ type: 'bandpass', f0: 1700, dur: 0.032, vol: 0.22, q: 2.0, delay: 0.19 });
      tone({ type: 'square', f0: 380, f1: 215, dur: 0.045, vol: 0.065, slide: 0.03, delay: 0.19 });
      noise({ type: 'bandpass', f0: 2500, dur: 0.02, vol: 0.11, q: 2.4, delay: 0.205 });
    },
    cock() {
      // cane armato: scatto, rotella e blocco metallico
      noise({ type: 'bandpass', f0: 2700, dur: 0.016, vol: 0.18, q: 2.6, attack: 0.001 });
      tone({ type: 'square', f0: 700, f1: 520, dur: 0.022, vol: 0.045, slide: 0.016, attack: 0.001 });
      noise({ type: 'bandpass', f0: 1700, dur: 0.014, vol: 0.09, q: 2.2, delay: 0.03 });
      noise({ type: 'bandpass', f0: 2300, dur: 0.018, vol: 0.20, q: 2.4, delay: 0.065 });
      tone({ type: 'triangle', f0: 480, f1: 320, dur: 0.032, vol: 0.055, slide: 0.024, delay: 0.065 });
      tone({ type: 'triangle', f0: 1320, f1: 1100, dur: 0.04, vol: 0.022, delay: 0.068 });
    },
    ammo() {
      // munizioni: breve plettrata western + tintinnio di proiettili
      const t = now();
      playTwang(55, t + 0.004, 0.10, 0.2, sfxBus);
      tone({ type: 'triangle', f0: 880, dur: 0.09, vol: 0.2 });
      tone({ type: 'triangle', f0: 1318.5, dur: 0.22, vol: 0.22, delay: 0.07 });
      noise({ type: 'highpass', f0: 5200, dur: 0.05, vol: 0.12, delay: 0.03 });
    },
    recover() {
      const t = now();
      tone({ type: 'triangle', f0: 659.25, dur: 0.1, vol: 0.16 });
      tone({ type: 'sine', f0: 987.77, dur: 0.24, vol: 0.14, delay: 0.08 });
      playTwang(52, t + 0.05, 0.075, 0.25, sfxBus);
    },
    pause() {
      tone({ type: 'triangle', f0: 440, f1: 220, dur: 0.11, vol: 0.09, slide: 0.1 });
      noise({ type: 'bandpass', f0: 1900, f1: 900, dur: 0.025, vol: 0.07, q: 2.2 });
    },
    unpause() {
      tone({ type: 'triangle', f0: 293.7, f1: 587.3, dur: 0.14, vol: 0.09, slide: 0.12 });
      noise({ type: 'bandpass', f0: 1000, f1: 2300, dur: 0.035, vol: 0.06, q: 1.7, delay: 0.025 });
    },
    switchW() {
      // fondina e catena: due tocchi di cuoio e metallo
      noise({ type: 'bandpass', f0: 1500, dur: 0.025, vol: 0.32, q: 1.5 });
      noise({ type: 'bandpass', f0: 1000, dur: 0.03, vol: 0.26, q: 1.3, delay: 0.06 });
      tone({ type: 'triangle', f0: 300, f1: 210, dur: 0.04, vol: 0.08, delay: 0.06 });
    },
    empty() {
      // arma a secco / tamburo vuoto: tocco metallico discreto
      noise({ type: 'bandpass', f0: 2400, dur: 0.018, vol: 0.2, q: 2.2 });
      tone({ type: 'square', f0: 700, f1: 480, dur: 0.025, vol: 0.045 });
    },
    chestOpen() {
      const t = now();
      tone({ type: 'sawtooth', f0: 140, f1: 240, dur: 0.28, vol: 0.12, attack: 0.04 });
      noise({ type: 'bandpass', f0: 800, f1: 1500, dur: 0.24, vol: 0.16, q: 2 });
      tone({ type: 'triangle', f0: 659.25, dur: 0.18, vol: 0.2, delay: 0.22 });
      tone({ type: 'triangle', f0: 880, dur: 0.2, vol: 0.2, delay: 0.32 });
      tone({ type: 'triangle', f0: 1318.5, dur: 0.42, vol: 0.22, delay: 0.42 });
      tone({ type: 'sine', f0: 2637, dur: 0.3, vol: 0.06, delay: 0.44 });
      playTwang(52, t + 0.22, 0.12, 0.42, sfxBus);
      playTwang(64, t + 0.42, 0.11, 0.46, sfxBus);
    },
    itemGet() {
      const t = now();
      playTwang(52, t + 0.004, 0.13, 0.26, sfxBus);
      tone({ type: 'triangle', f0: 523.25, dur: 0.14, vol: 0.22 });
      tone({ type: 'triangle', f0: 659.25, dur: 0.14, vol: 0.22, delay: 0.09 });
      tone({ type: 'triangle', f0: 783.99, dur: 0.14, vol: 0.22, delay: 0.18 });
      tone({ type: 'triangle', f0: 1046.5, dur: 0.42, vol: 0.24, delay: 0.27 });
      tone({ type: 'sine', f0: 2093, dur: 0.3, vol: 0.07, delay: 0.3 });
      playTwang(64, t + 0.27, 0.1, 0.38, sfxBus);
    },
    secretOpen() {
      noise({ type: 'lowpass', f0: 520, f1: 90, dur: 0.5, vol: 0.8 });
      noise({ type: 'bandpass', f0: 1400, f1: 300, dur: 0.4, vol: 0.3 });
      tone({ type: 'sine', f0: 72, f1: 34, dur: 0.5, vol: 0.5 });
    },
    bombThrow() {
      noise({ type: 'bandpass', f0: 600, f1: 1700, dur: 0.2, vol: 0.24, q: 1.0, attack: 0.03 });
    },
    explosion() {
      // esplosione: schianto, fuoco che si allarga, sub profondo e detriti
      const r = 0.9 + Math.random() * 0.2, pan = (Math.random() * 2 - 1) * 0.12;
      noise({ type: 'highpass', f0: 2600 * r, f1: 900, dur: 0.05, vol: 0.30, attack: 0.001, pan: pan });
      noise({ type: 'bandpass', f0: 1500 * r, f1: 260, dur: 0.2, vol: 0.42, q: 0.65, attack: 0.001, pan: pan });
      noise({ type: 'lowpass', f0: 780 * r, f1: 60, dur: 0.48, vol: 0.5, attack: 0.002, pan: pan });
      noise({ type: 'lowpass', f0: 300, f1: 70, dur: 0.6, vol: 0.2, attack: 0.05, delay: 0.09 });
      tone({ type: 'sine', f0: 102 * r, f1: 27, dur: 0.36, vol: 0.42, slide: 0.28, attack: 0.001, pan: pan });
      tone({ type: 'square', f0: 74 * r, f1: 32, dur: 0.16, vol: 0.10, slide: 0.11, attack: 0.001, pan: pan });
      tone({ type: 'sawtooth', f0: 90, f1: 38, dur: 0.22, vol: 0.07, slide: 0.17, delay: 0.02 });
      for (let i = 0; i < 3; i++) noise({ type: 'bandpass', f0: 1600 + Math.random() * 1400, f1: 480, dur: 0.06, vol: 0.05, q: 1.6, delay: 0.14 + i * 0.055 + Math.random() * 0.02, pan: (Math.random() * 2 - 1) * 0.4 });
    },
    charge() {
      tone({ type: 'sawtooth', f0: 70, f1: 122, dur: 0.5, vol: 0.2, attack: 0.06 });
      noise({ type: 'lowpass', f0: 240, f1: 120, dur: 0.55, vol: 0.42, attack: 0.05 });
    },
    slam() {
      // schianto a terra: tonfo profondo, polvere e vibrazione
      noise({ type: 'lowpass', f0: 680, f1: 70, dur: 0.36, vol: 0.62, attack: 0.002 });
      noise({ type: 'bandpass', f0: 1300, f1: 320, dur: 0.12, vol: 0.2, q: 0.8, attack: 0.001 });
      tone({ type: 'sine', f0: 116, f1: 36, dur: 0.34, vol: 0.55, slide: 0.26, attack: 0.001 });
      tone({ type: 'triangle', f0: 178, f1: 52, dur: 0.14, vol: 0.2, slide: 0.1, attack: 0.001 });
      tone({ type: 'square', f0: 78, f1: 38, dur: 0.1, vol: 0.07, slide: 0.07, attack: 0.001 });
    },
    bark() {
      tone({ type: 'square', f0: 420, f1: 260, dur: 0.07, vol: 0.09 });
      noise({ type: 'bandpass', f0: 1200, f1: 700, dur: 0.07, vol: 0.18 });
      tone({ type: 'square', f0: 480, f1: 300, dur: 0.06, vol: 0.08, delay: 0.1 });
      noise({ type: 'bandpass', f0: 1300, f1: 800, dur: 0.06, vol: 0.15, delay: 0.1 });
    },
    knock() {
      tone({ type: 'triangle', f0: 150, f1: 70, dur: 0.09, vol: 0.28 });
      noise({ type: 'bandpass', f0: 700, f1: 300, dur: 0.08, vol: 0.26 });
      tone({ type: 'triangle', f0: 140, f1: 64, dur: 0.09, vol: 0.24, delay: 0.14 });
      noise({ type: 'bandpass', f0: 640, f1: 280, dur: 0.08, vol: 0.22, delay: 0.14 });
      tone({ type: 'square', f0: 240, f1: 130, dur: 0.06, vol: 0.04, delay: 0.3 });
    },
    bossRoar() {
      tone({ type: 'sawtooth', f0: 96, f1: 44, dur: 0.8, vol: 0.24, attack: 0.08 });
      tone({ type: 'square', f0: 62, f1: 40, dur: 0.8, vol: 0.12, attack: 0.08 });
      noise({ type: 'lowpass', f0: 380, f1: 110, dur: 0.8, vol: 0.28, attack: 0.08 });
    },
    phase() {
      tone({ type: 'sawtooth', f0: 120, f1: 480, dur: 0.5, vol: 0.13, attack: 0.04 });
      noise({ type: 'bandpass', f0: 300, f1: 2400, dur: 0.5, vol: 0.2, q: 0.9, attack: 0.06 });
    },
    flip() {
      noise({ type: 'bandpass', f0: 700, f1: 240, dur: 0.16, vol: 0.38, q: 0.8 });
      tone({ type: 'triangle', f0: 120, f1: 60, dur: 0.14, vol: 0.26 });
      noise({ type: 'lowpass', f0: 300, dur: 0.2, vol: 0.2, delay: 0.05 });
    },
    woodHit() {
      noise({ type: 'bandpass', f0: 1100, f1: 400, dur: 0.06, vol: 0.22 });
      tone({ type: 'square', f0: 180, f1: 110, dur: 0.05, vol: 0.07 });
    },
    breakWood() {
      noise({ type: 'bandpass', f0: 1400, f1: 300, dur: 0.22, vol: 0.36, q: 0.7 });
      noise({ type: 'lowpass', f0: 700, f1: 200, dur: 0.2, vol: 0.24, delay: 0.02 });
      tone({ type: 'square', f0: 220, f1: 90, dur: 0.1, vol: 0.08 });
    },
    glass() {
      noise({ type: 'highpass', f0: 3800, dur: 0.12, vol: 0.22 });
      tone({ type: 'sine', f0: 2400, f1: 3200, dur: 0.08, vol: 0.05 });
      tone({ type: 'sine', f0: 3100, f1: 2100, dur: 0.1, vol: 0.04, delay: 0.05 });
    },
    victory() {
      tone({ type: 'triangle', f0: 523.25, dur: 0.2, vol: 0.24 });
      tone({ type: 'triangle', f0: 659.25, dur: 0.2, vol: 0.24, delay: 0.16 });
      tone({ type: 'triangle', f0: 783.99, dur: 0.2, vol: 0.24, delay: 0.32 });
      tone({ type: 'triangle', f0: 1046.5, dur: 0.7, vol: 0.26, delay: 0.48 });
      tone({ type: 'triangle', f0: 783.99, dur: 0.24, vol: 0.2, delay: 0.9 });
      tone({ type: 'triangle', f0: 1046.5, dur: 0.9, vol: 0.26, delay: 1.12 });
      tone({ type: 'sine', f0: 130.8, dur: 1.4, vol: 0.3, delay: 0.48 });
    },
    doorOpen() {
      // tavola che salta + cardini + campanello + motivetto
      noise({ type: 'lowpass', f0: 700, f1: 180, dur: 0.2, vol: 0.5 });
      tone({ type: 'sawtooth', f0: 92, f1: 168, dur: 0.5, vol: 0.14, attack: 0.03 });
      noise({ type: 'bandpass', f0: 620, f1: 1500, dur: 0.46, vol: 0.16, q: 3 });
      tone({ type: 'sine', f0: 659, dur: 1.1, vol: 0.12, delay: 0.18 });
      tone({ type: 'sine', f0: 1318, dur: 0.8, vol: 0.06, delay: 0.18 });
      tone({ type: 'sine', f0: 1640, dur: 0.6, vol: 0.035, delay: 0.18 });
      tone({ type: 'triangle', f0: 523.25, dur: 0.2, vol: 0.2, delay: 0.3 });
      tone({ type: 'triangle', f0: 659.25, dur: 0.2, vol: 0.2, delay: 0.42 });
      tone({ type: 'triangle', f0: 783.99, dur: 0.42, vol: 0.22, delay: 0.54 });
      tone({ type: 'sine', f0: 1046.5, dur: 0.3, vol: 0.08, delay: 0.56 });
    },
    newRoom() {
      noise({ type: 'bandpass', f0: 280, f1: 1500, dur: 0.36, vol: 0.32, q: 0.8, attack: 0.04 });
      tone({ type: 'sine', f0: 82, f1: 48, dur: 0.3, vol: 0.3 });
    },
    gameover() {
      tone({ type: 'triangle', f0: 440, dur: 0.3, vol: 0.2, delay: 0.1 });
      tone({ type: 'triangle', f0: 349.2, dur: 0.3, vol: 0.2, delay: 0.36 });
      tone({ type: 'triangle', f0: 293.7, dur: 0.3, vol: 0.2, delay: 0.62 });
      tone({ type: 'triangle', f0: 220, dur: 0.8, vol: 0.22, delay: 0.88 });
      tone({ type: 'sine', f0: 65, f1: 30, dur: 0.9, vol: 0.5, delay: 0.85 });
    },
    synergy() {
      // potenziamento raro / sinergia: plettrata twang + scintillio ascendente
      const t = now();
      playTwang(52, t + 0.004, 0.13, 0.32, sfxBus);
      tone({ type: 'triangle', f0: 659.25, dur: 0.12, vol: 0.2 });
      tone({ type: 'triangle', f0: 783.99, dur: 0.12, vol: 0.2, delay: 0.07 });
      tone({ type: 'triangle', f0: 987.77, dur: 0.14, vol: 0.22, delay: 0.14 });
      tone({ type: 'triangle', f0: 1318.5, dur: 0.5, vol: 0.24, delay: 0.21 });
      tone({ type: 'sine', f0: 1975.5, dur: 0.38, vol: 0.08, delay: 0.25 });
      tone({ type: 'sine', f0: 2637, dur: 0.3, vol: 0.05, delay: 0.3 });
      noise({ type: 'highpass', f0: 5200, dur: 0.22, vol: 0.07, delay: 0.18 });
      playTwang(59, t + 0.21, 0.105, 0.42, sfxBus);
    },
    heal() {
      // cura: plettrata morbida e note calde
      const t = now();
      playTwang(57, t + 0.004, 0.075, 0.24, sfxBus);
      tone({ type: 'sine', f0: 523.25, dur: 0.16, vol: 0.18 });
      tone({ type: 'triangle', f0: 659.25, dur: 0.2, vol: 0.18, delay: 0.1 });
      tone({ type: 'triangle', f0: 783.99, dur: 0.34, vol: 0.2, delay: 0.2 });
      tone({ type: 'sine', f0: 1046.5, dur: 0.42, vol: 0.12, delay: 0.24 });
    },
    eliteSpawn() {
      // avvistato un ricercato: corno basso e rullata
      tone({ type: 'sawtooth', f0: 98, f1: 82, dur: 0.42, vol: 0.18, attack: 0.04 });
      tone({ type: 'square', f0: 147, f1: 123.5, dur: 0.38, vol: 0.09, attack: 0.04, delay: 0.02 });
      noise({ type: 'lowpass', f0: 520, f1: 180, dur: 0.46, vol: 0.24, attack: 0.05 });
      noise({ type: 'bandpass', f0: 1800, f1: 700, dur: 0.18, vol: 0.12, q: 1.0, delay: 0.32 });
    },
    eliteDown() {
      // ricercato abbattuto: fanfara breve, plettrata e moneta
      const t = now();
      playTwang(52, t + 0.1, 0.15, 0.36, sfxBus);
      tone({ type: 'square', f0: 523.25, dur: 0.09, vol: 0.13 });
      tone({ type: 'square', f0: 659.25, dur: 0.09, vol: 0.13, delay: 0.08 });
      tone({ type: 'square', f0: 783.99, dur: 0.1, vol: 0.14, delay: 0.16 });
      tone({ type: 'triangle', f0: 1046.5, dur: 0.44, vol: 0.22, delay: 0.24 });
      tone({ type: 'sine', f0: 2637, dur: 0.26, vol: 0.08, delay: 0.26 });
      noise({ type: 'highpass', f0: 5600, dur: 0.16, vol: 0.08, delay: 0.12 });
    },
    shockwave() {
      // onda di spinta (riflessi / schivata perfetta)
      noise({ type: 'bandpass', f0: 420, f1: 2400, dur: 0.22, vol: 0.3, q: 0.9, attack: 0.015 });
      noise({ type: 'bandpass', f0: 2400, f1: 380, dur: 0.2, vol: 0.22, q: 1.0, delay: 0.06 });
      tone({ type: 'sine', f0: 150, f1: 54, dur: 0.22, vol: 0.26 });
    },
    frenzy() {
      // frenesia: ringhio rapido in salita
      tone({ type: 'sawtooth', f0: 170, f1: 420, dur: 0.16, vol: 0.11, slide: 0.13, attack: 0.01 });
      noise({ type: 'bandpass', f0: 900, f1: 2600, dur: 0.16, vol: 0.16, q: 1.2, attack: 0.01 });
      tone({ type: 'triangle', f0: 587.33, dur: 0.1, vol: 0.1, delay: 0.06 });
    },
    trap() {
      // trappola / meccanismo a scatto
      noise({ type: 'bandpass', f0: 2600, dur: 0.02, vol: 0.24, q: 2.6 });
      tone({ type: 'square', f0: 760, f1: 220, dur: 0.06, vol: 0.09 });
      noise({ type: 'highpass', f0: 3600, f1: 1400, dur: 0.14, vol: 0.14, delay: 0.02 });
      tone({ type: 'triangle', f0: 130, f1: 60, dur: 0.12, vol: 0.2 });
    },
    howl() {
      // ululato del lupo
      tone({ type: 'sine', f0: 330, f1: 470, dur: 0.32, vol: 0.14, slide: 0.22, attack: 0.06 });
      tone({ type: 'triangle', f0: 340, f1: 445, dur: 0.42, vol: 0.1, slide: 0.28, attack: 0.07, delay: 0.05 });
      noise({ type: 'bandpass', f0: 700, f1: 500, dur: 0.4, vol: 0.06, q: 2.0, attack: 0.08 });
    },
    gamble() {
      // forziere incerto: click, tensione, poi esito
      noise({ type: 'bandpass', f0: 2200, dur: 0.02, vol: 0.2, q: 2.4 });
      tone({ type: 'triangle', f0: 293.7, dur: 0.14, vol: 0.13, delay: 0.05 });
      tone({ type: 'triangle', f0: 349.2, dur: 0.16, vol: 0.14, delay: 0.18 });
      tone({ type: 'sawtooth', f0: 146.8, dur: 0.24, vol: 0.07, delay: 0.1, attack: 0.03 });
    },
    clank() {
      // scudo che para un proiettile: colpo secco e risonanza metallica
      const r = 0.9 + Math.random() * 0.2, pan = (Math.random() * 2 - 1) * 0.16;
      noise({ type: 'highpass', f0: 3600 * r, f1: 1500, dur: 0.075, vol: 0.20, attack: 0.001, pan: pan });
      noise({ type: 'bandpass', f0: 2300 * r, f1: 1300, dur: 0.06, vol: 0.12, q: 1.6, attack: 0.001, pan: pan });
      tone({ type: 'square', f0: 520 * r, f1: 290, dur: 0.06, vol: 0.12, slide: 0.045, attack: 0.001, pan: pan });
      tone({ type: 'triangle', f0: 1180 * r, f1: 1160 * r, dur: 0.22, vol: 0.095, slide: 0.2, attack: 0.001, pan: pan });
      tone({ type: 'triangle', f0: 1790 * r, dur: 0.16, vol: 0.05, attack: 0.001, pan: pan - 0.1 });
      tone({ type: 'sine', f0: 2630 * r, dur: 0.11, vol: 0.035, attack: 0.001, pan: pan + 0.1 });
    },
    neigh() {
      // nitrito del cavallo: due note discendenti con vibrazione
      tone({ type: 'sawtooth', f0: 640, f1: 380, dur: 0.16, vol: 0.11, slide: 0.11, attack: 0.01 });
      tone({ type: 'sawtooth', f0: 560, f1: 300, dur: 0.2, vol: 0.09, slide: 0.15, delay: 0.09, attack: 0.01 });
      noise({ type: 'bandpass', f0: 1500, f1: 700, dur: 0.2, vol: 0.08, q: 1.3, delay: 0.04 });
    },
    molotov() {
      // lancio della bottiglia infuocata: fruscio in salita
      noise({ type: 'bandpass', f0: 800, f1: 2300, dur: 0.18, vol: 0.15, q: 1.1, attack: 0.02 });
      tone({ type: 'triangle', f0: 230, f1: 430, dur: 0.15, vol: 0.08, slide: 0.1 });
    },
    ignite() {
      // il fuoco prende: soffio basso e crepitio
      noise({ type: 'lowpass', f0: 1900, f1: 280, dur: 0.42, vol: 0.26, attack: 0.01 });
      noise({ type: 'highpass', f0: 3200, f1: 1100, dur: 0.14, vol: 0.10 });
      tone({ type: 'sawtooth', f0: 140, f1: 60, dur: 0.3, vol: 0.09, slide: 0.2 });
    },
    combo() {
      // serie di uccisioni ravvicinate
      const base = 523.25 * Math.pow(2, Math.min(5, Math.random() * 2 | 0) / 12);
      tone({ type: 'triangle', f0: base, dur: 0.08, vol: 0.13 });
      tone({ type: 'triangle', f0: base * 1.5, dur: 0.14, vol: 0.14, delay: 0.05 });
      noise({ type: 'highpass', f0: 5000, dur: 0.08, vol: 0.05, delay: 0.02 });
    },
  };

  function isShotName(name) { return Object.prototype.hasOwnProperty.call(SHOT_SPECS, name); }

  // Tutto ciò che è uno sparo passa dal bank pre-renderizzato e abbassa la musica per un istante.
  // ---------------- suoni registrati ----------------
  // nome del gioco -> [campione, volume, intonazione]; senza campione resta il suono a codice
  const SAMPLE_MAP = {
    shoot: ['revolver', 1, 1], shootHeavy: ['shotgun', 1, 1], shootRifle: ['rifle', 0.72, 1.04, 0.2], shootLong: ['revolver', 1, 0.88],
    shootLever: ['rifle', 0.95, 1.1], shootTwin: ['revolver', 0.9, 1.1], shootCannon: ['shotgun', 1.05, 0.8],
    enemyShoot: ['revolver', 0.45, 0.84], tiratoreShot: ['rifle', 0.55, 0.92], sniperShot: ['rifle', 0.75, 0.86],
    dry: ['dry', 1, 1], cock: ['cock', 1, 1], reloadStart: ['reload', 1, 1], hit: ['hit', 1, 1], kill: ['death', 1, 1],
    playerDie: ['death', 1.3, 0.8], breakWood: ['wood', 1, 1], woodHit: ['wood', 0.5, 1.3], glass: ['glass', 1, 1],
    coin: ['coin', 1, 1], bark: ['bark', 1, 1], neigh: ['neigh', 1, 1], step: ['step', 1, 1],
  };
  const sampleBank = {}, sampleLast = {};
  const ENEMY_SHOTS = { enemyShoot: true, tiratoreShot: true, sniperShot: true };
  function loadSamples() {
    if (typeof SAMPLES === 'undefined' || !ctx.decodeAudioData) return;
    Object.keys(SAMPLES).forEach((id) => {
      sampleBank[id] = [];
      SAMPLES[id].forEach((b64) => {
        const bin = atob(b64), bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        ctx.decodeAudioData(bytes.buffer, (buf) => sampleBank[id].push(buf), () => {});
      });
    });
  }
  function playSample(name) {
    const m = SAMPLE_MAP[name], bank = m && sampleBank[m[0]];
    if (!bank || !bank.length) return false;
    // lo stesso campione non si accavalla: tanti colpi insieme diventavano assordanti
    const t = ctx.currentTime, shot = isShotName(name), enemy = ENEMY_SHOTS[name] === true;
    const key = m[0] + (enemy ? ':enemy' : ''); // il colpo di un nemico non deve zittire il tuo
    if (t - (sampleLast[key] || -1) < 0.05) return true;
    sampleLast[key] = t;
    if (shot && !enemy) duckMusicForShot();
    let bus = shot ? shotBus : sfxBus;
    if (enemy) {
      // i nemici suonano ovattati e lontani
      const far = ctx.createBiquadFilter();
      far.type = 'lowpass'; far.frequency.value = 1600; far.connect(bus);
      bus = far;
    }
    if (m[3]) {
      // armi a raffica: coda tagliata, cosi' i colpi restano staccati
      const cut = ctx.createGain();
      cut.gain.setValueAtTime(1, t + m[3] * 0.4);
      cut.gain.linearRampToValueAtTime(0.0001, t + m[3]);
      cut.connect(bus); bus = cut;
    }
    playShotLayer(bank[(Math.random() * bank.length) | 0], t, m[1], m[2] * (0.96 + Math.random() * 0.08), 0, bus);
    // corpo basso sotto il tuo colpo
    if (shot && !enemy) tone({ type: 'sine', f0: 150 * m[2], f1: 52, dur: 0.11, vol: (m[3] ? 0.1 : 0.22) * m[1], slide: 0.08, attack: 0.004, bus: shotBus });
    return true;
  }

  function play(name) {
    if (!ready || !ctx || muted) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'resume' } });
    } }
    try {
      if (playSample(name)) return;
      if (isShotName(name)) { duckMusicForShot(); playShotVoice(name); return; }
      const fn = SOUNDS[name];
      if (fn) fn();
    } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'play', sound: name } });
    }
  }

  function duckMusicForShot() {
    if (!ctx || !musicBus) return;
    try {
      const t = now(), base = moodCfg().music, gain = musicBus.gain;
      gain.cancelScheduledValues(t);
      gain.setTargetAtTime(base * 0.58, t, 0.006);
      gain.setTargetAtTime(base, t + 0.08, 0.055);
    } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'duckMusicForShot' } });
    }
  }
  function playShot(name) {
    if (!ready || !ctx || muted) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'resume' } });
    } }
    try {
      if (playSample(name)) return;
      duckMusicForShot();
      if (isShotName(name)) { playShotVoice(name); return; }
      const fn = SOUNDS[name];
      if (fn) fn();
    } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'playShot', sound: name } });
    }
  }

  function applyGain() {
    if (!master || !ctx) return;
    try { master.gain.setTargetAtTime(muted ? 0 : volume, now(), 0.02); } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'applyGain' } });
    }
  }
  function toggleMute() {
    muted = !muted;
    applyGain();
    return muted;
  }
  // volume da 0.1 a 1.0 a passi di 0.1; regolare il volume toglie il muto
  function setVolume(v) {
    volume = Math.round(clamp01(v) * 10) / 10;
    if (volume < 0.1) volume = 0.1;
    if (muted) muted = false;
    applyGain();
    return { volume, muted };
  }
  function changeVolume(delta) { return setVolume(volume + delta); }
  function clamp01(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  return {
    init, play, playShot, setWind, setMusicMood, updateTrack, toggleMute, setVolume, changeVolume,
    isMuted: () => muted, getVolume: () => volume, isReady: () => ready,
    audioInfo: () => {
      let samples = 0, bank = 0;
      for (const k in shotBank) { bank++; samples += shotBank[k].length; }
      return { ready: ready, state: ctx ? ctx.state : 'none', music: !!musicTimer, samples: samples, bank: bank };
    },
  };
})();
