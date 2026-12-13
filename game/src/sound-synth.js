// Every sound is made here from oscillators and noise with the Web Audio API: no sound files.
// The audio context starts on the first key or click, as browsers require.

export function createSoundSynth() {
  let audio = null;
  let muted = false;
  let noise = null;

  function context() {
    if (audio === null) {
      const Context = window.AudioContext || window.webkitAudioContext;
      if (!Context) return null;
      audio = new Context();
      noise = audio.createBuffer(1, audio.sampleRate * 0.5, audio.sampleRate);
      const data = noise.getChannelData(0);
      let seed = 7;
      for (let index = 0; index < data.length; index += 1) {
        seed = (seed * 16807) % 2147483647;
        data[index] = (seed / 2147483647) * 2 - 1;
      }
    }
    if (audio.state === 'suspended') audio.resume();
    return audio;
  }

  function tone(type, from, to, seconds, volume, delay = 0) {
    const ac = context();
    if (ac === null) return;
    const start = ac.currentTime + delay;
    const osc = ac.createOscillator();
    const gain = ac.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), start + seconds);
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ac.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }

  function hiss(seconds, volume, frequency, delay = 0) {
    const ac = context();
    if (ac === null) return;
    const start = ac.currentTime + delay;
    const source = ac.createBufferSource();
    source.buffer = noise;
    const filter = ac.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = frequency;
    const gain = ac.createGain();
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    source.connect(filter).connect(gain).connect(ac.destination);
    source.start(start);
    source.stop(start + seconds);
  }

  const SOUNDS = {
    step: () => hiss(0.05, 0.08, 900),
    bump: () => tone('sine', 90, 50, 0.12, 0.25),
    locked: () => {
      tone('square', 140, 120, 0.1, 0.08);
      tone('square', 110, 90, 0.14, 0.08, 0.12);
    },
    gate: () => {
      tone('sawtooth', 220, 70, 0.5, 0.08);
      hiss(0.4, 0.12, 400);
    },
    key: () => [660, 880, 1320].forEach((f, i) => tone('triangle', f, f, 0.18, 0.12, i * 0.07)),
    flask: () => tone('sine', 300, 900, 0.25, 0.15),
    dark: () => tone('sine', 110, 55, 0.9, 0.2),
    still: () => tone('sine', 62, 58, 0.5, 0.12),
    flare: () => {
      hiss(0.6, 0.2, 2400);
      tone('triangle', 400, 1200, 0.4, 0.06);
    },
    pick: () => {
      hiss(0.25, 0.35, 600);
      tone('square', 180, 60, 0.15, 0.1);
    },
    daylight: () => [523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, f, 0.9, 0.1, i * 0.09)),
  };

  return {
    play(name) {
      if (muted || !SOUNDS[name]) return;
      try {
        SOUNDS[name]();
      } catch {
        // Audio is a nicety: a browser that refuses it still plays the game.
      }
    },
    toggleMute() {
      muted = !muted;
      return muted;
    },
  };
}
