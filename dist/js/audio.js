'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - audio.js
   Audio WebAudio, in stile pixel/chiptune.
   - spari, colpi, passi, monete e animali: registrazioni (js/samples.js)
   - effetti: ricarica tamburo, bossoli, cane, impatti con rimbalzi, schivata...
   - ambiente: vento a più strati (rombo, raffiche, fischio)
   - musica: western da film in stile pixel (twang, galoppo, fischio)
   ============================================================ */
const Sfx = (function () {
  let ctx = null, comp = null, master = null, sfxBus = null, shotBus = null, musicBus = null, percBus = null;
  let mTone = null, mDelay = null, mWet = null;
  let noiseBuf = null;
  let ready = false, muted = false, volume = 0.7;
  let away = false; // finestra senza focus: tutto tace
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
  function setAway(v) {
    away = v;
    if (track && v && !track.paused) track.pause();
    if (!ctx) return;
    const p = v ? ctx.suspend() : ctx.resume();
    if (p && p.catch) p.catch(function () {});
  }
  function init() {
    away = false;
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

  // ---------------- riproduzione di un buffer ----------------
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
    if (away) return;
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
  // Spari, colpi, animali e passi non stanno qui: sono registrazioni (SAMPLE_MAP).
  const SOUNDS = {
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
    hurt() {
      // il giocatore incassa: pugno sordo, schiocco e trascinamento basso
      const r = 0.94 + Math.random() * 0.12;
      tone({ type: 'sawtooth', f0: 170 * r, f1: 52, dur: 0.22, vol: 0.24, slide: 0.16, attack: 0.002 });
      tone({ type: 'triangle', f0: 98 * r, f1: 50, dur: 0.2, vol: 0.26, slide: 0.15, attack: 0.002 });
      noise({ type: 'lowpass', f0: 1200 * r, f1: 140, dur: 0.18, vol: 0.30, attack: 0.001 });
      noise({ type: 'bandpass', f0: 1900 * r, f1: 600, dur: 0.06, vol: 0.11, q: 1.1, attack: 0.001 });
      tone({ type: 'square', f0: 330 * r, f1: 120, dur: 0.07, vol: 0.055, slide: 0.05, attack: 0.001, delay: 0.015 });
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
    zap() {
      // scossa del telegrafo: schiocco secco e ronzio che cade
      const r = 0.9 + Math.random() * 0.25;
      noise({ type: 'highpass', f0: 5200 * r, f1: 2400, dur: 0.07, vol: 0.12, attack: 0.001 });
      tone({ type: 'sawtooth', f0: 1500 * r, f1: 190, dur: 0.1, vol: 0.05, slide: 0.08, attack: 0.001 });
      tone({ type: 'square', f0: 110 * r, dur: 0.09, vol: 0.04, attack: 0.002 });
    },
    whistle() {
      // fischio a vapore: tre note insieme che salgono e calano, poi un secondo fischio piu' lungo
      [[0, 0.24], [0.32, 0.62]].forEach(function (b) {
        [587, 740, 880].forEach(function (f, i) { tone({ type: i ? 'triangle' : 'sawtooth', f0: f * 0.93, f1: f, slide: 0.07, dur: b[1], vol: i ? 0.09 : 0.035, delay: b[0], attack: 0.03 }); });
        noise({ type: 'bandpass', f0: 2600, f1: 2100, q: 0.7, dur: b[1], vol: 0.09, delay: b[0], attack: 0.03 });
      });
    },
    train() {
      // passaggio del treno: rombo e colpi delle ruote che accelerano
      noise({ type: 'lowpass', f0: 420, f1: 130, dur: 1.5, vol: 0.4, attack: 0.12 });
      for (let i = 0; i < 11; i++) {
        noise({ type: 'bandpass', f0: 900, f1: 380, q: 1.2, dur: 0.07, vol: 0.2, delay: 0.04 + i * 0.13, attack: 0.002 });
        tone({ type: 'sine', f0: 96, f1: 46, dur: 0.09, vol: 0.2, delay: 0.04 + i * 0.13, attack: 0.002 });
      }
    },
    clock() {
      // quattro ticchettii che rallentano, sopra una nota che scende
      [0, 0.13, 0.31, 0.56].forEach(function (d, i) { tone({ type: 'square', f0: i % 2 ? 1500 : 2050, dur: 0.03, vol: 0.09, delay: d, attack: 0.001 }); noise({ type: 'highpass', f0: 5000, dur: 0.02, vol: 0.08, delay: d, attack: 0.001 }); });
      tone({ type: 'sine', f0: 520, f1: 130, slide: 0.6, dur: 0.7, vol: 0.12, attack: 0.01 });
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
  function isShotName(name) { return ENEMY_SHOTS[name] === true || /^shoot/.test(name); }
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
    if (!ready || !ctx || muted || away) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'resume' } });
    } }
    try {
      if (playSample(name)) return;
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
    if (!ready || !ctx || muted || away) return;
    if (ctx.state === 'suspended') { try { ctx.resume(); } catch (e) {
      ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.AUDIO, severity: ErrorHandler.SEVERITY.LOW, extra: { operation: 'resume' } });
    } }
    try {
      if (playSample(name)) return;
      duckMusicForShot();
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
    init, setAway, play, playShot, setWind, setMusicMood, updateTrack, toggleMute, setVolume, changeVolume,
    isMuted: () => muted, getVolume: () => volume, isReady: () => ready,
    audioInfo: () => {
      return { ready: ready, state: ctx ? ctx.state : 'none', music: !!musicTimer };
    },
  };
})();
