let audioCtx = null;
let masterGain = null;
let isMuted = false;

// Siren state tracking
let sirenOsc = null;
let sirenLfo = null;
let sirenGain = null;
let sirenStopTimeout = null;

// Event listeners for test tracking & logging
const eventListeners = new Set();

function notifyListeners(event) {
  eventListeners.forEach(listener => {
    try { listener(event); } catch (e) { void e; }
  });
}

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return null;
    audioCtx = new AudioContextClass();
    masterGain = audioCtx.createGain();
    masterGain.gain.value = isMuted ? 0 : 0.3;
    masterGain.connect(audioCtx.destination);
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export const soundEngine = {
  onEvent: (fn) => {
    eventListeners.add(fn);
    return () => eventListeners.delete(fn);
  },

  setMuted: (muted) => {
    isMuted = muted;
    if (masterGain && audioCtx) {
      masterGain.gain.value = isMuted ? 0 : 0.3;
    }
  },

  isMuted: () => isMuted,

  playClick: () => {
    notifyListeners({ type: 'click', timestamp: Date.now() });
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(1200, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.03);

      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start();
      osc.stop(ctx.currentTime + 0.04);
    } catch (e) {
      console.warn('soundEngine playClick error:', e);
    }
  },

  playBeep: (frequency = 800) => {
    notifyListeners({ type: 'beep', frequency, timestamp: Date.now() });
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(frequency, ctx.currentTime);

      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } catch (e) {
      console.warn('soundEngine playBeep error:', e);
    }
  },

  playSuccess: () => {
    notifyListeners({ type: 'success', timestamp: Date.now() });
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const notes = [523.25, 659.25, 783.99, 1046.50]; // C5, E5, G5, C6
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        const startTime = ctx.currentTime + idx * 0.07;
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(freq, startTime);

        gain.gain.setValueAtTime(0.3, startTime);
        gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.15);

        osc.connect(gain);
        gain.connect(masterGain);

        osc.start(startTime);
        osc.stop(startTime + 0.15);
      });
    } catch (e) {
      console.warn('soundEngine playSuccess error:', e);
    }
  },

  playFailure: () => {
    notifyListeners({ type: 'failure', timestamp: Date.now() });
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(110, ctx.currentTime + 0.3);

      gain.gain.setValueAtTime(0.4, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.35);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start();
      osc.stop(ctx.currentTime + 0.35);
    } catch (e) {
      console.warn('soundEngine playFailure error:', e);
    }
  },

  playAlarmSiren: (active) => {
    notifyListeners({ type: 'alarmSiren', active, timestamp: Date.now() });
    try {
      if (!active) {
        if (sirenStopTimeout) {
          clearTimeout(sirenStopTimeout);
          sirenStopTimeout = null;
        }
        if (sirenOsc) {
          const oscToStop = sirenOsc;
          const lfoToStop = sirenLfo;
          const gainToStop = sirenGain;
          sirenOsc = null;
          sirenLfo = null;
          sirenGain = null;

          const ctx = audioCtx;
          if (ctx && gainToStop) {
            try { gainToStop.gain.linearRampToValueAtTime(0.001, ctx.currentTime + 0.1); } catch (err) { void err; }
          }
          sirenStopTimeout = setTimeout(() => {
            try {
              oscToStop.stop();
              lfoToStop.stop();
              oscToStop.disconnect();
              lfoToStop.disconnect();
            } catch (err) { void err; }
            sirenStopTimeout = null;
          }, 120);
        }
        return;
      }

      if (sirenStopTimeout) {
        clearTimeout(sirenStopTimeout);
        sirenStopTimeout = null;
      }

      if (sirenOsc) return; // Already running
      if (isMuted) return;

      const ctx = getAudioContext();
      if (!ctx) return;

      sirenOsc = ctx.createOscillator();
      sirenLfo = ctx.createOscillator();
      const lfoGain = ctx.createGain();
      sirenGain = ctx.createGain();

      sirenOsc.type = 'sawtooth';
      sirenOsc.frequency.setValueAtTime(1000, ctx.currentTime);

      sirenLfo.type = 'sine';
      sirenLfo.frequency.setValueAtTime(1.5, ctx.currentTime);

      lfoGain.gain.setValueAtTime(400, ctx.currentTime);

      sirenLfo.connect(lfoGain);
      lfoGain.connect(sirenOsc.frequency);

      sirenGain.gain.setValueAtTime(0.25, ctx.currentTime);

      sirenOsc.connect(sirenGain);
      sirenGain.connect(masterGain);

      sirenLfo.start();
      sirenOsc.start();
    } catch (e) {
      console.warn('soundEngine playAlarmSiren error:', e);
    }
  },

  playOverloadGlitch: () => {
    notifyListeners({ type: 'overloadGlitch', timestamp: Date.now() });
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const bufferSize = Math.floor(ctx.sampleRate * 0.15);
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const output = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) {
        output[i] = Math.random() * 2 - 1;
      }

      const whiteNoise = ctx.createBufferSource();
      whiteNoise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.setValueAtTime(800, ctx.currentTime);
      filter.frequency.linearRampToValueAtTime(3200, ctx.currentTime + 0.15);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.35, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);

      whiteNoise.connect(filter);
      filter.connect(gain);
      gain.connect(masterGain);

      whiteNoise.start();
    } catch (e) {
      console.warn('soundEngine playOverloadGlitch error:', e);
    }
  },

  playPitchTone: (freq = 440) => {
    notifyListeners({ type: 'pitchTone', frequency: freq, timestamp: Date.now() });
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

      osc.connect(gain);
      gain.connect(masterGain);

      osc.start();
      osc.stop(ctx.currentTime + 0.2);
    } catch (e) {
      console.warn('soundEngine playPitchTone error:', e);
    }
  },

  playVictoryFanfare: () => {
    notifyListeners({ type: 'victoryFanfare', timestamp: Date.now() });
    if (isMuted) return;
    try {
      const ctx = getAudioContext();
      if (!ctx) return;

      const sequence = [
        { freq: 392.00, duration: 0.12, delay: 0 },
        { freq: 523.25, duration: 0.12, delay: 0.12 },
        { freq: 659.25, duration: 0.12, delay: 0.24 },
        { freq: 783.99, duration: 0.25, delay: 0.36 },
        { freq: 1046.50, duration: 0.6, delay: 0.65 }
      ];

      sequence.forEach((note) => {
        const startTime = ctx.currentTime + note.delay;

        const osc1 = ctx.createOscillator();
        const gain1 = ctx.createGain();
        osc1.type = 'square';
        osc1.frequency.setValueAtTime(note.freq, startTime);
        gain1.gain.setValueAtTime(0.2, startTime);
        gain1.gain.exponentialRampToValueAtTime(0.001, startTime + note.duration);
        osc1.connect(gain1);
        gain1.connect(masterGain);
        osc1.start(startTime);
        osc1.stop(startTime + note.duration);

        const osc2 = ctx.createOscillator();
        const gain2 = ctx.createGain();
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(note.freq, startTime);
        gain2.gain.setValueAtTime(0.25, startTime);
        gain2.gain.exponentialRampToValueAtTime(0.001, startTime + note.duration);
        osc2.connect(gain2);
        gain2.connect(masterGain);
        osc2.start(startTime);
        osc2.stop(startTime + note.duration);
      });
    } catch (e) {
      console.warn('soundEngine playVictoryFanfare error:', e);
    }
  }
};
