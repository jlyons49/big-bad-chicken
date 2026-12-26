/**
 * Big Bad Chicken 2.5D - Unified Desktop & Mobile Input Controller
 */

export class InputController {
  constructor() {
    this.moveVector = { x: 0, y: 0 };
    this.isDashing = false;
    this.lungeQueued = false;
    this.pausePressed = false;
    this.muteTogglePressed = false;

    this.keys = {};
    this.isMouseDown = false;
    this.mouseTarget = null;

    this.joystickActive = false;
    this.joystickTouchId = null;
    this.joystickCenter = { x: 0, y: 0 };
    this.joystickCurrent = { x: 0, y: 0 };
    this.joystickRadius = 55;

    this.canvas = null;
    this.joystickBaseEl = null;
    this.joystickThumbEl = null;
    this.dashBtnEl = null;

    this._setupKeyboard();
    this._setupMouse();
  }

  bindUIElements(canvas, joystickBase, joystickThumb, dashBtn) {
    this.canvas = canvas;
    this.joystickBaseEl = joystickBase;
    this.joystickThumbEl = joystickThumb;
    this.dashBtnEl = dashBtn;
    this._setupTouch();
  }

  _setupKeyboard() {
    window.addEventListener('keydown', (e) => {
      const wasDown = !!this.keys[e.code];
      this.keys[e.code] = true;

      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        if (!wasDown) this.lungeQueued = true;
        this.isDashing = true;
        e.preventDefault();
      } else if (e.code === 'Escape' || e.code === 'KeyP') {
        if (!wasDown) this.pausePressed = true;
        e.preventDefault();
      } else if (e.code === 'KeyM') {
        if (!wasDown) this.muteTogglePressed = true;
      }
    });

    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      if (e.code === 'Space' || e.code === 'ShiftLeft' || e.code === 'ShiftRight') {
        this.isDashing = !!(this.keys['Space'] || this.keys['ShiftLeft'] || this.keys['ShiftRight']);
      }
    });

    window.addEventListener('blur', () => {
      this.keys = {};
      this.isDashing = false;
      this.isMouseDown = false;
      this.mouseTarget = null;
      this._resetJoystick();
    });
  }

  _setupMouse() {
    window.addEventListener('mousedown', (e) => {
      if (e.target && e.target.closest && e.target.closest('.interactive-ui, .modal-overlay.active')) {
        return;
      }
      if (e.button === 0) {
        this.isMouseDown = true;
        this.mouseTarget = { x: e.clientX, y: e.clientY };
      } else if (e.button === 2) {
        this.lungeQueued = true;
        this.isDashing = true;
      }
    });

    window.addEventListener('mousemove', (e) => {
      if (this.isMouseDown) {
        this.mouseTarget = { x: e.clientX, y: e.clientY };
      }
    });

    window.addEventListener('mouseup', (e) => {
      if (e.button === 0) {
        this.isMouseDown = false;
        this.mouseTarget = null;
      } else if (e.button === 2) {
        this.isDashing = false;
      }
    });

    window.addEventListener('contextmenu', (e) => {
      if (this.canvas && e.target === this.canvas) {
        e.preventDefault();
      }
    });
  }

  _setupTouch() {
    if (!this.canvas) return;

    this.canvas.addEventListener('touchstart', (e) => this._handleTouchStart(e), { passive: false });
    window.addEventListener('touchmove', (e) => this._handleTouchMove(e), { passive: false });
    window.addEventListener('touchend', (e) => this._handleTouchEnd(e), { passive: false });
    window.addEventListener('touchcancel', (e) => this._handleTouchEnd(e), { passive: false });

    if (this.dashBtnEl) {
      const startDash = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.lungeQueued = true;
        this.isDashing = true;
        this.dashBtnEl.classList.add('active');
        this.haptic(25);
      };
      const endDash = (e) => {
        e.preventDefault();
        e.stopPropagation();
        this.isDashing = false;
        this.dashBtnEl.classList.remove('active');
      };

      this.dashBtnEl.addEventListener('touchstart', startDash, { passive: false });
      this.dashBtnEl.addEventListener('touchend', endDash, { passive: false });
      this.dashBtnEl.addEventListener('touchcancel', endDash, { passive: false });
      this.dashBtnEl.addEventListener('mousedown', startDash);
      this.dashBtnEl.addEventListener('mouseup', endDash);
    }
  }

  _handleTouchStart(e) {
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (e.target && e.target.closest && e.target.closest('.interactive-ui')) continue;

      if (!this.joystickActive) {
        e.preventDefault();
        this.joystickActive = true;
        this.joystickTouchId = touch.identifier;
        this.joystickCenter = { x: touch.clientX, y: touch.clientY };
        this.joystickCurrent = { x: touch.clientX, y: touch.clientY };
        if (this.joystickBaseEl && this.joystickThumbEl) {
          this.joystickBaseEl.style.left = `${touch.clientX}px`;
          this.joystickBaseEl.style.top = `${touch.clientY}px`;
          this.joystickBaseEl.style.display = 'block';
          this.joystickThumbEl.style.transform = 'translate(0px, 0px)';
        }
        break;
      }
    }
  }

  _handleTouchMove(e) {
    if (!this.joystickActive) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      const touch = e.changedTouches[i];
      if (touch.identifier === this.joystickTouchId) {
        e.preventDefault();
        this.joystickCurrent = { x: touch.clientX, y: touch.clientY };
        if (this.joystickThumbEl) {
          const dx = this.joystickCurrent.x - this.joystickCenter.x;
          const dy = this.joystickCurrent.y - this.joystickCenter.y;
          const dist = Math.hypot(dx, dy);
          if (dist > 0) {
            const clamped = Math.min(dist, this.joystickRadius);
            const a = Math.atan2(dy, dx);
            this.joystickThumbEl.style.transform = `translate(${Math.cos(a) * clamped}px, ${Math.sin(a) * clamped}px)`;
          }
        }
        break;
      }
    }
  }

  _handleTouchEnd(e) {
    if (!this.joystickActive) return;
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === this.joystickTouchId) {
        e.preventDefault();
        this._resetJoystick();
        break;
      }
    }
  }

  _resetJoystick() {
    this.joystickActive = false;
    this.joystickTouchId = null;
    this.moveVector.x = 0;
    this.moveVector.y = 0;
    if (this.joystickBaseEl) {
      this.joystickBaseEl.style.display = 'none';
    }
  }

  update(screenCenterX, screenCenterY) {
    let vx = 0;
    let vy = 0;

    if (this.joystickActive) {
      const dx = this.joystickCurrent.x - this.joystickCenter.x;
      const dy = this.joystickCurrent.y - this.joystickCenter.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 7) {
        const factor = Math.min(1, dist / this.joystickRadius);
        vx = (dx / dist) * factor;
        vy = (dy / dist) * factor;
      }
    }

    if (this.keys['KeyW'] || this.keys['ArrowUp']) vy -= 1;
    if (this.keys['KeyS'] || this.keys['ArrowDown']) vy += 1;
    if (this.keys['KeyA'] || this.keys['ArrowLeft']) vx -= 1;
    if (this.keys['KeyD'] || this.keys['ArrowRight']) vx += 1;

    if (this.isMouseDown && this.mouseTarget && !this.joystickActive && vx === 0 && vy === 0) {
      const mdx = this.mouseTarget.x - screenCenterX;
      const mdy = this.mouseTarget.y - screenCenterY;
      const mdist = Math.hypot(mdx, mdy);
      if (mdist > 14) {
        const factor = Math.min(1, mdist / 135);
        vx = (mdx / mdist) * factor;
        vy = (mdy / mdist) * factor;
      }
    }

    const mag = Math.hypot(vx, vy);
    if (mag > 1) {
      vx /= mag;
      vy /= mag;
    }

    this.moveVector.x = vx;
    this.moveVector.y = vy;
  }

  consumeLunge() {
    const val = this.lungeQueued;
    this.lungeQueued = false;
    return val;
  }

  consumePause() {
    const val = this.pausePressed;
    this.pausePressed = false;
    return val;
  }

  consumeMuteToggle() {
    const val = this.muteTogglePressed;
    this.muteTogglePressed = false;
    return val;
  }

  haptic(ms = 25) {
    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
      try {
        navigator.vibrate(ms);
      } catch (e) {}
    }
  }
}
