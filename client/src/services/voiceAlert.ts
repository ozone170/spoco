export type SupportedLang = 'en' | 'kn' | 'hi';

const LANG_LOCALE_MAP: Record<SupportedLang, string> = {
  en: 'en-IN',
  kn: 'kn-IN',
  hi: 'hi-IN',
};

let sirenCtx: AudioContext | null = null;
let sirenInterval: number | null = null;
let mp3Audio: HTMLAudioElement | null = null;

export function speakAlertMessage(text: string, lang: SupportedLang, muted = false): void {
  if (muted || typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLocale = LANG_LOCALE_MAP[lang] || 'en-IN';
    utterance.lang = targetLocale;
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    const voices = window.speechSynthesis.getVoices();
    const exactVoice = voices.find((v) => v.lang.toLowerCase() === targetLocale.toLowerCase());
    const prefixVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(lang.toLowerCase())
    );
    if (exactVoice) {
      utterance.voice = exactVoice;
    } else if (prefixVoice) {
      utterance.voice = prefixVoice;
    }

    window.speechSynthesis.speak(utterance);
  } catch {
    // Graceful no-op if speech synthesis blocked by autoplay policy
  }
}

export function stopSpeaking(): void {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function playEmergencySiren(durationMs = 4800): void {
  stopEmergencySiren();

  // Try /siren.mp3 first if present; fall back seamlessly to Web Audio synthesizer
  try {
    mp3Audio = new Audio('/siren.mp3');
    mp3Audio.volume = 0.55;
    const playPromise = mp3Audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        startSynthesizedSiren(durationMs);
      });
    }
    window.setTimeout(() => {
      if (mp3Audio) {
        mp3Audio.pause();
        mp3Audio.currentTime = 0;
      }
    }, durationMs);
    return;
  } catch {
    startSynthesizedSiren(durationMs);
  }
}

function startSynthesizedSiren(durationMs: number): void {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    sirenCtx = new AudioCtx();
    const osc = sirenCtx.createOscillator();
    const gain = sirenCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.value = 620;
    gain.gain.value = 0.14;

    osc.connect(gain);
    gain.connect(sirenCtx.destination);
    osc.start();

    let high = true;
    sirenInterval = window.setInterval(() => {
      if (!sirenCtx) return;
      high = !high;
      osc.frequency.exponentialRampToValueAtTime(
        high ? 940 : 540,
        sirenCtx.currentTime + 0.35
      );
    }, 400);

    window.setTimeout(() => {
      stopEmergencySiren();
    }, durationMs);
  } catch {
    // AudioContext may require user gesture
  }
}

export function stopEmergencySiren(): void {
  if (sirenInterval !== null) {
    clearInterval(sirenInterval);
    sirenInterval = null;
  }
  if (sirenCtx) {
    try {
      sirenCtx.close();
    } catch {
      // ignore
    }
    sirenCtx = null;
  }
  if (mp3Audio) {
    try {
      mp3Audio.pause();
      mp3Audio.currentTime = 0;
    } catch {
      // ignore
    }
    mp3Audio = null;
  }
}
