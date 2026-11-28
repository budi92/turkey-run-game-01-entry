// All sound is synthesised with WebAudio — no audio files, nothing fetched. A tiny
// plucky loop plays under the run; one-shot blips mark jumps, pickups, alarms and hits.

/** Create the sound board. Call `unlock()` from a user gesture before playing. */
export function createAudio() {
  let ctx = null;
  let master = null;
  let musicTimer = null;
  let muted = false;
  let step = 0;

  // A short pentatonic lope, banjo-ish: two plucks a beat, in A minor pentatonic.
  const MELODY = [220, 261.6, 329.6, 392, 329.6, 261.6, 196, 246.9];
  const BASS = [110, 110, 130.8, 98];

  function ensure() {
    if (ctx) return true;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return false;
      ctx = new AC();
      master = ctx.createGain();
      master.gain.value = 0.5;
      master.connect(ctx.destination);
      return true;
    } catch {
      return false;
    }
  }

  function tone(freq, dur, type, vol, when = 0, slideTo = 0) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    gain.gain.setValueAtTime(0, t0);
    gain.gain.linearRampToValueAtTime(vol, t0 + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(gain);
    gain.connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise(dur, vol, when = 0, lowpass = 1200) {
    if (!ctx || muted) return;
    const t0 = ctx.currentTime + when;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i += 1) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = lowpass;
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(vol, t0);
    gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(master);
    src.start(t0);
  }

  function pluck(freq) {
    tone(freq, 0.22, 'triangle', 0.16);
    tone(freq * 2, 0.12, 'sine', 0.05);
  }

  return {
    get muted() {
      return muted;
    },
    unlock() {
      if (ensure() && ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    toggleMute() {
      muted = !muted;
      if (master) master.gain.value = muted ? 0 : 0.5;
      return muted;
    },
    startMusic() {
      if (!ensure() || musicTimer) return;
      musicTimer = setInterval(() => {
        if (muted || !ctx || ctx.state !== 'running') return;
        pluck(MELODY[step % MELODY.length]);
        if (step % 2 === 0) tone(BASS[(step / 2) % BASS.length | 0], 0.4, 'sine', 0.07);
        step += 1;
      }, 240);
    },
    stopMusic() {
      if (musicTimer) clearInterval(musicTimer);
      musicTimer = null;
    },
    jump() {
      tone(280, 0.16, 'sine', 0.16, 0, 620);
    },
    dash() {
      noise(0.18, 0.14, 0, 2600);
    },
    pickup() {
      tone(880, 0.09, 'sine', 0.14);
      tone(1318, 0.12, 'sine', 0.12, 0.07);
    },
    bigPickup() {
      tone(660, 0.1, 'sine', 0.15);
      tone(880, 0.1, 'sine', 0.15, 0.08);
      tone(1320, 0.18, 'sine', 0.15, 0.16);
    },
    gobble() {
      // Two quick descending clucks, the turkey's signature.
      tone(320, 0.09, 'square', 0.08, 0, 190);
      tone(300, 0.09, 'square', 0.08, 0.11, 170);
      tone(280, 0.14, 'square', 0.09, 0.22, 150);
    },
    alarm() {
      tone(520, 0.14, 'sawtooth', 0.12, 0, 700);
      tone(700, 0.14, 'sawtooth', 0.12, 0.15, 520);
    },
    whoosh() {
      noise(0.28, 0.16, 0, 900);
    },
    sizzle() {
      noise(0.5, 0.1, 0, 3200);
    },
    hit() {
      tone(160, 0.22, 'sawtooth', 0.2, 0, 70);
      noise(0.15, 0.18, 0, 700);
    },
    caught() {
      tone(392, 0.25, 'sawtooth', 0.14, 0, 392);
      tone(311, 0.25, 'sawtooth', 0.14, 0.26, 311);
      tone(233, 0.5, 'sawtooth', 0.14, 0.52, 220);
    },
    escaped() {
      const notes = [523, 659, 784, 1047];
      notes.forEach((n, i) => tone(n, 0.3, 'triangle', 0.16, i * 0.13));
      tone(1319, 0.5, 'triangle', 0.14, 0.55);
    },
  };
}
