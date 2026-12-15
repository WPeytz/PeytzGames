const tau = 2 * Math.PI,
  ink = "#121832";
function oval(c, x, y, r, b, color, line = 0, edge = ink, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, r, b, angle, 0, tau);
  c.fillStyle = color;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = edge;
    c.stroke();
  }
}
function shape(c, path, color, width = 0, edge = ink) {
  const p = new Path2D(path);
  c.fillStyle = color;
  c.fill(p);
  if (width) {
    c.strokeStyle = edge;
    c.lineWidth = width;
    c.stroke(p);
  }
}
function light(c, x, y, r, ...colors) {
  const g = c.createRadialGradient(x, y, 0, x, y, r);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function sparkle(c, x, y, size, color) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  shape(
    c,
    "M0 -1 Q.1 -.1 .77 0 Q.1 .1 0 1 Q-.1 .1 -.77 0 Q-.1 -.1 0 -1",
    color,
  );
  c.restore();
}
function monster(c, time, hurt, dx, dy, bite) {
  c.lineJoin = "round";
  const body = hurt
    ? ["#fff2bb", "#ff7462", "#b93466"]
    : ["#bcffbf", "#42efba", "#019eac"];
  oval(c, 0, 0, 100, 100, light(c, -32, -53, 155, ...body), 7, ink);
  oval(c, 0, 0, 96, 96, "transparent", 3, "#dafff994");
  oval(c, -39, -70, 18, 7, "#fff9", 0, ink, -0.54);
  oval(c, -61, -55, 5, 5, "#fffa");
  for (const sign of [-1, 1]) {
    const x = sign * 38;
    oval(c, x, -29, 24, 29, "#fffdfa", 5);
    oval(c, x + dx * 8, -25 + dy * 7, 13, 17, ink);
    oval(c, x - 4 + dx * 8, -32 + dy * 7, 5, 6, "white");
    oval(c, sign * 69, 1, 13, 7, "#ff9086", 0, ink, 0.18 * sign);
  }
  c.save();
  c.translate(0, 12);
  c.scale(1, bite);
  const mouth = "M-60 -3 Q-6 10 60 -3 C55 85 -55 85 -60 -3Z";
  shape(c, mouth, "#301638", 6);
  c.clip(new Path2D(mouth));
  oval(c, 6, 63, 46, 29, "#ff527b", 4);
  oval(c, -6, 44, 16, 5, "#ffa0aa");
  shape(c, "M-49 -7 L-35 22 L-20 -6 M18 -6 L33 22 L49 -7", "#fffee7", 3);
  c.restore();
}
export function cover(canvas) {
  if (!canvas) return;
  const c = canvas.getContext("2d");
  canvas.width = canvas.height = 1400;
  c.scale(2, 2);
  c.translate(350, 350);
  oval(
    c,
    0,
    0,
    348,
    348,
    light(c, 0, 0, 348, "#16ddcb55", "#0ab8ff24", "#008aff00"),
  );
  for (let i = 0; i < 2; i++)
    oval(
      c,
      0,
      0,
      315 - i * 18,
      177 - i * 19,
      "transparent",
      1.5,
      "#87f6ff33",
      -0.54,
    );
  c.save();
  c.translate(30, -79);
  c.rotate(-0.16);
  c.scale(1.95, 1.95);
  monster(c, 0, false, -0.47, 0.85, 1.2);
  c.restore();
  // Little globe with a skyline on its rim
  c.save();
  c.translate(-42, 169);
  c.rotate(0.19);
  for (let i = -5; i <= 5; i++) {
    c.save();
    c.rotate(i * 0.285);
    c.translate(0, -129);
    if (i === -3 || i === 2 || i === 3) {
      shape(c, "M-17 5 V-48 H17 V5Z", i === 2 ? "#ffbf57" : "#9bdcff", 4);
      for (let j = 0; j < 3; j++)
        for (let k of [-10, 3]) {
          c.fillStyle = "#324a84";
          c.fillRect(k, -40 + j * 13, 7, 8);
        }
    } else if (i === -1 || i === 4) {
      shape(c, "M-23 6 V-27 H23 V6Z", "#ffe4a0", 4);
      shape(c, "M-30 -25 L0 -53 L30 -25Z", "#ff6569", 4);
      c.fillStyle = ink;
      c.fillRect(-6, -18, 12, 20);
    } else {
      c.fillStyle = ink;
      c.fillRect(-4, -23, 8, 26);
      oval(c, 0, -29, 15, 22, "#29cb7a", 4);
      oval(c, -4, -36, 7, 10, "#b3f36b");
    }
    c.restore();
  }
  oval(
    c,
    0,
    0,
    134,
    134,
    light(c, -44, -63, 206, "#8effff", "#269aff", "#3540ad"),
    7,
  );
  c.clip();
  shape(
    c,
    "M-137 -31 Q-68 -127 -20 -99 T-12 -48 Q-38 -32 -26 -7 T-77 9 L-79 51 Q-95 75 -140 39Z M39 -145 Q17 -96 67 -79 T78 -27 Q30 -32 23 10 T59 63 L63 103 Q109 121 151 21 L150 -113Z M-36 62 Q-21 45 4 72 T-14 145 L-67 130Z",
    light(c, -42, -88, 225, "#e5ff83", "#79e752", "#139778"),
    5,
    "#176698",
  );
  oval(c, 0, 0, 127, 127, "transparent", 9, "#ffffff50");
  c.restore();
  // Orbiting moon
  c.save();
  c.translate(-236, -119);
  c.rotate(-0.42);
  oval(
    c,
    0,
    0,
    36,
    36,
    light(c, -12, -15, 55, "#fff595", "#ffa447", "#ef4763"),
    4,
  );
  shape(
    c,
    "M-35 -7 C-131 19 131 19 35 -7 C102 1 101 19 0 19 C-101 19 -102 1 -35 -7",
    "#ffd877",
    2,
  );
  c.restore();
  for (const [x, y, s] of [
    [-147, -202, 15],
    [199, -225, 19],
    [257, -103, 8],
    [217, 124, 23],
    [-258, 87, 19],
    [175, 230, 9],
    [-201, 211, 8],
    [-194, -38, 8],
  ])
    sparkle(c, x, y, s, "#ffe081");
  for (let i = 0; i < 28; i++) {
    let a = i * 2.4,
      r = 243 + 55 * Math.sin(i * 87);
    oval(
      c,
      Math.cos(a) * r,
      Math.sin(a) * r,
      3,
      3,
      i % 2 ? "#fff9" : "#88faff",
    );
  }
}
export function player(c, p, time, cam, w, h, sx, sy) {
  let x = (p.x - cam.x) * cam.zoom + w / 2 + sx,
    y = (p.y - cam.y) * cam.zoom + h / 2 + sy;
  const r = p.radius * cam.zoom * p.scalePop,
    speed = Math.hypot(p.vx, p.vy),
    v = Math.max(1, speed);
  c.save();
  c.translate(x, y);
  if (speed > 5) {
    for (let j = 1; j <= 6; j++) {
      const t = (time * 3 + j / 6) % 1;
      oval(
        c,
        (-p.vx / v) * r * (1 + 1.7 * t),
        (-p.vy / v) * r * (1 + 1.7 * t),
        r * 0.45 * (1 - t),
        r * 0.45 * (1 - t),
        "#93ffe86b",
      );
    }
  }
  oval(c, 0, r * 0.26, r * 1.08, r * 0.97, "#10224355");
  c.scale(r / 100, r / 100);
  oval(c, 0, 0, 106, 106, "#fff", 3, "#f8ffed");
  monster(
    c,
    time,
    p.invuln > 0,
    p.vx / v,
    p.vy / v,
    speed > 5 ? 0.79 + 0.29 * Math.sin(time * 16) : 0.8,
  );
  c.restore();
}
const tiles = [];
export function terrain(c, x, y, region, index, zoom, w, h) {
  const rad = region.rOuter * zoom;
  if (rad < Math.hypot(x - w / 2, y - h / 2) - Math.hypot(w, h) / 2) return;
  if (!tiles[index]) {
    const tile = document.createElement("canvas");
    tile.width = tile.height = 512;
    const ctx = tile.getContext("2d");
    ctx.fillStyle = [
      "#369b73",
      "#ac6349",
      "#698392",
      "#526382",
      "#257969",
      "#565183",
    ][index];
    ctx.fillRect(0, 0, 512, 512);
    let seed = 187;
    function rnd() {
      return (seed = (seed * 16807) % 2147483647) / 2147483647;
    }
    if (index === 0 || index >= 4) {
      for (let i = 0; i < 60; i++)
        oval(
          ctx,
          rnd() * 512,
          rnd() * 512,
          18 + rnd() * 45,
          12 + rnd() * 21,
          i % 2 ? "#b9ff9812" : "#12335312",
        );
      for (let i = 0; i < 120; i++) {
        ctx.save();
        ctx.translate(rnd() * 512, rnd() * 512);
        shape(
          ctx,
          "M-7 -4 L-2 2 L1 -7 L2 2 L8 -3 L4 4 L-3 4Z",
          i % 2 ? "#1a39442e" : "#d7ff9a38",
        );
        ctx.restore();
      }
    } else {
      const dy = index === 1 ? 32 : 64,
        dx = index === 1 ? 256 : 64;
      for (let j = 0; j < 512; j += dy)
        for (let k = (-((j / dy) % 2) * dx) / 2; k < 512; k += dx) {
          ctx.fillStyle = "#19283744";
          ctx.fillRect(k, j, dx, dy);
          ctx.fillStyle = rnd() > 0.5 ? "#ffffff49" : "#ffffff37";
          ctx.fillRect(k + 1, j + 1, dx - 2, dy - 2);
          ctx.fillStyle = "#fff2";
          ctx.fillRect(k + 1, j + 1, dx - 2, 2);
        }
    }
    for (let i = 0; i < 3000; i++) {
      ctx.fillStyle = i % 2 ? "#fff1" : "#11234515";
      ctx.fillRect(rnd() * 512, rnd() * 512, 2, 2);
    }
    tiles[index] = tile;
  }
  const pattern = c.createPattern(tiles[index], "repeat");
  const scale = Math.max(0.35, Math.min(2, rad / 1500));
  pattern.setTransform(new DOMMatrix().translate(x, y).scale(scale));
  c.fillStyle = pattern;
  c.beginPath();
  c.arc(x, y, rad, 0, tau);
  c.fill();
  c.lineWidth = 5;
  c.strokeStyle = "#e6ffbd7d";
  c.stroke();
}
export function lanes(c, x, y, r, width) {
  c.save();
  c.lineWidth = Math.max(1, width * 0.06);
  c.strokeStyle = "#ffdc85ad";
  c.setLineDash([width * 0.36, width * 0.3]);
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.stroke();
  c.restore();
}
