/** Feedback is best effort: browser/device restrictions never change admission. */
export function scanFeedback(success: boolean) {
  try {
    navigator.vibrate?.(success ? [80] : [100, 60, 100]);
  } catch {
    /* unsupported */
  }
  try {
    const context = new AudioContext();
    const oscillator = context.createOscillator(),
      gain = context.createGain();
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.frequency.value = success ? 880 : 220;
    gain.gain.value = 0.08;
    oscillator.start();
    oscillator.stop(context.currentTime + 0.12);
    oscillator.onended = () => {
      void context.close();
    };
    void context.resume().catch(() => context.close());
  } catch {
    /* unavailable or blocked by browser */
  }
}
