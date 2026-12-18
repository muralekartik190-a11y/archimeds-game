const LEVEL_KEYS = new Map([
  ['1', 0], ['2', 1], ['3', 2], ['4', 3], ['5', 4]
]);

export class InputManager {
  constructor(canvas) {
    this.canvas = canvas;
    this.keysDown = new Set();
    this.pressedKeys = new Set();
    this.pointer = { x: 0, y: 0, down: false, pressed: false, crankDragging: false };
    this.onUserGesture = null;
    this.crankDragAngle = 0;
    this.crankDragDelta = 0;
    this.handleKeyDown = this.handleKeyDown.bind(this);
    this.handleKeyUp = this.handleKeyUp.bind(this);
    this.handlePointerMove = this.handlePointerMove.bind(this);
    this.handlePointerDown = this.handlePointerDown.bind(this);
    this.handlePointerUp = this.handlePointerUp.bind(this);
    this.handlePointerCancel = this.handlePointerCancel.bind(this);
    this.handleWindowBlur = this.handleWindowBlur.bind(this);
  }

  attach() {
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleWindowBlur);
    this.canvas.addEventListener('pointermove', this.handlePointerMove);
    this.canvas.addEventListener('pointerdown', this.handlePointerDown);
    this.canvas.addEventListener('pointercancel', this.handlePointerCancel);
    window.addEventListener('pointerup', this.handlePointerUp);
  }

  detach() {
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleWindowBlur);
    this.canvas.removeEventListener('pointermove', this.handlePointerMove);
    this.canvas.removeEventListener('pointerdown', this.handlePointerDown);
    this.canvas.removeEventListener('pointercancel', this.handlePointerCancel);
    window.removeEventListener('pointerup', this.handlePointerUp);
  }

  handleKeyDown(event) {
    const key = event.key.toLowerCase();
    const target = event.target;
    const isEditable = target?.isContentEditable
      || target?.matches?.('input, textarea, select, [contenteditable="true"]');
    if (isEditable && key !== 'escape') return;
    if (['arrowleft', 'arrowright', ' ', 'escape', 'c', 'j', 'k', 'l', 'i'].includes(key)) event.preventDefault();
    if (!this.keysDown.has(key)) {
      this.pressedKeys.add(key);
      this.onUserGesture?.();
    }
    this.keysDown.add(key);
  }

  handleKeyUp(event) {
    this.keysDown.delete(event.key.toLowerCase());
  }

  handlePointerMove(event) {
    if (!this.updatePointerPosition(event)) return;
    if (!this.pointer.down || !this.pointer.crankDragging) return;

    const angle = this.getCrankPointerAngle();
    this.crankDragDelta += Math.atan2(
      Math.sin(angle - this.crankDragAngle),
      Math.cos(angle - this.crankDragAngle)
    );
    this.crankDragAngle = angle;
  }

  updatePointerPosition(event) {
    const rect = this.canvas.getBoundingClientRect();
    if (!Number.isFinite(rect.width) || !Number.isFinite(rect.height)
      || rect.width <= 0 || rect.height <= 0
      || !Number.isFinite(event.clientX) || !Number.isFinite(event.clientY)) {
      return false;
    }
    this.pointer.x = (event.clientX - rect.left) * (this.canvas.width / rect.width);
    this.pointer.y = (event.clientY - rect.top) * (this.canvas.height / rect.height);
    return Number.isFinite(this.pointer.x) && Number.isFinite(this.pointer.y);
  }

  handlePointerDown(event) {
    if (event.button !== 0) return;
    this.onUserGesture?.();
    if (!this.updatePointerPosition(event)) return;
    this.pointer.down = true;
    this.pointer.pressed = true;
    this.pointer.crankDragging = this.isOnCrankHandle();
    if (this.pointer.crankDragging) this.crankDragAngle = this.getCrankPointerAngle();
    this.canvas.setPointerCapture(event.pointerId);
  }

  handlePointerUp() {
    this.pointer.down = false;
    this.pointer.crankDragging = false;
  }

  handlePointerCancel() {
    this.handlePointerUp();
  }

  handleWindowBlur() {
    this.keysDown.clear();
    this.pressedKeys.clear();
    this.handlePointerUp();
    this.pointer.pressed = false;
    this.crankDragDelta = 0;
  }

  isOnCrankHandle() {
    const dx = this.pointer.x - 292;
    const dy = this.pointer.y - 349;
    const distance = Math.hypot(dx, dy);
    return distance >= 14 && distance <= 82;
  }

  getCrankPointerAngle() {
    return Math.atan2(this.pointer.x - 292, 349 - this.pointer.y);
  }

  readFrame() {
    let crankDirection = 0;
    if (this.keysDown.has('a') || this.keysDown.has('arrowleft')) crankDirection -= 1;
    if (this.keysDown.has('d') || this.keysDown.has('arrowright')) crankDirection += 1;

    const levelSelection = [...this.pressedKeys]
      .map((key) => LEVEL_KEYS.get(key))
      .find((index) => index !== undefined);
    const controls = {
      crankDirection,
      crankDragging: this.pointer.crankDragging,
      crankDragDelta: this.crankDragDelta,
      levelSelection,
      collisionDebugToggle: this.pressedKeys.has('c'),
      mirrorToggle: this.pressedKeys.has('m'),
      mirrorToggles: ['j', 'k', 'l', 'i'].map((key) => this.pressedKeys.has(key)),
      pauseToggle: this.pressedKeys.has('escape'),
      pointer: { ...this.pointer }
    };
    this.pressedKeys.clear();
    this.pointer.pressed = false;
    this.crankDragDelta = 0;
    return controls;
  }
}
