/* WebAudio synth + navigator.vibrate — port of Feedback.swift / SoundEngine */
(function (global) {
  "use strict";

  const notes = [523.25, 587.33, 659.25, 783.99, 880.00, 1046.50, 1174.66, 1318.51, 1567.98, 1760.00, 2093.00];
  const SAMPLE_RATE = 44100;
  const MASTER = 0.55;

  function envelope(t, attack, decay) {
    if (t < 0) return 0;
    return Math.min(1, t / attack) * Math.exp(-t * decay);
  }
  function pluck(f, t, decay) {
    if (t < 0) return 0;
    const d = decay == null ? 9 : decay;
    const env = envelope(t, 0.005, d);
    return (Math.sin(2 * Math.PI * f * t) + 0.3 * Math.sin(4 * Math.PI * f * t) * Math.exp(-t * 12)) * env;
  }
  function render(duration, sample) {
    const frames = Math.floor(duration * SAMPLE_RATE);
    const data = new Float32Array(frames);
    for (let i = 0; i < frames; i++) {
      const v = sample(i / SAMPLE_RATE);
      data[i] = Math.max(-1, Math.min(1, v));
    }
    return data;
  }

  const buffers = {};
  function build() {
    buffers.drop = render(0.12, (t) => {
      const phase = 2 * Math.PI * (620 * t - 1400 * t * t);
      return Math.sin(phase) * envelope(t, 0.004, 35) * 0.6;
    });
    for (let level = 0; level < notes.length; level++) {
      const f = notes[level];
      buffers["merge" + level] = render(0.42, (t) => pluck(f, t) * 0.5 + pluck(f * 1.5, t - 0.07) * 0.35);
    }
    buffers.king = render(0.9, (t) => {
      const arpeggio = [1046.50, 1318.51, 1567.98, 2093.00];
      let v = 0;
      for (let i = 0; i < arpeggio.length; i++) v += pluck(arpeggio[i], t - i * 0.08) * 0.32;
      return v;
    });
    buffers.gameOver = render(1.0, (t) => {
      const melody = [783.99, 659.25, 523.25];
      let v = 0;
      for (let i = 0; i < melody.length; i++) v += pluck(melody[i], t - i * 0.18, 6) * 0.4;
      return v;
    });
    buffers.tap = render(0.05, (t) => Math.sin(2 * Math.PI * 1250 * t) * envelope(t, 0.002, 90) * 0.35);
  }
  build();

  const Sound = {
    ctx: null,
    ready: false,
    _unlocking: false,
    _ensure() {
      if (this.ctx) return this.ctx;
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      this.ctx = new AC({ sampleRate: SAMPLE_RATE });
      return this.ctx;
    },
    unlock() {
      const ctx = this._ensure();
      if (!ctx) return;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }
    },
    play(name) {
      if (!PM.storageBool(PM.Keys.soundOn, true)) return;
      const ctx = this._ensure();
      if (!ctx) return;
      if (ctx.state === "suspended") ctx.resume().catch(() => {});
      const data = buffers[name];
      if (!data) return;
      try {
        const buf = ctx.createBuffer(1, data.length, SAMPLE_RATE);
        buf.getChannelData(0).set(data);
        const src = ctx.createBufferSource();
        const gain = ctx.createGain();
        gain.gain.value = MASTER;
        src.buffer = buf;
        src.connect(gain);
        gain.connect(ctx.destination);
        src.start();
      } catch (_) {
        /* ignore autoplay / closed context */
      }
    },
  };

  function vibrate(pattern) {
    if (!PM.storageBool(PM.Keys.hapticsOn, true)) return;
    if (typeof navigator.vibrate === "function") {
      try {
        navigator.vibrate(pattern);
      } catch (_) {}
    }
  }

  const Feedback = {
    drop() {
      vibrate(12);
      Sound.play("drop");
    },
    merge(level) {
      if (level >= 7) vibrate([8, 30, 40]);
      else if (level >= 4) vibrate(25);
      else vibrate(15);
      Sound.play("merge" + Math.min(level, PM.GameRules.maxLevel));
    },
    king() {
      vibrate([20, 40, 20, 40, 60]);
      Sound.play("king");
    },
    clean() {
      vibrate([20, 40, 20, 40, 60]);
      Sound.play("king");
    },
    gameOver() {
      vibrate([30, 40, 30, 40, 80]);
      Sound.play("gameOver");
    },
    tap() {
      vibrate(8);
      Sound.play("tap");
    },
    unlock: () => Sound.unlock(),
  };

  global.PM = global.PM || {};
  global.PM.Sound = Sound;
  global.PM.Feedback = Feedback;
})(window);
