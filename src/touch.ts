import { URL_OPTIONS } from './urlOptions';

/**
 * Is the player using a touch screen? True on phones and tablets from the start (coarse pointer),
 * and on any device once a finger touches the screen; a mouse click on a desktop never turns it on.
 */
let touched = false;

/** A finger is the main pointer (phones, tablets). */
export const coarse = (): boolean => typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;

export function isTouch(): boolean {
  return touched || coarse() || URL_OPTIONS.phone;
}

/** Running inside another page (itch.io's frame): that page has its own full screen button. */
const embedded = (() => {
  try {
    return window.self !== window.top;
  } catch {
    return true; // a page on another site: we can't even look
  }
})();

/** Can this page go full screen? No on iPhones (Safari doesn't allow it), or in a frame that forbids it. */
export function canFullscreen(): boolean {
  return !!document.fullscreenEnabled && !!document.documentElement.requestFullscreen;
}

export function isFullscreen(): boolean {
  return !!document.fullscreenElement;
}

export function toggleFullscreen(): void {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if (canFullscreen()) document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
}

/**
 * Call once at startup: notices the first finger, and on its own page goes full screen on phones
 * (where allowed). Embedded (itch.io), it leaves full screen to the host page's button, and to
 * the touch screen's own full screen button.
 */
export function setupTouch(): void {
  window.addEventListener(
    'touchstart',
    () => {
      touched = true;
      if (!embedded && !isFullscreen()) toggleFullscreen();
    },
    { once: true, passive: true },
  );
}
