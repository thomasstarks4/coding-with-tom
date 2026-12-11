/* The trail print is drawn locally so it is also available in the offline app. */
(() => {
  "use strict";

  const canvas = document.getElementById("trail-art");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  const paper = document.createElement("canvas");
  const print = paper.getContext("2d");
  if (!ctx || !print) return;

  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  const grain = document.createElement("canvas");
  grain.width = grain.height = 96;
  const grainContext = grain.getContext("2d");
  let seed = 31;
  for (let i = 0; i < 760; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const x = seed % 96;
    const y = (seed >>> 13) % 96;
    grainContext.fillStyle = i % 3 ? "rgba(244,234,197,.12)" : "rgba(4,32,35,.17)";
    grainContext.fillRect(x, y, i % 11 ? 1 : 2, 1);
  }

  const path = data => new Path2D(data);
  const farRidge = path("M-2200 330 L-120 217 L20 208 L66 185 L86 188 L124 161 L153 170 L205 132 L224 142 L247 127 L266 130 L312 93 L323 100 L339 88 L375 115 L394 107 L437 130 L480 105 L511 110 L557 84 L574 89 L593 76 L615 87 L633 85 L656 103 L684 94 L760 132 V350 H-2200Z");
  const middleRidge = path("M-2200 350 L-80 232 L40 233 L96 205 L116 207 L163 179 L180 181 L206 160 L218 161 L272 113 L284 125 L293 123 L332 161 L356 155 L387 173 L417 162 L432 162 L485 132 L507 140 L539 128 L564 138 L593 130 L621 144 L647 143 L708 173 L765 177 V350Z");
  const foothill = path("M-2200 340 L-110 237 Q-10 222 71 239 Q124 249 173 224 Q215 201 253 196 Q297 190 338 198 Q364 202 391 195 Q434 178 463 176 Q493 174 517 163 Q544 151 582 159 Q623 173 665 165 Q702 158 748 169 V350Z");
  const nearHill = path("M-2200 340 L-90 254 Q-6 231 51 240 Q98 247 151 266 Q203 284 246 268 Q305 245 341 223 Q404 183 458 182 Q487 181 518 167 Q544 155 572 163 Q641 190 748 159 V350Z");
  const snow = [
    "M225 143 247 127 266 130 312 93 295 116 278 132 269 131 259 138 248 134Z",
    "M312 93 323 100 339 88 327 107 320 105 308 111 315 100Z",
    "M538 100 557 84 574 89 593 76 585 88 575 93 562 91 554 98 554 90Z",
    "M220 158 272 113 260 137 249 147 253 136 242 144 237 143Z",
    "M272 113 284 125 293 123 309 139 297 133 291 134 280 126 283 135Z",
  ].map(path);

  // A tapered ribbon follows the same sampled switchbacks as the progress marker.
  const trail = [{ x: 540, y: 165 }];
  const turns = [
    [521, 172, 481, 174, 469, 182], [450, 195, 518, 195, 497, 209],
    [480, 221, 408, 224, 380, 239], [349, 255, 390, 267, 350, 291],
    [333, 302, 311, 312, 278, 325],
  ];
  for (const [x1, y1, x2, y2, x3, y3] of turns) {
    const start = trail[trail.length - 1];
    for (let i = 1; i <= 20; i++) {
      const t = i / 20;
      const u = 1 - t;
      trail.push({
        x: u ** 3 * start.x + 3 * u ** 2 * t * x1 + 3 * u * t ** 2 * x2 + t ** 3 * x3,
        y: u ** 3 * start.y + 3 * u ** 2 * t * y1 + 3 * u * t ** 2 * y2 + t ** 3 * y3,
      });
    }
  }
  const edges = trail.map((point, index) => {
    const prev = trail[Math.max(0, index - 1)];
    const next = trail[Math.min(trail.length - 1, index + 1)];
    const dx = next.x - prev.x;
    const dy = next.y - prev.y;
    const radius = .62 + 12 * (index / (trail.length - 1)) ** 2.5;
    const normal = radius / Math.hypot(dx, dy);
    return [[point.x - dy * normal, point.y + dx * normal], [point.x + dy * normal, point.y - dx * normal]];
  });

  function fill(shape, colour) {
    print.fillStyle = colour;
    print.fill(shape);
  }

  function pine(x, y, height) {
    print.save();
    print.translate(x, y);
    print.scale(height / 25, height / 25);
    fill(path("M-.7 0 V-4 L-5.3-3 -2.5-8 -5-7 -2.5-12 -4-11 -1.6-16 -2.7-15 0-25 2.1-17 1.5-17 3.8-12 2.3-12 4.8-8 2.7-8 5.5-4 1-5 1 0Z"), "#123d3c");
    print.restore();
  }

  let width = 0, height = 0, ratio = 1, scale = 1, left = 0, top = 0;
  let target = 0, current = 0, from = 0, movedAt = 0, appearedAt;
  let frame = 0, seen = false;

  function drawPrint() {
    print.setTransform(ratio, 0, 0, ratio, 0, 0);
    const sky = print.createLinearGradient(0, height * .5, width, 0);
    sky.addColorStop(0, "#103c3b");
    sky.addColorStop(.38, "#124442");
    sky.addColorStop(.76, "#38756a");
    sky.addColorStop(1, "#235958");
    print.fillStyle = sky;
    print.fillRect(0, 0, width, height);
    print.save();
    print.translate(left, top);
    print.scale(scale, scale);

    const sx = 479, sy = 96, radius = 59;
    print.strokeStyle = "rgba(241,213,153,.22)";
    print.lineWidth = .8;
    for (const r of [68, 82, 105]) {
      print.beginPath();
      print.arc(sx, sy, r, Math.PI * 1.02, Math.PI * 2.07);
      print.stroke();
    }
    print.save();
    print.beginPath();
    print.arc(sx, sy, radius, 0, Math.PI * 2);
    print.clip();
    const sun = print.createLinearGradient(0, sy - radius, 0, sy + radius);
    sun.addColorStop(0, "#ffe6a4");
    sun.addColorStop(.56, "#ffc77f");
    sun.addColorStop(1, "#ef9a67");
    print.fillStyle = sun;
    print.fillRect(sx - radius, sy - radius, radius * 2, radius * 2);
    print.fillStyle = "rgba(183,115,70,.32)";
    for (let y = sy + 3; y < sy + radius; y += 5) print.fillRect(sx - radius, y, radius * 2, .72);
    print.restore();

    print.fillStyle = "rgba(229,226,181,.3)";
    for (const [x, y, length] of [[231, 56, 44], [254, 61, 36], [354, 34, 28], [564, 54, 56], [595, 58, 21], [650, 92, 36]]) {
      print.fillRect(x, y, length, .85);
    }
    fill(farRidge, "#88a99a");
    for (const shape of snow.slice(0, 3)) fill(shape, "#c1c6a4");
    fill(middleRidge, "#52887d");
    fill(path("M272 113 263 144 273 138 259 166 279 153 284 166 302 169 311 184 343 190 327 158 293 123 284 125Z"), "#376c67");
    for (const shape of snow.slice(3)) fill(shape, "#adc3a7");
    fill(foothill, "#386e61");
    fill(nearHill, "#1d524b");

    print.save();
    print.clip(nearHill);
    for (let i = 0; i < 11; i++) {
      const rise = i * 8.2;
      print.strokeStyle = i % 3 ? "rgba(126,164,124,.33)" : "rgba(153,179,132,.45)";
      print.lineWidth = i % 3 ? .6 : .9;
      print.beginPath();
      print.moveTo(64, 265 + rise);
      print.bezierCurveTo(253, 342 + rise, 314, 210 + rise * .67, 449, 192 + rise * .57);
      print.bezierCurveTo(525, 184 + rise * .65, 525, 153 + rise, 603, 184 + rise);
      print.bezierCurveTo(648, 200 + rise, 706, 194 + rise, 744, 178 + rise);
      print.stroke();
    }
    print.restore();
    for (const [x, y, h] of [[129, 262, 17], [135, 263, 14], [140, 264, 23], [148, 266, 13], [154, 268, 18],
      [592, 168, 12], [598, 170, 15], [605, 172, 10], [633, 175, 14], [640, 175, 19], [648, 176, 12]]) pine(x, y, h);
    fill(path("M473 325 Q534 278 580 272 Q626 270 654 247 Q690 219 748 217 V350Z"), "#113e3c");
    for (const [x, y, h] of [[589, 274, 19], [596, 272, 28], [604, 270, 32], [616, 268, 25], [637, 258, 19],
      [658, 245, 25], [666, 241, 39], [677, 234, 47], [688, 231, 32], [695, 231, 42]]) pine(x, y, h);

    print.fillStyle = "#e8dfb7";
    print.fillRect(539.4, 149, 1.15, 16);
    fill(path("M540.5 149 L552 151.3 L540.5 155.7Z"), "#ffc276");
    print.restore();
    print.fillStyle = print.createPattern(grain, "repeat");
    print.fillRect(0, 0, width, height);
  }

  const ease = t => 1 - (1 - t) ** 3;

  function draw(now) {
    frame = 0;
    if (!width || !height) return;
    if (appearedAt === undefined) appearedAt = now;
    const reveal = reducedMotion.matches ? 1 : ease(Math.min(1, (now - appearedAt) / 850));
    const move = !seen || reducedMotion.matches ? 1 : ease(Math.min(1, Math.max(0, now - movedAt) / 550));
    current = from + (target - from) * move;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.drawImage(paper, 0, 0);
    ctx.setTransform(ratio * scale, 0, 0, ratio * scale, ratio * left, ratio * top);

    const first = Math.round((1 - reveal) * (edges.length - 1));
    const road = ctx.createLinearGradient(0, 165, 0, 315);
    road.addColorStop(0, "#ffdc98");
    road.addColorStop(1, "#df9857");
    ctx.fillStyle = road;
    ctx.beginPath();
    ctx.moveTo(...edges[first][0]);
    for (let i = first + 1; i < edges.length; i++) ctx.lineTo(...edges[i][0]);
    for (let i = edges.length - 1; i >= first; i--) ctx.lineTo(...edges[i][1]);
    ctx.closePath();
    ctx.fill();

    const position = (1 - current) * (trail.length - 1) * .78;
    const i = Math.floor(position);
    const t = position - i;
    const point = trail[i], next = trail[i + 1];
    const x = point.x + (next.x - point.x) * t, y = point.y + (next.y - point.y) * t;
    ctx.globalAlpha = reveal;
    ctx.fillStyle = "#174b45";
    ctx.strokeStyle = "#fff0c7";
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(x, y, 4.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.globalAlpha = 1;

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    const shade = ctx.createLinearGradient(0, 0, width, 0);
    shade.addColorStop(0, "#103c3b");
    shade.addColorStop(width < 560 ? .24 : .29, "rgba(16,60,59,.95)");
    shade.addColorStop(width < 560 ? .62 : .51, "rgba(16,60,59,.30)");
    shade.addColorStop(.76, "rgba(16,60,59,0)");
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, height);
    seen = true;
    if (reveal < 1 || move < 1) schedule();
  }

  function schedule() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(draw);
  }

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const nextRatio = Math.min(window.devicePixelRatio || 1, 2);
    if (!rect.width || !rect.height || (width === rect.width && height === rect.height && ratio === nextRatio)) return;
    width = rect.width;
    height = rect.height;
    ratio = nextRatio;
    canvas.width = paper.width = Math.round(width * ratio);
    canvas.height = paper.height = Math.round(height * ratio);
    const compact = width < 560;
    scale = Math.min(width * (compact ? 1.04 : .81) / 700, height / 279);
    left = width - 700 * scale + (compact ? width * .09 : 0);
    top = height - 300 * scale;
    drawPrint();
    schedule();
  }

  window.PlannerLandscape = {
    setProgress(fraction) {
      if (!Number.isFinite(fraction)) return;
      const next = Math.max(0, Math.min(1, fraction));
      if (next === target) return;
      from = seen ? current : next;
      target = next;
      movedAt = performance.now();
      schedule();
    },
  };
  if (typeof ResizeObserver === "function") new ResizeObserver(resize).observe(canvas);
  window.addEventListener("resize", resize);
  reducedMotion.addEventListener("change", schedule);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) schedule(); });
  resize();
})();
