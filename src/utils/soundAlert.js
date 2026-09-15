// Voice and chime alerts for critical IV fluid levels.
// Uses browser's native Web Speech API and Web Audio API (no external files or permissions needed).

let audioCtx = null;
let lastAlertTime = 0;

export function playChime() {
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    if (!audioCtx) {
      audioCtx = new AudioContext();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }

    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();

    osc.type = "sine";
    // Two-tone medical alert chime
    osc.frequency.setValueAtTime(880, audioCtx.currentTime);
    osc.frequency.setValueAtTime(1174.66, audioCtx.currentTime + 0.15); // D6 note

    gain.gain.setValueAtTime(0.35, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioCtx.currentTime + 0.45);

    osc.connect(gain);
    gain.connect(audioCtx.destination);

    osc.start(audioCtx.currentTime);
    osc.stop(audioCtx.currentTime + 0.45);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("Could not play alert chime:", err);
  }
}

export function speakVoiceAlert(deviceId, percentage) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;

  try {
    window.speechSynthesis.cancel(); // Stop any pending utterance

    const devName = deviceId ? deviceId.replace(/_/g, " ") : "patient";
    const pctText = percentage !== null && percentage !== undefined ? `${percentage} percent` : "critical level";
    const message = `Warning! IV fluid level for ${devName} is below 10 percent. Remaining is ${pctText}. Please check the patient immediately.`;

    const utterance = new SpeechSynthesisUtterance(message);
    utterance.lang = "en-US";
    utterance.rate = 0.92; // slightly slower for clinical clarity
    utterance.pitch = 1.05;
    utterance.volume = 1.0;

    window.speechSynthesis.speak(utterance);
  } catch (err) {
    // eslint-disable-next-line no-console
    console.warn("Could not speak voice alert:", err);
  }
}

/**
 * Triggers both chime and spoken voice alert.
 * Debounced to avoid repeating more than once every 12 seconds per critical event.
 */
export function triggerCriticalAlert(deviceId, percentage, force = false) {
  const now = Date.now();
  if (!force && now - lastAlertTime < 12000) return;
  lastAlertTime = now;

  playChime();

  // Short delay so chime plays before speech begins
  setTimeout(() => {
    speakVoiceAlert(deviceId, percentage);
  }, 400);
}

// Backwards compatibility
export const playCriticalAlarm = triggerCriticalAlert;
