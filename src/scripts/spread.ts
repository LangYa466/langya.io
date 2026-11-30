// Blocks are tethered to their place: pull one and it follows with rubber-band
// resistance; let go and a spring carries the release velocity back home.
// Name letters widen and thicken with speed and when the pointer comes near.

const STEP_S = 1 / 60;
const MAX_STEPS_PER_FRAME = 4;
const SPRING_RESPONSE_S = 0.4;
const SPRING_DAMPING_RATIO = 0.8;
const STIFFNESS = ((2 * Math.PI) / SPRING_RESPONSE_S) ** 2;
const DAMPING = (4 * Math.PI * SPRING_DAMPING_RATIO) / SPRING_RESPONSE_S;
const LEASH_PX = 320;
const RUBBER_BAND = 0.55;
const SWING_DEG_PER_PX = 0.06;
const DRAG_THRESHOLD_PX = 6;
const VELOCITY_WINDOW_MS = 80;
const HOP_SPEED = 900;
const REST_PX = 0.1;
const REST_SPEED = 5;

const KINETIC_FULL_SPEED = 1200;
const KINETIC_REACH_PX = 260;
const KINETIC_SMOOTHING = 0.12;
const KINETIC_SETTLED = 0.002;
const ENTRANCE_HOLD_MS = 250;
const ENTRANCE_STAGGER_MS = 90;
const STRETCH_MIN = 50;
const STRETCH_MAX = 150;
const WEIGHT_MIN = 700;
const WEIGHT_MAX = 900;

interface Piece {
  el: HTMLElement;
  tilt: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  glyph: boolean;
  energy: number;
  stretch: number;
  excitedUntil: number;
  centerX: number;
  centerY: number;
}

interface Sample {
  t: number;
  x: number;
  y: number;
}

