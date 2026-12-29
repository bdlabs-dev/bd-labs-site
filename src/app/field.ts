import monogramRows from './monogram-rows.json';

const { sin, cos, PI } = Math;
const turn = 2 * PI;
const colors = [
  '#0d337d',
  '#16469b',
  '#115acb',
  '#1266f5',
  '#2d7bff',
  '#4495ff',
  '#53a8ff',
  '#6fc1ff',
  '#8aceff',
  '#a7e2ff',
  '#c3f3ff',
  '#f0fcff',
];

// Keep the staggered grid and original sampling order for angle sorting.
const columns = [2, 4.6].map((start) => {
  const xs: number[] = [];
  for (let px = start; px < 542; px += 5.2) xs.push(px - 271);
  return xs;
});

// Each pair of columns describes a filled span of the 542 × 412 BD mark.
const targets: { dx: number; dy: number; angle: number }[] = [];
for (const [row, spans] of monogramRows.entries()) {
  const dy = 2 + row * 4.5 - 206;
  const xs = columns[row % 2];
  for (let i = 0; i < spans.length; i += 2) {
    for (let col = spans[i]; col < spans[i + 1]; col++) {
      const dx = xs[col];
      targets.push({ dx, dy, angle: Math.atan2(dy, dx) });
    }
  }
}

function ease(value: number) {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
}

