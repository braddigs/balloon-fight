// Keyboard input manager with held & justPressed tracking

const TRACKED_CODES = new Set([
  'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown',
  'KeyA', 'KeyD', 'KeyW', 'KeyS',
  'Space', 'KeyZ', 'KeyJ',
  'KeyX', 'KeyK',
  'KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight',
  'KeyP', 'Escape', 'KeyM', 'Enter',
]);

export class InputManager {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();

    window.addEventListener('keydown', (e) => {
      if (TRACKED_CODES.has(e.code)) {
        e.preventDefault();
      }
      if (!this.held.has(e.code)) {
        this.pressed.add(e.code);
      }
      this.held.add(e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.held.clear();
      this.pressed.clear();
    });
  }

  isHeld(...codes) {
    return codes.some((c) => this.held.has(c));
  }

  justPressed(...codes) {
    return codes.some((c) => this.pressed.has(c));
  }

  endFrame() {
    this.pressed.clear();
  }

  // Semantic helpers
  left() {
    return this.isHeld('ArrowLeft', 'KeyA');
  }

  right() {
    return this.isHeld('ArrowRight', 'KeyD');
  }

  flapPressed() {
    return this.justPressed('Space', 'KeyZ', 'KeyJ', 'ArrowUp', 'KeyW');
  }

  autoFlapHeld() {
    return this.isHeld('KeyX', 'KeyK');
  }

  powerupPressed() {
    return this.justPressed('KeyC', 'KeyL', 'ShiftLeft', 'ShiftRight');
  }

  pausePressed() {
    return this.justPressed('KeyP', 'Escape');
  }

  mutePressed() {
    return this.justPressed('KeyM');
  }

  startPressed() {
    return this.justPressed('Enter', 'Space', 'KeyZ', 'KeyJ');
  }
}
