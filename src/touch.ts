/**
 * Is the player using a touch screen? True on phones and tablets from the start (coarse pointer),
 * and on any device once a finger touches the screen; a mouse click on a desktop never turns it on.
 */
let touched = false;

const coarse = () => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

export function isTouch(): boolean {
  return touched || coarse();
}

/** Call once at startup: notices the first finger, and goes full screen on phones (where allowed). */
export function setupTouch(): void {
  window.addEventListener(
    'touchstart',
    () => {
      touched = true;
      const el = document.documentElement;
      if (!document.fullscreenElement && el.requestFullscreen) el.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    },
    { once: true, passive: true },
  );
}
