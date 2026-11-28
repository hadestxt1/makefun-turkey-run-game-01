// Procedural sound for Tom's Thanksgiving Breakout: every blip is synthesised
// with WebAudio, so the game ships no audio files and makes no network request.
// The context is created on the first user gesture; before that every call is
// a silent no-op, and M toggles mute.
export function createAudio() {
  let ctx = null;
  let muted = false;

  function ensure() {
    if (ctx) return ctx;
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch {
      ctx = null;
    }
    return ctx;
  }

  function tone(freq, dur, type, vol, slideTo) {
    if (muted) return;
    const ac = ensure();
    if (!ac || ac.state === 'suspended') {
      if (ac) ac.resume().catch(() => {});
      if (!ac || ac.state === 'suspended') return;
    }
    try {
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      const now = ac.currentTime;
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
      gain.gain.setValueAtTime(vol, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + dur);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + dur + 0.02);
    } catch {
      // Sound is garnish: a failure here must never break the game.
    }
  }

  return {
    unlock() { ensure(); },
    toggleMute() { muted = !muted; return muted; },
    get muted() { return muted; },
    jump() { tone(300, 0.16, 'square', 0.08, 620); },
    corn() { tone(880, 0.1, 'sine', 0.12); tone(1320, 0.14, 'sine', 0.1); },
    stumble() { tone(180, 0.22, 'sawtooth', 0.1, 90); },
    hurt() { tone(220, 0.3, 'sawtooth', 0.14, 70); },
    knife() { tone(1400, 0.12, 'sine', 0.06, 500); },
    hide() { tone(520, 0.18, 'triangle', 0.09, 340); },
    found() { tone(660, 0.12, 'triangle', 0.09); tone(660, 0.12, 'triangle', 0.09); },
    win() {
      [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.12), i * 130));
    },
    lose() {
      [392, 330, 262, 196].forEach((f, i) => setTimeout(() => tone(f, 0.26, 'triangle', 0.11), i * 150));
    },
  };
}
