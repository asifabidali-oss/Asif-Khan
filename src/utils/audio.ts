// Web Audio API Synthesizer to generate real-time alarms programmatically
// This bypasses the need for large static .mp3 or .wav assets and guarantees instant, responsive playbacks.

let audioCtx: AudioContext | null = null;
let pulseIntervalId: any = null;

/**
 * Starts a rhythmic medical-grade medical-style beep sequence.
 * This will pulse with high frequency to alert the diabetic patient.
 */
export function startMedicalAlarm(type: "beep" | "pulse" | "vintage" | "synthesizer" = "pulse", volume: number = 0.5) {
  if (typeof window === "undefined") return;

  try {
    // Lazy initialisation of AudioContext only upon user interaction/alarm state
    if (!audioCtx) {
      audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    // Stop any existing intervals to prevent overlapping audio loops
    if (pulseIntervalId) {
      clearInterval(pulseIntervalId);
      pulseIntervalId = null;
    }

    const soundConfigs = {
      beep: { freq: 1000, duration: 0.15, interval: 600, wave: "sine" as OscillatorType },
      pulse: { freq: 880, duration: 0.3, interval: 500, wave: "triangle" as OscillatorType },
      vintage: { freq: 440, duration: 0.25, interval: 700, wave: "sawtooth" as OscillatorType },
      synthesizer: { freq: 520, duration: 0.4, interval: 800, wave: "sine" as OscillatorType }
    };

    const config = soundConfigs[type] || soundConfigs["pulse"];

    pulseIntervalId = setInterval(() => {
      if (!audioCtx) return;

      try {
        const osc = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();

        osc.connect(gainNode);
        gainNode.connect(audioCtx.destination);

        osc.type = config.wave;
        osc.frequency.setValueAtTime(config.freq, audioCtx.currentTime);

        // Apply a sharp envelope to sound clinical and attention-grabbing
        gainNode.gain.setValueAtTime(volume, audioCtx.currentTime);
        gainNode.gain.linearRampToValueAtTime(0.01, audioCtx.currentTime + config.duration - 0.05);

        osc.start(audioCtx.currentTime);
        osc.stop(audioCtx.currentTime + config.duration);
      } catch (err) {
        console.warn("Audio node playback fail:", err);
      }
    }, config.interval);

  } catch (err) {
    console.error("Unable to start web audio synthesizer alarm:", err);
  }
}

/**
 * Halts the programmatically firing alarm cycle.
 */
export function stopMedicalAlarm() {
  if (pulseIntervalId) {
    clearInterval(pulseIntervalId);
    pulseIntervalId = null;
  }
}

/**
 * Triggers a single soft success/confirmation chime when adding logs
 */
export function playSoftChime() {
  if (typeof window === "undefined") return;
  try {
    const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.type = "sine";
    // Quick dual-frequency high-spirited positive sound
    osc.frequency.setValueAtTime(523.25, ctx.currentTime); // C5
    osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.1); // E5

    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);

    osc.start(ctx.currentTime);
    osc.stop(ctx.currentTime + 0.35);
  } catch (e) {
    // No-op - failsafe
  }
}
