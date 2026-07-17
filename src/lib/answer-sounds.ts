type AudioWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

let audioContext: AudioContext | null = null;

function getAudioContext() {
  if (audioContext) return audioContext;
  const AudioContextClass =
    window.AudioContext ?? (window as AudioWindow).webkitAudioContext;
  if (!AudioContextClass) return null;
  audioContext = new AudioContextClass();
  return audioContext;
}

function playTone(
  context: AudioContext,
  frequency: number,
  start: number,
  duration: number,
  volume: number,
  type: OscillatorType = "sine",
) {
  const oscillator = context.createOscillator();
  const gain = context.createGain();

  oscillator.type = type;
  oscillator.frequency.setValueAtTime(frequency, start);
  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.012);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  oscillator.connect(gain);
  gain.connect(context.destination);
  oscillator.start(start);
  oscillator.stop(start + duration);
}

export function playAnswerSound(correct: boolean) {
  const context = getAudioContext();
  if (!context) return;

  void context.resume();
  const start = context.currentTime + 0.01;

  if (correct) {
    playTone(context, 523.25, start, 0.13, 0.09);
    playTone(context, 659.25, start + 0.09, 0.15, 0.08);
    playTone(context, 783.99, start + 0.18, 0.2, 0.07);
    return;
  }

  playTone(context, 220, start, 0.16, 0.075, "triangle");
  playTone(context, 174.61, start + 0.12, 0.24, 0.065, "triangle");
}
