// Audio utility for playing alert sounds using Web Audio API

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
  }
  return audioContext;
}

export function playAlertSound(type: "critical" | "urgent" = "urgent") {
  try {
    const ctx = getAudioContext();
    
    // Resume context if suspended (required for autoplay policies)
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;
    
    if (type === "critical") {
      // Critical: More intense alarm sound (3 quick beeps)
      playCriticalAlarm(ctx, now);
    } else {
      // Urgent: Single attention beep
      playUrgentBeep(ctx, now);
    }
  } catch (error) {
    console.warn("[AlertSound] Failed to play alert:", error);
  }
}

function playCriticalAlarm(ctx: AudioContext, startTime: number) {
  const frequencies = [880, 660, 880]; // A5, E5, A5
  const beepDuration = 0.15;
  const gap = 0.08;

  frequencies.forEach((freq, index) => {
    const beepStart = startTime + index * (beepDuration + gap);
    playBeep(ctx, freq, beepStart, beepDuration, 0.4);
  });
}

function playUrgentBeep(ctx: AudioContext, startTime: number) {
  // Single rising tone
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  oscillator.frequency.setValueAtTime(440, startTime);
  oscillator.frequency.exponentialRampToValueAtTime(660, startTime + 0.2);
  
  gainNode.gain.setValueAtTime(0, startTime);
  gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.05);
  gainNode.gain.linearRampToValueAtTime(0.3, startTime + 0.15);
  gainNode.gain.linearRampToValueAtTime(0, startTime + 0.25);
  
  oscillator.start(startTime);
  oscillator.stop(startTime + 0.25);
}

function playBeep(
  ctx: AudioContext, 
  frequency: number, 
  startTime: number, 
  duration: number, 
  volume: number
) {
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  
  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(frequency, startTime);
  
  // Envelope for smooth sound
  gainNode.gain.setValueAtTime(0, startTime);
  gainNode.gain.linearRampToValueAtTime(volume, startTime + 0.02);
  gainNode.gain.linearRampToValueAtTime(volume, startTime + duration - 0.02);
  gainNode.gain.linearRampToValueAtTime(0, startTime + duration);
  
  oscillator.start(startTime);
  oscillator.stop(startTime + duration);
}
