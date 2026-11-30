import Matter from 'matter-js';

const { Bodies, Body, Composite, Constraint, Engine } = Matter;

const STEP_MS = 1000 / 60;
const MAX_STEPS_PER_FRAME = 4;
const MAX_FRAME_GAP_MS = 100;
const MAX_SPEED = 40;
const DRAG_THRESHOLD_PX = 6;
const WALL_THICKNESS = 400;
const WALL_LENGTH = 40000;
const CEILING_Y = -4000;
const GLYPH_GAP_PX = 10;
const GLYPH_DENSITY = 0.004;
const PIECE_DENSITY = 0.0012;
const DROP_GAP_PX = 24;
const TILT_RANGE_DEG = 60;
const MAX_TILT_GRAVITY = 0.8;
const HOP_SPEED = 9;

interface Piece {
  el: HTMLElement;
  body: Matter.Body;
  width: number;
  height: number;
}

interface Grab {
  piece: Piece;
  constraint: Matter.Constraint;
  pointerId: number;
  startX: number;
  startY: number;
  moved: boolean;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
const spread = (range: number) => (Math.random() - 0.5) * range;

export async function startDesk(stage: HTMLElement): Promise<void> {
  // Key sizes depend on the web font; measure after it loads.
  await document.fonts.ready;
  stage.classList.add('is-live');

  const engine = Engine.create();
  let width = stage.clientWidth;
  let height = stage.clientHeight;

  const floor = Bodies.rectangle(0, 0, WALL_LENGTH, WALL_THICKNESS, { isStatic: true });
  const ceiling = Bodies.rectangle(0, 0, WALL_LENGTH, WALL_THICKNESS, { isStatic: true });
  const left = Bodies.rectangle(0, 0, WALL_THICKNESS, WALL_LENGTH, { isStatic: true });
  const right = Bodies.rectangle(0, 0, WALL_THICKNESS, WALL_LENGTH, { isStatic: true });
  const placeWalls = () => {
    Body.setPosition(floor, { x: width / 2, y: height + WALL_THICKNESS / 2 });
    Body.setPosition(ceiling, { x: width / 2, y: CEILING_Y - WALL_THICKNESS / 2 });
    Body.setPosition(left, { x: -WALL_THICKNESS / 2, y: 0 });
    Body.setPosition(right, { x: width + WALL_THICKNESS / 2, y: 0 });
  };
  placeWalls();

  const pieces: Piece[] = [...stage.querySelectorAll<HTMLElement>('[data-body]')].map((el) => {
    const pieceWidth = el.offsetWidth;
    const pieceHeight = el.offsetHeight;
    const radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
    const body = Bodies.rectangle(0, 0, pieceWidth, pieceHeight, {
      chamfer: { radius: Math.min(radius, pieceWidth / 2, pieceHeight / 2) },
      restitution: 0.2,
      friction: 0.5,
      frictionAir: 0.012,
      // Heavier name keys stay readable when lighter keys land on them.
      density: el.classList.contains('key--glyph') ? GLYPH_DENSITY : PIECE_DENSITY,
    });
    return { el, body, width: pieceWidth, height: pieceHeight };
  });
  const pieceByEl = new Map(pieces.map((piece) => [piece.el, piece]));
  Composite.add(engine.world, [floor, ceiling, left, right, ...pieces.map((piece) => piece.body)]);

  const place = (piece: Piece, x: number, y: number, angle: number) => {
    Body.setPosition(piece.body, { x: clamp(x, piece.width / 2, width - piece.width / 2), y });
    Body.setAngle(piece.body, angle);
    Body.setVelocity(piece.body, { x: 0, y: 0 });
    Body.setAngularVelocity(piece.body, 0);
  };

  // The name falls first as a row, everything else stacks above it and lands after.
  const drop = () => {
    const glyphs = pieces.filter((piece) => piece.el.classList.contains('key--glyph'));
    const others = pieces.filter((piece) => !glyphs.includes(piece));
    const rowWidth = glyphs.reduce((sum, piece) => sum + piece.width + GLYPH_GAP_PX, -GLYPH_GAP_PX);
    let x = (width - rowWidth) / 2;
    let top = 0;
    glyphs.forEach((piece, i) => {
      const y = -piece.height / 2 - DROP_GAP_PX - i * (piece.height * 0.6);
      place(piece, x + piece.width / 2, y, spread(0.12));
      top = Math.min(top, y - piece.height / 2);
      x += piece.width + GLYPH_GAP_PX;
    });
    for (const piece of others) {
      top -= piece.height + DROP_GAP_PX;
      place(piece, piece.width / 2 + Math.random() * (width - piece.width), top + piece.height / 2, spread(0.8));
    }
  };

  const render = () => {
    for (const { el, body, width: w, height: h } of pieces) {
      el.style.transform = `translate3d(${body.position.x - w / 2}px, ${body.position.y - h / 2}px, 0) rotate(${body.angle}rad)`;
    }
  };

  drop();
  render();

  let frame = 0;
  let last = performance.now();
  let pending = 0;
  const tick = (now: number) => {
    pending += Math.min(now - last, MAX_FRAME_GAP_MS);
    last = now;
    let steps = 0;
    while (pending >= STEP_MS && steps < MAX_STEPS_PER_FRAME) {
      for (const { body } of pieces) {
        if (body.speed > MAX_SPEED) {
          const scale = MAX_SPEED / body.speed;
          Body.setVelocity(body, { x: body.velocity.x * scale, y: body.velocity.y * scale });
        }
      }
      Engine.update(engine, STEP_MS);
      pending -= STEP_MS;
      steps += 1;
    }
    if (steps === MAX_STEPS_PER_FRAME) pending = 0;
    render();
    frame = requestAnimationFrame(tick);
  };
  frame = requestAnimationFrame(tick);

  document.addEventListener('visibilitychange', () => {
    cancelAnimationFrame(frame);
    if (document.hidden) return;
    last = performance.now();
    frame = requestAnimationFrame(tick);
  });

  new ResizeObserver(() => {
    width = stage.clientWidth;
    height = stage.clientHeight;
    placeWalls();
    for (const piece of pieces) {
      const { x, y } = piece.body.position;
      Body.setPosition(piece.body, {
        x: clamp(x, piece.width / 2, width - piece.width / 2),
        y: Math.min(y, height - piece.height / 2),
      });
    }
  }).observe(stage);

  let grab: Grab | null = null;
  let suppressClickOn: Element | null = null;
  let zTop = 1;

  const toStage = (event: PointerEvent) => {
    const rect = stage.getBoundingClientRect();
    return { x: clamp(event.clientX - rect.left, 0, width), y: clamp(event.clientY - rect.top, 0, height) };
  };

  stage.addEventListener('pointerdown', (event) => {
    if (grab || event.button !== 0) return;
    const el = (event.target as Element).closest<HTMLElement>('[data-body]');
    const piece = el ? pieceByEl.get(el) : undefined;
    if (!piece) return;
    event.preventDefault();
    const point = toStage(event);
    const constraint = Constraint.create({
      pointA: point,
      bodyB: piece.body,
      // Hold the key where it was grabbed, not by its center.
      pointB: { x: point.x - piece.body.position.x, y: point.y - piece.body.position.y },
      stiffness: 0.2,
      damping: 0.1,
      length: 0,
    });
    Composite.add(engine.world, constraint);
    // Capture on the key itself so a tap still produces a click on the link.
    piece.el.setPointerCapture(event.pointerId);
    piece.el.style.zIndex = String(++zTop);
    piece.el.dataset.held = '';
    grab = { piece, constraint, pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, moved: false };
  });

  stage.addEventListener('pointermove', (event) => {
    if (!grab || event.pointerId !== grab.pointerId) return;
    grab.constraint.pointA = toStage(event);
    if (!grab.moved && Math.hypot(event.clientX - grab.startX, event.clientY - grab.startY) > DRAG_THRESHOLD_PX) {
      grab.moved = true;
    }
  });

  const release = (event: PointerEvent) => {
    if (!grab || event.pointerId !== grab.pointerId) return;
    const { piece, constraint, moved } = grab;
    grab = null;
    Composite.remove(engine.world, constraint);
    delete piece.el.dataset.held;
    if (moved) {
      suppressClickOn = piece.el;
    } else if (!(piece.el instanceof HTMLAnchorElement)) {
      // A tap on a key that is not a link makes it hop.
      Body.setVelocity(piece.body, { x: spread(4), y: -HOP_SPEED });
      Body.setAngularVelocity(piece.body, spread(0.2));
    }
  };
  stage.addEventListener('pointerup', release);
  stage.addEventListener('pointercancel', release);

  // A drag that ends on a link must not open it.
  stage.addEventListener(
    'click',
    (event) => {
      const el = (event.target as Element).closest('[data-body]');
      if (el && el === suppressClickOn) event.preventDefault();
      suppressClickOn = null;
    },
    true,
  );

  stage.querySelector('[data-reset]')?.addEventListener('click', drop);

  // Tilting a phone sideways slides the keys; iOS needs a permission prompt, so it is skipped there.
  const orientation = window.DeviceOrientationEvent as unknown as { requestPermission?: unknown } | undefined;
  if (orientation && typeof orientation.requestPermission !== 'function' && matchMedia('(pointer: coarse)').matches) {
    addEventListener('deviceorientation', (event) => {
      if (event.gamma === null || screen.orientation?.angle !== 0) return;
      engine.gravity.x = clamp(event.gamma / TILT_RANGE_DEG, -MAX_TILT_GRAVITY, MAX_TILT_GRAVITY);
    });
  }
}
