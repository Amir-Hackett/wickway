// Keyboard and mouse. A direction key moves the bearer the moment it goes down, and holding it
// walks on at a steady pace (the latest key held wins). Other keys and clicks are queued as
// commands for the loop to take once a frame, so no press is lost or counted twice.
import { SCREEN } from './palette.js';

const WALK_KEYS = {
  ArrowUp: 'U', KeyW: 'U',
  ArrowDown: 'D', KeyS: 'D',
  ArrowLeft: 'L', KeyA: 'L',
  ArrowRight: 'R', KeyD: 'R',
};
const ACTION_KEYS = {
  KeyF: 'flare',
  KeyE: 'pick', Space: 'pick',
  Enter: 'confirm', NumpadEnter: 'confirm',
  KeyR: 'retry',
  KeyP: 'pause', Escape: 'pause',
  KeyM: 'mute',
};

/** Seconds before a held key starts to repeat, and between repeats after that. */
const FIRST_REPEAT = 0.17;
const REPEAT = 0.105;

export function createInput(canvas, viewport) {
  const held = [];
  const queue = [];
  let repeatIn = 0;

  window.addEventListener('keydown', (event) => {
    const walk = WALK_KEYS[event.code];
    const action = ACTION_KEYS[event.code];
    if (!walk && !action) return;
    event.preventDefault();
    if (event.repeat) return;
    if (walk) {
      if (!held.includes(walk)) held.push(walk);
      queue.push({ kind: 'walk', command: walk });
      repeatIn = FIRST_REPEAT;
    } else queue.push({ kind: action });
  });
  window.addEventListener('keyup', (event) => {
    const walk = WALK_KEYS[event.code];
    const at = walk ? held.indexOf(walk) : -1;
    if (at !== -1) held.splice(at, 1);
  });
  window.addEventListener('blur', () => {
    held.length = 0;
  });
  canvas.addEventListener('pointerdown', (event) => {
    const rect = canvas.getBoundingClientRect();
    const scale = viewport.scale / (window.devicePixelRatio || 1);
    const x = (event.clientX - rect.left - viewport.x / (window.devicePixelRatio || 1)) / scale;
    const y = (event.clientY - rect.top - viewport.y / (window.devicePixelRatio || 1)) / scale;
    if (x >= 0 && y >= 0 && x < SCREEN.width && y < SCREEN.height) queue.push({ kind: 'click', x, y });
  });

  return {
    /** The commands since last asked, including the repeats of a held direction key. */
    take(seconds) {
      if (held.length > 0) {
        repeatIn -= seconds;
        if (repeatIn <= 0) {
          queue.push({ kind: 'walk', command: held[held.length - 1] });
          repeatIn += REPEAT;
        }
      }
      return queue.splice(0, queue.length);
    },
  };
}
