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

let ambientGain: GainNode | null = null;
const AMBIENT_VOLUME = 0.05;

export function setMuted(value: boolean) {
  muted = value;
  if (ambientGain) ambientGain.gain.value = value ? 0 : AMBIENT_VOLUME;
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

// City ambience: a soft low-passed noise bed, with occasional horns and motorbike buzzes.
// Starts once the player has interacted with the page (browsers require it for audio).
let ambientStarted = false;

export function startAmbient() {
  const audio = context();
  if (!audio || ambientStarted) return;
  ambientStarted = true;
  const buffer = audio.createBuffer(1, audio.sampleRate * 2, audio.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < data.length; i += 1) {
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
    data[i] = last * 3.5;
  }
  const source = audio.createBufferSource();
  source.buffer = buffer;
  source.loop = true;
  const filter = audio.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.value = 600;
  ambientGain = audio.createGain();
  ambientGain.gain.value = muted ? 0 : AMBIENT_VOLUME;
  source.connect(filter).connect(ambientGain).connect(audio.destination);
  source.start();
  scheduleEvent();
}

function scheduleEvent() {
  const delay = 6000 + Math.random() * 10000;
  window.setTimeout(() => {
    const roll = Math.random();
    if (roll < 0.6) {
      tone(440, 0.22, "square", 0.025);
      tone(554, 0.22, "square", 0.02, undefined, 0.05);
    } else {
      tone(90, 0.5, "sawtooth", 0.012, 70);
    }
    scheduleEvent();
  }, delay);
}
