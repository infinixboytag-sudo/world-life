// Sound effects are generated with the Web Audio API (no audio files needed).
// Speech uses the browser's French voice when one is installed.
let ctx: AudioContext | null = null;
let muted = false;

function context(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtor) return null;
    ctx = new AudioCtor();
  }
  if (ctx.state === "suspended") void ctx.resume();
  return ctx;
}

export function setMuted(value: boolean) {
  muted = value;
  if (value && typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
}

export function isMuted() {
  return muted;
}

function tone(freq: number, duration: number, type: OscillatorType, volume: number, slideTo?: number, delay = 0) {
  if (muted) return;
  const audio = context();
  if (!audio) return;
  const start = audio.currentTime + delay;
  const osc = audio.createOscillator();
  const gain = audio.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), start + duration);
  gain.gain.setValueAtTime(volume, start);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(gain).connect(audio.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export const sfx = {
  step: () => tone(150, 0.05, "triangle", 0.03),
  blip: () => tone(520 + Math.random() * 180, 0.06, "square", 0.025),
  whoosh: () => tone(500, 0.28, "sine", 0.06, 110),
  hit: () => { tone(200, 0.12, "sawtooth", 0.14, 50); tone(90, 0.18, "square", 0.1, 40, 0.02); },
  zap: () => { tone(1400, 0.22, "sawtooth", 0.07, 180); tone(900, 0.26, "square", 0.04, 1800, 0.05); },
  coin: () => { tone(988, 0.08, "square", 0.05); tone(1319, 0.16, "square", 0.05, undefined, 0.08); },
  crash: () => tone(90, 0.4, "sawtooth", 0.2, 35),
  stumble: () => tone(260, 0.2, "triangle", 0.08, 90),
  success: () => { tone(660, 0.1, "triangle", 0.05); tone(880, 0.18, "triangle", 0.05, undefined, 0.1); },
};

// Speaks a line in French with the browser voice (silent if none is available).
export function speak(text: string, pitch = 1) {
  if (muted || typeof window === "undefined" || !("speechSynthesis" in window)) return;
  const synth = window.speechSynthesis;
  synth.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = "fr-FR";
  utterance.rate = 1.05;
  utterance.pitch = pitch;
  const voice = synth.getVoices().find((item) => item.lang.toLowerCase().startsWith("fr"));
  if (voice) utterance.voice = voice;
  synth.speak(utterance);
}