export function createField(ctx: CanvasRenderingContext2D) {
  // Keep the staggered grid and original sampling order for angle sorting.
  const columns = [2, 4.6].map((start) => {
    const xs: number[] = [];
    for (let px = start; px < 542; px += 5.2) xs.push(px - 271);
    return xs;
  });

  // Each pair of columns describes a filled span of the 542 × 412 BD mark.
  const targets: { dx: number; dy: number; angle: number }[] = [];
  for (const [row, spans] of monogramRows.entries()) {
    const dy = 2 + row * 4.5 - 206;
    const xs = columns[row % 2];
    for (let i = 0; i < spans.length; i += 2) {
      for (let col = spans[i]; col < spans[i + 1]; col++) {
        const dx = xs[col];
        targets.push({ dx, dy, angle: Math.atan2(dy, dx) });
      }
    }
  }

  // A fixed seed keeps the same particles on every resize and reverse scroll.
  let seed = 1949134;
  function random() {
    seed = (1664525 * seed + 1013904223) >>> 0;
    return seed / 4294967296;
  }
  const particles = targets.map((_, i) => {
    const u = ((i % 180) * turn) / 180;
    const v = (Math.floor(i / 180) * turn) / Math.ceil(targets.length / 180);
    const a = u + 0.52 * sin(v) + 0.19 * sin(3 * u + v);
    return { a, v, angle: Math.atan2(sin(a), cos(a)), depth: random(), delay: random() };
  });
  // Pair nearby angles to keep the cloud's motion orderly.
  particles.sort((a, b) => a.angle - b.angle);
  targets.sort((a, b) => a.angle - b.angle);
  const dots = particles.map(({ a, v, depth, delay }, i) => {
    const { dx, dy } = targets[i];
    const tone = 6.1 - (4.9 * dy) / 412 + random() * 2.2 + 1.4 * cos(dx / 67 + dy / 117);
    return {
      a,
      v,
      depth,
      delay,
      dx,
      dy,
      tone,
      lane: Math.floor(random() * 6) / 10 + random() * 0.05,
    };
  });
  const batches = colors.map((): number[] => []);

  function glow(x: number, y: number, radius: number, color: string) {
    const light = ctx.createRadialGradient(x, y, 0, x, y, radius);
    light.addColorStop(0, color);
    light.addColorStop(1, '#125eff00');
    ctx.fillStyle = light;
    ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
  }

  return function draw(
    width: number,
    height: number,
    stage: number,
    x: number,
    y: number,
    size: number,
  ) {
    if (width <= 0 || height <= 0 || size <= 0) return;
    const phase = (turn * stage) / 3;
    const mobile = width < 670;
    const open = ease(stage / 0.92);
    const release = ease((stage - 2.14) / 0.84);
    const scaleX = width * ((mobile ? 0.52 : 0.43) + 0.1 * open - 0.034 * release);
    const scaleY = height * ((mobile ? 0.44 : 0.56) + 0.072 * open - 0.028 * release);

    // Both the thin lines and the loose dots follow this distorted ellipse.
    function rim(a: number, d: number) {
      const r =
        0.79 +
        0.62 * d +
        0.071 * sin(4 * a + 1.74 * phase + 3.9 * d) +
        0.084 * cos(3 * a - 1.16 * phase + 5.4 * d) +
        0.087 * sin(2 * a + 5.3 * d + phase);
      return { x: width / 2 + scaleX * r * cos(a), y: height * 0.512 + scaleY * r * sin(a) };
    }

    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i <= 76; i++) {
      const d = i / 76;
      const bright = i === 0 || i === 41;
      ctx.globalAlpha =
        (0.92 - 0.42 * open + 0.15 * release) *
        (bright ? 1 : 0.25 + 0.33 * cos(d * turn - 0.92) ** 6);
      ctx.lineWidth = bright ? 1 : 0.72;
      ctx.strokeStyle = bright ? '#438efd' : '#1669ff';
      ctx.beginPath();
      for (let j = 0; j < 240; j++) {
        const point = rim((j * turn) / 240, d);
        ctx.lineTo(point.x, point.y);
      }
      ctx.closePath();
      ctx.stroke();
      if (i % 12 === 0) {
        const spark = rim((i + 1) * 1.73 + phase * 0.66, d);
        ctx.globalAlpha = 0.95;
        glow(spark.x, spark.y, 14, '#139aff99');
        glow(spark.x, spark.y, 3, '#ffffff');
      }
    }

    const spin = stage * 1.412;
    const rotation = spin * 0.85 - 0.68;
    const cosRotation = cos(rotation);
    const sinRotation = sin(rotation);
    const vortex = open * (1 - ease(stage - 1));
    ctx.globalAlpha = 0.38 * vortex;
    ctx.strokeStyle = '#549cff';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      const radius = size * (0.46 + i * 0.018);
      ctx.ellipse(x, y, radius, radius * (0.9 - i * 0.2), -0.7 + i * 0.13 + spin * 0.42, 0, turn);
      ctx.stroke();
    }
    ctx.globalAlpha = 0.4 + 0.6 * (open - release);
    glow(x, y, size * 0.64, '#105afa33');

    // The three weights always add to one. Only the scroll position drives them.
    for (const batch of batches) batch.length = 0;
    for (const dot of dots) {
      const { a, v, delay, depth } = dot;
      const arrival = ease((stage - 0.155 * delay) / 0.814);
      const attach = ease((stage - 1.048 - 0.19 * delay) / 0.701);
      const leave = ease((stage - 2.096 - 0.15 * depth) / 0.721);
      const edge = 1 - arrival + leave;
      const cloud = arrival - attach;
      const mark = attach - leave;
      const home = rim(a + 0.64 * stage, dot.lane);
      const twist = a + 0.32 * sin(2 * a + v + 0.4 * spin);
      const b = v + 2 * a + spin;
      const r = 102 + 44 * cos(b) + 13 * cos(3 * a + 1.4 + spin) + 5 * sin(4 * a + 2 * v);
      const sinTwist = sin(twist);
      const u = r * cos(twist);
      const w = r * sinTwist * 0.78 + 29 * sin(b) + 15 * sin(2 * a + spin);
      const z = r * sinTwist * 0.45 - 43 * sin(b);
      const scale = (size / 345) * (1 + z * 0.0015);
      const vx = (u * cosRotation - w * sinRotation) * scale;
      const vy = (u * sinRotation + w * cosRotation) * scale;
      const drift = size * 0.43 * mark * (1 - mark);
      const px =
        x +
        (home.x - x) * edge +
        vx * cloud +
        ((dot.dx * size) / 542) * mark +
        drift * (depth - 0.5);
      const py =
        y +
        (home.y - y) * edge +
        vy * cloud +
        ((dot.dy * size) / 542) * mark +
        drift * (delay - 0.5);
      const light = Math.max(0, 0.57 + z * 0.005 + 0.24 * sin(3 * a + v + spin));
      const tone = Math.floor(light * 10.4 * (1 - mark) + dot.tone * mark);
      const radius =
        edge * (0.28 + 0.65 * depth) + cloud * scale * (0.35 + 1.1 * light) + (mark * size) / 300;
      batches[Math.min(colors.length - 1, tone)].push(px, py, radius);
    }

    // Draw all particles of the same color in a single pass.
    batches.forEach((batch, i) => {
      ctx.beginPath();
      ctx.fillStyle = colors[i];
      for (let j = 0; j < batch.length; j += 3) {
        const px = batch[j],
          py = batch[j + 1],
          radius = batch[j + 2];
        ctx.moveTo(px + radius, py);
        ctx.arc(px, py, radius, 0, turn);
      }
      ctx.fill();
    });
    ctx.restore();
  };
}
