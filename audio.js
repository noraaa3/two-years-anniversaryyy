window.SND = (() => {
  let ctx, master, sfxBus, musBus, noiseBuf, muted = false, song = null, timer = null, nextT = 0, step = 0;
  const mf = m => 440 * Math.pow(2, (m - 69) / 12);
  function init() {
    unlock();
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = muted ? 0 : 0.9; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.75; sfxBus.connect(master);
    musBus = ctx.createGain(); musBus.gain.value = 0.13; musBus.connect(master);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    if (song) startSong(song);
  }
  let unlocked = false;
  function unlock() { if (unlocked || !BG.el.full) return; unlocked = true; const a = BG.el.full; a.muted = true; const p = a.play(); if (p && p.then) p.then(() => { a.pause(); a.muted = muted; try { a.currentTime = 0; } catch (e) {} }).catch(() => {}); }
  function tone(o) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (o.delay || 0), dur = o.dur || 0.1;
    const osc = ctx.createOscillator(), g = ctx.createGain();
    osc.type = o.type || 'square';
    osc.frequency.setValueAtTime(o.f, t0);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(1, o.f2), t0 + dur);
    const v = o.vol == null ? 0.3 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g); g.connect(o.bus || sfxBus);
    osc.start(t0); osc.stop(t0 + dur + 0.02);
  }
  function noise(o) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (o.delay || 0), dur = o.dur || 0.1;
    const s = ctx.createBufferSource(); s.buffer = noiseBuf; s.loop = true;
    const f = ctx.createBiquadFilter(); f.type = o.type || 'bandpass';
    f.frequency.setValueAtTime(o.f || 1000, t0);
    if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t0 + dur);
    f.Q.value = o.q || 1;
    const g = ctx.createGain(); const v = o.vol == null ? 0.4 : o.vol;
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(v, t0 + (o.att || 0.005));
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(o.bus || sfxBus);
    s.start(t0, Math.random()); s.stop(t0 + dur + 0.02);
  }
  const S = {
    init,
    get muted() { return muted; },
    move() { tone({ f: 660, dur: 0.04, vol: 0.18 }); },
    select() { tone({ f: 523, dur: 0.07, vol: 0.22 }); tone({ f: 784, dur: 0.12, vol: 0.22, delay: 0.07 }); },
    back() { tone({ f: 440, f2: 220, dur: 0.1, vol: 0.2 }); },
    jump() { tone({ f: 300, f2: 700, dur: 0.12, type: 'sine', vol: 0.25 }); },
    land() { noise({ f: 200, dur: 0.07, vol: 0.25, type: 'lowpass' }); },
    whoosh() { noise({ f: 500, f2: 2600, dur: 0.16, q: 2, vol: 0.28 }); },
    punch() { noise({ f: 900, dur: 0.07, q: 1.5, vol: 0.3 }); tone({ f: 180, f2: 60, dur: 0.12, type: 'sine', vol: 0.5 }); },
    hit(big) {
      noise({ f: 1400, f2: 300, dur: big ? 0.2 : 0.12, vol: big ? 0.6 : 0.45, q: 0.8 });
      tone({ f: big ? 140 : 200, f2: 40, dur: big ? 0.26 : 0.16, type: 'sine', vol: 0.7 });
      tone({ f: big ? 300 : 420, f2: 90, dur: 0.1, type: 'square', vol: 0.18 });
    },
    block() { tone({ f: 880, dur: 0.1, type: 'triangle', vol: 0.3 }); tone({ f: 1320, dur: 0.08, type: 'triangle', vol: 0.2 }); noise({ f: 3000, dur: 0.04, vol: 0.2 }); },
    special() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone({ f, dur: 0.09, vol: 0.2, delay: i * 0.05 })); },
    heartPop() { tone({ f: 1200, f2: 1800, dur: 0.12, type: 'triangle', vol: 0.3 }); noise({ f: 5000, dur: 0.1, vol: 0.2, type: 'highpass' }); },
    angry() { tone({ f: 90, f2: 320, dur: 0.7, type: 'sawtooth', vol: 0.25 }); noise({ f: 300, f2: 2000, dur: 0.7, vol: 0.3, att: 0.3 }); },
    bell() { [0, 0.45].forEach(d => [[620, .3], [1540, .18], [2290, .1]].forEach(([f, v]) => tone({ f, dur: 1.1, type: 'sine', vol: v, delay: d }))); },
    beep(hi) { tone({ f: hi ? 880 : 440, dur: 0.12, vol: 0.25 }); },
    crowd(dur) { noise({ f: 700, f2: 1400, dur: dur || 1.4, q: 0.4, vol: 0.35, att: 0.5 }); },
    ko() {
      tone({ f: 120, f2: 25, dur: 1.2, type: 'sine', vol: 0.9 });
      noise({ f: 2500, f2: 200, dur: 0.9, vol: 0.6, q: 0.5 });
      S.crowd(2.2);
    },
    type() { tone({ f: 1300, dur: 0.018, vol: 0.07 }); },
    clap() { noise({ f: 1800, dur: 0.05, q: 0.7, vol: 0.4 }); },
    fanfare() { [[523, 0], [523, .12], [523, .24], [659, .36], [784, .5], [1047, .75]].forEach(([f, d]) => tone({ f, dur: d === .75 ? .6 : .12, vol: 0.22, delay: d })); S.crowd(2.5); },
    thud() { tone({ f: 100, f2: 35, dur: 0.35, type: 'sine', vol: 0.9 }); noise({ f: 400, dur: 0.15, type: 'lowpass', vol: 0.5 }); },
    fart() {
      if (!ctx) return; const t0 = ctx.currentTime;
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      o.frequency.setValueAtTime(120, t0); o.frequency.linearRampToValueAtTime(48, t0 + 0.8);
      const l = ctx.createOscillator(); l.frequency.value = 34; const lg = ctx.createGain(); lg.gain.value = 26; l.connect(lg); lg.connect(o.frequency);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.55, t0 + 0.04);
      g.gain.setValueAtTime(0.55, t0 + 0.5); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.85);
      o.connect(f); f.connect(g); g.connect(sfxBus); o.start(t0); l.start(t0); o.stop(t0 + 0.9); l.stop(t0 + 0.9);
      noise({ f: 350, dur: 0.7, q: 0.7, vol: 0.25, type: 'lowpass' });
    },
    plink(i) { const sc = [76, 79, 81, 84, 88, 91]; tone({ f: mf(sc[(i || 0) % sc.length]), dur: 0.5, type: 'sine', vol: 0.07 }); },
    curtain() { noise({ f: 300, f2: 1200, dur: 0.9, q: 0.5, vol: 0.18, att: 0.3 }); },
    music(name) {
      song = name;
      if (!name) { stopSong(); return; }
      if (BG.avail.inst) { stopSong(); bgmPlay('inst', true, 0.5, 1500); }
      else if (ctx) startSong(name);
    },
    finale() { song = null; stopSong(); if (!BG.avail.inst && ctx) startSong('menu'); },
    finalePlay() {   // letter appears: game music fades, ending of the track starts at finaleStart
      if (BG.avail.inst) bgmFade('inst', 0, 1500, true);
      if (BG.avail.full) { const a = BG.el.full; try { a.currentTime = (window.CONFIG && CONFIG.finaleStart) || 163; } catch (e) {} bgmPlay('full', false, 0.8, 2000, true); }
    },
    finaleStop() { bgmFade('full', 0, 800, true); },
    toggle() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.9; for (const k in BG.el) BG.el[k].muted = muted; return muted; },
  };

  // ---- optional real music files (put them in /audio). Falls back to the chiptune if absent.
  const BG = { el: {}, avail: {}, vol: {}, tm: {} };
  const FILES = { inst: 'audio/all-i-need.mp3', full: 'audio/all-i-need.mp3' };
  S.load = () => {
    for (const k in FILES) {
      const a = new Audio(); a.preload = 'auto'; a.src = FILES[k]; BG.el[k] = a; BG.avail[k] = false; BG.vol[k] = 0;
      a.addEventListener('canplay', () => { BG.avail[k] = true; if (k === 'inst' && song && ctx) { stopSong(); bgmPlay('inst', true, 0.5, 800); } });
      a.addEventListener('error', () => { BG.avail[k] = false; });
      a.load();
    }
  };
  function bgmSet(k, v) { BG.vol[k] = Math.max(0, Math.min(1, v)); BG.el[k].volume = BG.vol[k]; }
  function bgmFade(k, to, ms, stopAtEnd) {
    const a = BG.el[k]; if (!a) return; clearInterval(BG.tm[k]);
    const from = BG.vol[k], t0 = performance.now();
    BG.tm[k] = setInterval(() => {
      const p = Math.min(1, (performance.now() - t0) / ms); bgmSet(k, from + (to - from) * p);
      if (p >= 1) { clearInterval(BG.tm[k]); if (stopAtEnd && to === 0) a.pause(); }
    }, 40);
  }
  function bgmPlay(k, loop, vol, fadeMs, fresh) {
    const a = BG.el[k]; if (!a) return;
    a.loop = loop; a.muted = muted;
    if (!a.paused && !fresh && BG.vol[k] > 0.01) { bgmFade(k, vol, fadeMs); return; }
    if (a.paused) { bgmSet(k, 0); const p = a.play(); if (p && p.catch) p.catch(() => {}); }
    bgmFade(k, vol, fadeMs);
  }

  // ---- tiny chiptune sequencer
  const SONGS = {
    fight: {
      bpm: 156, steps: 64,
      lead: [
        76,null,72,null,69,72,76,null, 77,null,72,null,69,72,77,null, 79,null,76,null,72,76,79,null, 79,null,74,null,71,74,79,83,
        81,null,76,null,72,76,81,null, 81,null,77,null,72,77,81,null, 79,null,74,null,71,74,79,null, 76,null,71,null,68,71,76,80],
      bass: [33,29,31,28, 33,29,31,28].flatMap((r) => [r, r, r + 12, r, r, r, r + 12, r]),
      drums: true, leadType: 'square', leadVol: 0.5
    },
    menu: {
      bpm: 104, steps: 32,
      lead: [
        72,null,76,null,79,null,76,null, 69,null,72,null,76,null,72,null, 65,null,69,null,72,null,69,null, 67,null,71,null,74,null,79,null],
      bass: [48, 45, 41, 43].flatMap((r) => [r, null, null, null, r + 7, null, null, null]),
      drums: false, leadType: 'triangle', leadVol: 0.9
    }
  };
  function startSong(name) {
    stopSong(); const s = SONGS[name]; if (!s || !ctx) return;
    song = name; step = 0; nextT = ctx.currentTime + 0.1;
    timer = setInterval(() => {
      const sd = 60 / s.bpm / 2;
      while (nextT < ctx.currentTime + 0.25) {
        const i = step % s.steps, t = nextT - ctx.currentTime;
        const l = s.lead[i], b = s.bass[i];
        if (l != null) tone({ f: mf(l), dur: sd * 0.9, type: s.leadType, vol: 0.22 * s.leadVol, delay: t, bus: musBus });
        if (b != null) tone({ f: mf(b), dur: sd * 0.95, type: 'triangle', vol: 0.5, delay: t, bus: musBus });
        if (s.drums) {
          if (i % 8 === 0 || i % 8 === 4) tone({ f: 150, f2: 45, dur: 0.1, type: 'sine', vol: 0.8, delay: t, bus: musBus });
          if (i % 8 === 2 || i % 8 === 6) noise({ f: 2200, dur: 0.09, q: 0.6, vol: 0.35, delay: t, bus: musBus });
          noise({ f: 7000, dur: 0.025, type: 'highpass', vol: 0.12, delay: t, bus: musBus });
        }
        nextT += sd; step++;
      }
    }, 60);
  }
  function stopSong() { if (timer) clearInterval(timer); timer = null; }
  S.stopMusic = () => { song = null; stopSong(); bgmFade('inst', 0, 600, true); };
  return S;
})();