interface Grab {
  piece: Piece;
  pointerId: number;
  startClientX: number;
  startClientY: number;
  startPullX: number;
  startPullY: number;
  moved: boolean;
  samples: Sample[];
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
// Apple's rubber-band curve: the further the pull, the less the block follows.
const band = (pull: number) => (pull * LEASH_PX * RUBBER_BAND) / (LEASH_PX + RUBBER_BAND * Math.abs(pull));
const unband = (offset: number) => {
  const size = Math.min(Math.abs(offset), LEASH_PX - 1);
  return (Math.sign(offset) * size * LEASH_PX) / (RUBBER_BAND * (LEASH_PX - size));
};

export async function startSpread(root: HTMLElement): Promise<void> {
  // Glyph widths depend on the variable font; wait so the entrance runs on real metrics.
  await document.fonts.ready;
  root.classList.add('is-live');

  const start = performance.now();
  let glyphIndex = 0;
  const pieces: Piece[] = [...root.querySelectorAll<HTMLElement>('[data-piece]')].map((el) => {
    const glyph = el.hasAttribute('data-glyph');
    const excitedUntil = glyph ? start + ENTRANCE_HOLD_MS + glyphIndex++ * ENTRANCE_STAGGER_MS : 0;
    return {
      el,
      tilt: parseFloat(getComputedStyle(el).getPropertyValue('--tilt')) || 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      glyph,
      energy: 0,
      stretch: -1,
      excitedUntil,
      centerX: 0,
      centerY: 0,
    };
  });
  const pieceByEl = new Map(pieces.map((piece) => [piece.el, piece]));

  // Resting centers in page coordinates, for pointer proximity.
  const measure = () => {
    for (const piece of pieces) {
      const rect = piece.el.getBoundingClientRect();
      piece.centerX = rect.left + scrollX + rect.width / 2 - piece.x;
      piece.centerY = rect.top + scrollY + rect.height / 2 - piece.y;
    }
  };
  measure();
  new ResizeObserver(measure).observe(root);

  let grab: Grab | null = null;
  let pointer: { x: number; y: number } | null = null;
  let suppressClickOn: Element | null = null;
  let frame = 0;
  let last = 0;
  let pending = 0;

  const render = (now: number): boolean => {
    let busy = grab !== null;
    for (const piece of pieces) {
      piece.el.style.transform = `translate3d(${piece.x}px, ${piece.y}px, 0) rotate(${piece.tilt + piece.x * SWING_DEG_PER_PX}deg)`;
      if (piece.x !== 0 || piece.y !== 0) busy = true;
      if (!piece.glyph) continue;

      const fromSpeed = clamp(Math.hypot(piece.vx, piece.vy) / KINETIC_FULL_SPEED, 0, 1);
      const fromPointer = pointer
        ? clamp(1 - Math.hypot(pointer.x - piece.centerX - piece.x, pointer.y - piece.centerY - piece.y) / KINETIC_REACH_PX, 0, 1)
        : 0;
      const target = now < piece.excitedUntil ? 1 : Math.max(fromSpeed, fromPointer);
      piece.energy += (target - piece.energy) * KINETIC_SMOOTHING;
      if (Math.abs(target - piece.energy) > KINETIC_SETTLED || now < piece.excitedUntil) busy = true;

      const stretch = Math.round(STRETCH_MIN + (STRETCH_MAX - STRETCH_MIN) * piece.energy);
      if (stretch !== piece.stretch) {
        piece.stretch = stretch;
        piece.el.style.fontStretch = `${stretch}%`;
        piece.el.style.fontWeight = String(Math.round(WEIGHT_MIN + (WEIGHT_MAX - WEIGHT_MIN) * piece.energy));
      }
    }
    return busy;
  };

  const step = () => {
    for (const piece of pieces) {
      if (grab?.piece === piece) continue;
      piece.vx += (-STIFFNESS * piece.x - DAMPING * piece.vx) * STEP_S;
      piece.vy += (-STIFFNESS * piece.y - DAMPING * piece.vy) * STEP_S;
      piece.x += piece.vx * STEP_S;
      piece.y += piece.vy * STEP_S;
      if (Math.hypot(piece.x, piece.y) < REST_PX && Math.hypot(piece.vx, piece.vy) < REST_SPEED) {
        piece.x = piece.y = piece.vx = piece.vy = 0;
      }
    }
  };

  const tick = (now: number) => {
    pending += Math.min(now - last, (MAX_STEPS_PER_FRAME * STEP_S * 1000));
    last = now;
    while (pending >= STEP_S * 1000) {
      step();
      pending -= STEP_S * 1000;
    }
    frame = render(now) ? requestAnimationFrame(tick) : 0;
  };

  // The loop sleeps once everything is at rest; input wakes it.
  const wake = () => {
    if (frame || document.hidden) return;
    last = performance.now();
    pending = 0;
    frame = requestAnimationFrame(tick);
  };
  wake();

  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    frame = 0;
    wake();
  });

  root.addEventListener('pointerdown', (event) => {
    if (grab || event.button !== 0) return;
    const el = (event.target as Element).closest<HTMLElement>('[data-piece]');
    const piece = el ? pieceByEl.get(el) : undefined;
    if (!piece) return;
    event.preventDefault();
    // Capture on the block itself so a tap still produces a click on a link.
    piece.el.setPointerCapture(event.pointerId);
    piece.el.dataset.held = '';
    // Grabbing mid-flight continues from where the block is, not from home.
    grab = {
      piece,
      pointerId: event.pointerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startPullX: unband(piece.x),
      startPullY: unband(piece.y),
      moved: false,
      samples: [{ t: event.timeStamp, x: piece.x, y: piece.y }],
    };
    piece.vx = piece.vy = 0;
    wake();
  });

  root.addEventListener('pointermove', (event) => {
    pointer = { x: event.clientX + scrollX, y: event.clientY + scrollY };
    wake();
    if (!grab || event.pointerId !== grab.pointerId) return;
    const dx = event.clientX - grab.startClientX;
    const dy = event.clientY - grab.startClientY;
    if (!grab.moved && Math.hypot(dx, dy) > DRAG_THRESHOLD_PX) grab.moved = true;
    const { piece, samples } = grab;
    piece.x = band(grab.startPullX + dx);
    piece.y = band(grab.startPullY + dy);
    samples.push({ t: event.timeStamp, x: piece.x, y: piece.y });
    while (samples.length > 2 && event.timeStamp - samples[0].t > VELOCITY_WINDOW_MS) samples.shift();
    const first = samples[0];
    const seconds = Math.max((event.timeStamp - first.t) / 1000, STEP_S);
    // Kept while held so the letter stretches with the drag; the spring takes it over on release.
    piece.vx = (piece.x - first.x) / seconds;
    piece.vy = (piece.y - first.y) / seconds;
  });

  root.addEventListener('pointerleave', () => {
    pointer = null;
  });

  const release = (event: PointerEvent) => {
    // A finger lifted off the glass is no longer near anything.
    if (event.pointerType !== 'mouse') pointer = null;
    if (!grab || event.pointerId !== grab.pointerId) return;
    const { piece, moved, samples } = grab;
    grab = null;
    delete piece.el.dataset.held;
    // Held still before letting go: no throw.
    if (event.timeStamp - samples[samples.length - 1].t > VELOCITY_WINDOW_MS) piece.vx = piece.vy = 0;
    if (moved) {
      suppressClickOn = piece.el;
    } else if (!(piece.el instanceof HTMLAnchorElement)) {
      // A tap on a block that is not a link makes it hop.
      piece.vx = 0;
      piece.vy = -HOP_SPEED;
    }
    wake();
  };
  root.addEventListener('pointerup', release);
  root.addEventListener('pointercancel', release);

  // A pull that ends on a link must not open it.
  root.addEventListener(
    'click',
    (event) => {
      const el = (event.target as Element).closest('[data-piece]');
      if (el && el === suppressClickOn) event.preventDefault();
      suppressClickOn = null;
    },
    true,
  );
}
