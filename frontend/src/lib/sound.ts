const SOUND_KEY = 'rnc_sound';

let audioCtx: AudioContext | null = null;

declare global {
  interface Window {
    __rncClickSoundCleanup?: () => void;
  }
}

export function isSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  try {
    return window.localStorage.getItem(SOUND_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function setSoundEnabled(next: boolean): void {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(SOUND_KEY, next ? 'on' : 'off');
    } catch {
      // Ignore storage errors
    }
  }
  if (!next && audioCtx && audioCtx.state === 'running') {
    void audioCtx.suspend().catch(() => {});
  }
  if (next) {
    playSoftClick(true);
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!audioCtx) {
    audioCtx = new Ctx();
  }
  if (audioCtx.state === 'suspended') {
    void audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

export function playSoftClick(force = false) {
  if (!force && !isSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    // Soft, clear tactile UI click
    osc.type = 'sine';
    osc.frequency.setValueAtTime(580, now);
    osc.frequency.exponentialRampToValueAtTime(240, now + 0.05);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.12, now + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + 0.07);
  } catch {
    // Ignore audio errors on restricted devices/browsers
  }
}

export function installGlobalClickSound(): () => void {
  // Remove any previously registered listener (e.g. from Vite HMR)
  if (typeof window !== 'undefined' && window.__rncClickSoundCleanup) {
    window.__rncClickSoundCleanup();
  }

  const onClick = (e: MouseEvent) => {
    if (!isSoundEnabled()) return;
    const target = e.target as Element | null;
    if (!target) return;
    if (target.closest('[data-no-click-sound="true"]')) return;
    const interactive = target.closest(
      'button, a[href], [role="button"], [role="menuitem"], [role="switch"]'
    );
    if (!interactive) return;
    if (
      (interactive instanceof HTMLButtonElement && interactive.disabled) ||
      interactive.getAttribute('aria-disabled') === 'true'
    ) {
      return;
    }
    playSoftClick();
  };

  document.addEventListener('click', onClick, true);
  const cleanup = () => {
    document.removeEventListener('click', onClick, true);
  };
  if (typeof window !== 'undefined') {
    window.__rncClickSoundCleanup = cleanup;
  }
  return cleanup;
}
