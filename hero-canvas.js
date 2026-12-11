// Hero canvas — Decision Architecture line field.
// A grid of subtle nodes connected by hairlines. The cursor acts as an
// "attention" point: lines whose midpoints are near the cursor brighten
// and slightly bend toward it, suggesting decision pathways converging
// on a focal moment. Calm, low-contrast, non-intrusive.
//
// Usage: place <canvas class="hero-canvas"></canvas> inside a section
// with position:relative. Optional data attributes:
//   data-density="0.6"   — multiplier for node count (default 1)
//   data-intensity="0.7" — multiplier for line/node alpha (default 1)
//   data-influence="200" — cursor radius in px (default 240)
//   data-field="ladder"  — which figure the field draws (default "grid"):
//       grid      the original node mesh
//       ladder    price levels, and one line held straight through them
//       inbound   points drifting past; a few reach the hub
//       rings     reach spreading out, and the boundary it has to cross
//       lattice   a regular lattice with a drifting one written over it
//       turns     a conversation taking turns either side of a thread
//       issues    the newsletter: one issue every other beat, on time, and
//                 the ones sent so far kept in a stack at one address
//   data-mask="right"    — fade the figure out towards the left, so it sits
//                          behind a text column without competing with it

(function () {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  if (window.innerWidth < 768) return;

  const canvases = document.querySelectorAll('canvas.hero-canvas, #heroCanvas');
  if (!canvases.length) return;

  canvases.forEach(initInstance);

  function initInstance(canvas) {
    const ctx = canvas.getContext('2d', { alpha: true });
    const densityMul = parseFloat(canvas.dataset.density) || 1;
    const intensityMul = parseFloat(canvas.dataset.intensity) || 1;
    const INFLUENCE = parseFloat(canvas.dataset.influence) || 240;
    const FIELD = canvas.dataset.field || 'grid';
    const MASKED = canvas.dataset.mask === 'right';
    // The named fields draw a figure, not a mesh. A figure has to stay
    // legible, so it holds its shape under the cursor and carries enough
    // ink to be read without one.
    const FIGURATIVE = FIELD !== 'grid';

    let DPR = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0;
    let nodes = [];
    let edges = [];
    let accents = [];

    // Fades the figure out to the left so it can sit behind a text column.
    function maskAt(x) {
      if (!MASKED) return 1;
      const f = x / W;
      if (f <= 0.22) return 0;
      if (f >= 0.84) return 1;
      const k = (f - 0.22) / 0.62;
      return k * k;
    }
    const mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999, active: false };

    // Tuning ----------------------------------------------------------------
    const baseGridX = 11, baseGridY = 7;
    const GRID_X = Math.max(5, Math.round(baseGridX * Math.sqrt(densityMul)));
    const GRID_Y = Math.max(4, Math.round(baseGridY * Math.sqrt(densityMul)));
    const JITTER = 0.28;
    const NODE_R = 1.2;
    const LINE_BASE_ALPHA = (FIGURATIVE ? 0.20 : 0.07) * intensityMul;
    const LINE_HOVER_ALPHA = 0.55 * intensityMul;
    const NODE_BASE_ALPHA = (FIGURATIVE ? 0.26 : 0.18) * intensityMul;
    const NODE_HOVER_ALPHA = 0.9 * intensityMul;
    const EDGE_DIST_FACTOR = 1.55;
    const PULL = FIGURATIVE ? 0.05 : 0.18;

    const LINE_COLOR = '201, 168, 76';
    const NODE_COLOR = '216, 209, 196';
    const FOCAL_COLOR = '201, 168, 76';

    function resize() {
      const rect = canvas.getBoundingClientRect();
      W = rect.width;
      H = rect.height;
      DPR = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = W * DPR;
      canvas.height = H * DPR;
      ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
      buildField();
    }

    function prand(i, j) {
      const s = Math.sin(i * 374.21 + j * 911.7) * 43758.5453;
      return s - Math.floor(s);
    }

    function addNode(x, y, seed) {
      nodes.push({ x: x, y: y, baseX: x, baseY: y,
                   phase: prand(seed, seed * 3 + 11) * Math.PI * 2 });
      return nodes.length - 1;
    }

    function buildField() {
      nodes = [];
      edges = [];
      accents = [];
      if (W < 10 || H < 10) return;
      const builder = {
        ladder: buildLadder, inbound: buildInbound, rings: buildRings,
        lattice: buildLattice, turns: buildTurns, ticks: buildTicks,
        path: buildPath, leaving: buildLeaving, converge: buildConverge,
        issues: buildIssues,
      }[FIELD];
      if (builder) { builder(); return; }
      buildGrid();
    }

    // Writing. Marks on a line, accumulating: sparse at the left, tighter
    // and tighter toward the right, where the recent work sits.
    function buildTicks() {
      const axis = H * 0.5;
      const N = Math.max(22, Math.round(54 * Math.sqrt(densityMul)));
      const span = Math.log(10);
      for (let i = 0; i < N; i++) {
        const t = Math.log(1 + 9 * (i / (N - 1))) / span;
        const x = W * (0.015 + t * 0.975);
        const up = prand(i, 23) > 0.52;
        const len = H * (0.04 + prand(i, 41) * 0.19);
        const a = addNode(x, axis, i * 2);
        const b = addNode(x, axis + (up ? -len : len), i * 2 + 1);
        edges.push({ a: a, b: b });
      }
      accents.push({ type: 'line', x1: 0, y1: axis, x2: W, y2: axis, w: 1, a: 0.35 });
    }

    // "I can't hold my price." Rungs at every level, and one line held
    // straight through all of them.
    function buildLadder() {
      const ROWS = Math.max(9, Math.round(15 * Math.sqrt(densityMul)));
      for (let r = 0; r < ROWS; r++) {
        const y = H * (0.06 + (r + prand(r, 2) * 0.6) / ROWS * 0.88);
        const w = W * (0.16 + prand(r, 7) * 0.42);
        const x0 = W * 0.02 + prand(r, 11) * (W * 0.96 - w);
        const a = addNode(x0, y, r * 3);
        const b = addNode(x0 + w * 0.5, y, r * 3 + 1);
        const c = addNode(x0 + w, y, r * 3 + 2);
        edges.push({ a: a, b: b }, { a: b, b: c });
      }
      const hold = H * 0.52;
      accents.push({ type: 'line', x1: W * 0.02, y1: hold, x2: W * 0.98, y2: hold, w: 1.6, a: 0.5 },
                   { type: 'dot', x: W * 0.02, y: hold, r: 3, a: 0.6 },
                   { type: 'dot', x: W * 0.98, y: hold, r: 3, a: 0.6 });
    }

    // "I don't know where the next one comes from." Most points drift past;
    // the nearest few actually reach the hub.
    function buildInbound() {
      const hx = W * 0.74, hy = H * 0.5;
      const hub = addNode(hx, hy, 99);
      const N = Math.max(16, Math.round(34 * densityMul));
      const near = [];
      for (let i = 0; i < N; i++) {
        const x = W * (0.02 + prand(i, 5) * 0.92);
        const y = H * (0.05 + prand(i, 13) * 0.9);
        if (Math.hypot(x - hx, y - hy) < 26) continue;
        const id = addNode(x, y, i);
        if (x < hx) near.push({ id: id, d: Math.hypot(x - hx, y - hy) });
      }
      near.sort(function (p, q) { return p.d - q.d; });
      near.slice(0, 4).forEach(function (p) { edges.push({ a: hub, b: p.id }); });
      accents.push({ type: 'ring', x: hx, y: hy, r: 7, w: 1.6, a: 0.55 },
                   { type: 'ring', x: hx, y: hy, r: 17, w: 1, a: 0.3 });
    }

    // "I'm in every decision and carry no weight." Reach spreading out, and
    // the line it has to get past.
    function buildRings() {
      const ox = W * 0.34, oy = H * 0.5;
      const RINGS = Math.max(3, Math.round(5 * Math.sqrt(densityMul)));
      const SEG = 18;
      for (let r = 0; r < RINGS; r++) {
        const rad = Math.min(W, H) * (0.16 + r * 0.17);
        let prev = -1;
        for (let s = 0; s <= SEG; s++) {
          const ang = -Math.PI / 2 + (s / SEG) * Math.PI;
          const id = addNode(ox + Math.cos(ang) * rad, oy + Math.sin(ang) * rad * 1.05, r * 20 + s);
          if (prev >= 0) edges.push({ a: prev, b: id });
          prev = id;
        }
      }
      accents.push({ type: 'dash', x: W * 0.8, y1: 0, y2: H, w: 1.2, a: 0.3 },
                   { type: 'dot', x: ox, y: oy, r: 3.5, a: 0.6 });
    }

    // "Where do I stand when AI does the work?" A regular lattice, and a
    // drifting one written over it.
    function buildLattice() {
      const CX = Math.max(5, Math.round(9 * Math.sqrt(densityMul)));
      const CY = Math.max(3, Math.round(5 * Math.sqrt(densityMul)));
      const cw = W / (CX - 1), chh = H / (CY - 1);
      const id = [];
      for (let j = 0; j < CY; j++) {
        id[j] = [];
        for (let i = 0; i < CX; i++) {
          const dx = (prand(i, j) - 0.5) * cw * 0.55;
          const dy = (prand(i + 9, j + 4) - 0.5) * chh * 0.5;
          id[j][i] = addNode(i * cw + dx, j * chh + dy, i * 31 + j);
        }
      }
      for (let j = 0; j < CY; j++) {
        for (let i = 0; i < CX; i++) {
          if (i + 1 < CX) edges.push({ a: id[j][i], b: id[j][i + 1] });
          if (j + 1 < CY) edges.push({ a: id[j][i], b: id[j + 1][i] });
        }
      }
      for (let j = 0; j < CY; j++) {
        for (let i = 0; i < CX; i++) {
          accents.push({ type: 'dot', x: i * cw, y: j * chh, r: 1.1, a: 0.16 });
        }
      }
    }

    // Conversations: turns taken either side of a thread, only some of them
    // answering the one before.
    function buildTurns() {
      const mid = H * 0.5;
      let x = W * 0.03;
      let prev = -1;
      for (let i = 0; x < W * 0.97 && i < 40; i++) {
        const len = W * (0.02 + Math.pow(prand(i, 8), 2) * 0.14);
        const off = (i % 2 ? 1 : -1) * H * (0.03 + Math.pow(prand(i, 12), 2) * 0.38);
        const a = addNode(x, mid + off, i * 2);
        const b = addNode(x + len, mid + off, i * 2 + 1);
        edges.push({ a: a, b: b });
        if (prev >= 0 && prand(i, 41) > 0.45) edges.push({ a: prev, b: a });
        prev = b;
        x += len + W * (0.012 + Math.pow(prand(i, 19), 2) * 0.09);
      }
      accents.push({ type: 'dash', y: mid, x1: 0, x2: W, w: 1, a: 0.22 });
    }

    // About. One path and the turns it took: a single line through six
    // decisions, the last of them marked.
    function buildPath() {
      const TURNS = 6;
      const ys = [0.59, 0.42, 0.67, 0.58, 0.41, 0.53];
      let prev = addNode(-W * 0.03, H * 0.59, 1);
      for (let i = 0; i < TURNS; i++) {
        const x = W * (0.08 + (i / (TURNS - 1)) * 0.86);
        const y = H * (ys[i] + (prand(i, 17) - 0.5) * 0.05);
        const n = addNode(x, y, i * 2 + 3);
        edges.push({ a: prev, b: n });
        accents.push({ type: 'dot', x: x, y: y, r: 2.6, a: 0.42 });
        prev = n;
      }
      const last = nodes[prev];
      const tail = addNode(W * 1.04, H * 0.41, 97);
      edges.push({ a: prev, b: tail });
      accents.push({ type: 'ring', x: last.x, y: last.y, r: 8, w: 1.2, a: 0.55 },
                   { type: 'dot', x: last.x, y: last.y, r: 3.4, a: 0.85 });
    }

    // Contact. A scatter of points, and one line leaving the single point
    // that answered.
    function buildLeaving() {
      const N = Math.max(18, Math.round(34 * densityMul));
      for (let i = 0; i < N; i++) {
        const x = W * (0.02 + prand(i, 61) * 0.96);
        const y = H * (0.06 + prand(i, 83) * 0.88);
        accents.push({ type: 'dot', x: x, y: y, r: 1.8, a: 0.3 });
      }
      const fx = W * 0.56, fy = H * 0.54;
      const a = addNode(fx, fy, 3);
      const b = addNode(W * 1.06, H * 0.2, 4);
      edges.push({ a: a, b: b });
      accents.push({ type: 'ring', x: fx, y: fy, r: 9, w: 1.2, a: 0.5 },
                   { type: 'dot', x: fx, y: fy, r: 3.6, a: 0.9 });
    }

    // The Diagnostic. Crossing lines meeting at one point, and one line
    // going on from it.
    function buildConverge() {
      const fx = W * 0.66, fy = H * 0.5;
      const focus = addNode(fx, fy, 1);
      const N = Math.max(14, Math.round(26 * densityMul));
      // Each ray is a chain, so the left-hand mask ramps along its length
      // instead of dimming the whole ray by wherever its midpoint falls.
      const SEG = 7;
      for (let i = 0; i < N; i++) {
        const x = W * (-0.05 + prand(i, 29) * 0.35);
        const y = H * (0.1 + prand(i, 53) * 0.8);
        let prev = addNode(x, y, i + 5);
        for (let k = 1; k < SEG; k++) {
          const t = k / SEG;
          const n = (k === SEG - 1) ? focus
                  : addNode(x + (fx - x) * t, y + (fy - y) * t, i * 10 + k);
          edges.push({ a: prev, b: n });
          prev = n;
        }
        edges.push({ a: prev, b: focus });
      }
      accents.push({ type: 'line', x1: fx, y1: fy, x2: W * 0.99, y2: fy, w: 2, a: 0.6 },
                   { type: 'ring', x: fx, y: fy, r: 15, w: 1, a: 0.4 },
                   { type: 'dot', x: fx, y: fy, r: 6, a: 0.9 });
    }

    // The newsletter. An even beat along a line: every other slot carries
    // an issue, every issue the same height, none of them late. They run
    // toward one address, where the ones already sent are kept in a stack.
    function buildIssues() {
      // Drawn in the band under the form, so it never sits behind the field.
      const base = H - Math.max(26, H * 0.1);
      const addrX = W * 0.9;
      const SLOTS = Math.max(14, Math.round(26 * Math.sqrt(densityMul)));
      const step = (addrX - W * 0.04) / SLOTS;
      const tall = Math.min(H * 0.14, 64);
      let last = -1;
      for (let i = 0; i < SLOTS; i++) {
        const x = W * 0.04 + i * step;
        if (i % 2) {
          // The off week: a mark on the line, nothing sent.
          accents.push({ type: 'dot', x: x, y: base, r: 1.3, a: 0.28 });
          continue;
        }
        const a = addNode(x, base, i * 2);
        const b = addNode(x, base - tall, i * 2 + 1);
        edges.push({ a: a, b: b });
        last = b;
      }
      accents.push({ type: 'line', x1: 0, y1: base, x2: addrX, y2: base, w: 1, a: 0.32 });
      // The stack at the address: issues kept, one on top of the other.
      const KEPT = 7;
      const sw = Math.min(W * 0.07, 64);
      let prev = -1;
      for (let k = 0; k < KEPT; k++) {
        const y = base - k * (tall / (KEPT - 1));
        const l = addNode(addrX - sw * 0.5, y, 200 + k * 2);
        const r = addNode(addrX + sw * 0.5, y, 201 + k * 2);
        edges.push({ a: l, b: r });
        if (k === KEPT - 1) prev = l;
      }
      // The latest issue on its way in, joining the top of the stack.
      if (last >= 0 && prev >= 0) edges.push({ a: last, b: prev });
      accents.push({ type: 'ring', x: addrX, y: base - tall - 18, r: 6, w: 1.2, a: 0.5 },
                   { type: 'dot', x: addrX, y: base - tall - 18, r: 2.6, a: 0.8 });
    }

    function buildGrid() {
      const cellW = W / (GRID_X - 1);
      const cellH = H / (GRID_Y - 1);
      for (let j = 0; j < GRID_Y; j++) {
        for (let i = 0; i < GRID_X; i++) {
          const dx = (prand(i, j) - 0.5) * 2 * JITTER * cellW;
          const dy = (prand(i + 7, j + 13) - 0.5) * 2 * JITTER * cellH;
          nodes.push({
            x: i * cellW + dx,
            y: j * cellH + dy,
            baseX: i * cellW + dx,
            baseY: j * cellH + dy,
            phase: prand(i + 3, j + 5) * Math.PI * 2,
          });
        }
      }
      const maxDist = Math.max(cellW, cellH) * EDGE_DIST_FACTOR;
      for (let a = 0; a < nodes.length; a++) {
        for (let b = a + 1; b < nodes.length; b++) {
          const dx = nodes[a].baseX - nodes[b].baseX;
          const dy = nodes[a].baseY - nodes[b].baseY;
          const d = Math.hypot(dx, dy);
          if (d <= maxDist) {
            const isDiagonal = Math.abs(dx) > 1 && Math.abs(dy) > 1;
            if (isDiagonal && Math.random() > 0.45) continue;
            edges.push({ a, b });
          }
        }
      }
    }

    function onMouseMove(e) {
      const rect = canvas.getBoundingClientRect();
      mouse.tx = e.clientX - rect.left;
      mouse.ty = e.clientY - rect.top;
      mouse.active = true;
    }
    function onMouseLeave() {
      mouse.tx = -9999;
      mouse.ty = -9999;
      mouse.active = false;
    }

    // Autonomous drift focal — provides movement without a cursor (mobile,
    // touch devices, and desktop before first mousemove). Lissajous path so
    // it never repeats too obviously and feels organic.
    function driftPoint(t) {
      const cx = W * 0.5;
      const cy = H * 0.5;
      // Amplitudes scale with viewport so the path stays inside the canvas.
      const ax = W * 0.32;
      const ay = H * 0.34;
      const x = cx + Math.sin(t * 0.11) * ax + Math.sin(t * 0.27 + 1.3) * ax * 0.18;
      const y = cy + Math.cos(t * 0.09 + 0.7) * ay + Math.cos(t * 0.31 + 2.1) * ay * 0.14;
      return { x, y };
    }

    // The few fixed marks a figure needs: the line that holds, the hub it
    // reaches, the boundary it has to cross. Drawn under the field.
    function drawAccents() {
      for (let i = 0; i < accents.length; i++) {
        const g = accents[i];
        const m = maskAt(g.x !== undefined ? g.x : (g.x1 + g.x2) * 0.5);
        const a = g.a * intensityMul * m;
        if (a <= 0.002) continue;
        ctx.strokeStyle = `rgba(${FOCAL_COLOR}, ${a})`;
        ctx.fillStyle = `rgba(${FOCAL_COLOR}, ${a})`;
        ctx.lineWidth = g.w || 1;
        ctx.setLineDash([]);
        if (g.type === 'line') {
          // Segment it so the mask ramps along the line instead of dimming
          // the whole of it by whatever the midpoint happens to be.
          const STEPS = 28;
          for (let k = 0; k < STEPS; k++) {
            const t1 = k / STEPS, t2 = (k + 1) / STEPS;
            const xa = g.x1 + (g.x2 - g.x1) * t1, ya = g.y1 + (g.y2 - g.y1) * t1;
            const xb = g.x1 + (g.x2 - g.x1) * t2, yb = g.y1 + (g.y2 - g.y1) * t2;
            const sa = g.a * intensityMul * maskAt((xa + xb) * 0.5);
            if (sa <= 0.002) continue;
            ctx.strokeStyle = `rgba(${FOCAL_COLOR}, ${sa})`;
            ctx.beginPath(); ctx.moveTo(xa, ya); ctx.lineTo(xb, yb); ctx.stroke();
          }
        } else if (g.type === 'dash') {
          ctx.setLineDash([5, 9]);
          ctx.beginPath();
          if (g.y !== undefined) { ctx.moveTo(g.x1, g.y); ctx.lineTo(g.x2, g.y); }
          else { ctx.moveTo(g.x, g.y1); ctx.lineTo(g.x, g.y2); }
          ctx.stroke();
          ctx.setLineDash([]);
        } else if (g.type === 'ring') {
          ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.stroke();
        } else if (g.type === 'dot') {
          ctx.beginPath(); ctx.arc(g.x, g.y, g.r, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    let t0 = performance.now();
    function frame(now) {
      const t = (now - t0) / 1000;

      // If the cursor isn't active, target the drift point instead so the
      // field always has something to react to.
      if (!mouse.active) {
        const d = driftPoint(t);
        mouse.tx = d.x;
        mouse.ty = d.y;
      }

      if (mouse.x < -1000) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;

      ctx.clearRect(0, 0, W, H);

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const ax = Math.cos(t * 0.18 + n.phase) * 1.6;
        const ay = Math.sin(t * 0.22 + n.phase * 0.9) * 1.2;
        let tx = n.baseX + ax;
        let ty = n.baseY + ay;
        const dx = mouse.x - tx;
        const dy = mouse.y - ty;
        const d = Math.hypot(dx, dy);
        if (d < INFLUENCE) {
          const k = (1 - d / INFLUENCE) * PULL;
          tx += dx * k;
          ty += dy * k;
        }
        n.x += (tx - n.x) * 0.08;
        n.y += (ty - n.y) * 0.08;
      }

      drawAccents();

      ctx.lineWidth = 1;
      for (let i = 0; i < edges.length; i++) {
        const A = nodes[edges[i].a];
        const B = nodes[edges[i].b];
        const mx = (A.x + B.x) * 0.5;
        const my = (A.y + B.y) * 0.5;
        const dx = mouse.x - mx;
        const dy = mouse.y - my;
        const d = Math.hypot(dx, dy);
        let alpha = LINE_BASE_ALPHA;
        if (d < INFLUENCE) {
          const k = 1 - d / INFLUENCE;
          alpha = LINE_BASE_ALPHA + (LINE_HOVER_ALPHA - LINE_BASE_ALPHA) * k * k;
        }
        alpha *= maskAt(mx);
        if (alpha <= 0.002) continue;
        ctx.strokeStyle = `rgba(${LINE_COLOR}, ${alpha})`;
        ctx.beginPath();
        ctx.moveTo(A.x, A.y);
        ctx.lineTo(B.x, B.y);
        ctx.stroke();
      }

      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        const dx = mouse.x - n.x;
        const dy = mouse.y - n.y;
        const d = Math.hypot(dx, dy);
        let alpha = NODE_BASE_ALPHA;
        let r = NODE_R;
        if (d < INFLUENCE) {
          const k = 1 - d / INFLUENCE;
          alpha = NODE_BASE_ALPHA + (NODE_HOVER_ALPHA - NODE_BASE_ALPHA) * k;
          r = NODE_R + k * 1.6;
        }
        alpha *= maskAt(n.x);
        if (alpha <= 0.002) continue;
        ctx.fillStyle = `rgba(${NODE_COLOR}, ${alpha})`;
        ctx.beginPath();
        ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Active connections: lines drawn from the focal point (cursor or
      // drift) to the nearest nodes. These threads make the cursor feel
      // *connected* to the field rather than merely passing through it.
      if (mouse.x > -1000) {
        // Score nodes by distance, take top N within INFLUENCE.
        const candidates = [];
        for (let i = 0; i < nodes.length; i++) {
          const n = nodes[i];
          const dx = mouse.x - n.x;
          const dy = mouse.y - n.y;
          const d = Math.hypot(dx, dy);
          if (d < INFLUENCE) candidates.push({ n, d });
        }
        candidates.sort((a, b) => a.d - b.d);
        const MAX_THREADS = FIGURATIVE ? 2 : 7;
        const top = candidates.slice(0, MAX_THREADS);
        for (let i = 0; i < top.length; i++) {
          const { n, d } = top[i];
          const k = 1 - d / INFLUENCE;
          // Closer threads brighter; farther ones whisper.
          const a = (FIGURATIVE ? 0.06 + k * 0.16 : 0.18 + k * 0.45) * intensityMul * (mouse.active ? 1 : 0.7)
                    * maskAt((mouse.x + n.x) * 0.5);
          if (a <= 0.002) continue;
          ctx.strokeStyle = `rgba(${LINE_COLOR}, ${a})`;
          ctx.lineWidth = 0.9 + k * 0.5;
          ctx.beginPath();
          ctx.moveTo(mouse.x, mouse.y);
          ctx.lineTo(n.x, n.y);
          ctx.stroke();
          // Small bright cap on the connected node so the link reads cleanly.
          ctx.fillStyle = `rgba(${NODE_COLOR}, ${(0.55 + k * 0.4) * intensityMul * maskAt(n.x)})`;
          ctx.beginPath();
          ctx.arc(n.x, n.y, NODE_R + k * 1.6, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // The focal pulse should also draw when drifting (not only on real
      // cursor activity), so mobile/touch users see the brass focal moving.
      if (mouse.x > -1000) {
        const pulse = 0.5 + Math.sin(t * 1.6) * 0.5;
        const m = maskAt(mouse.x);
        const baseAlpha = mouse.active ? 0.12 : 0.08;
        ctx.strokeStyle = `rgba(${FOCAL_COLOR}, ${(baseAlpha + pulse * 0.05) * intensityMul * m})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 22 + pulse * 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = `rgba(${FOCAL_COLOR}, ${((mouse.active ? 0.05 : 0.035) + pulse * 0.025) * intensityMul * m})`;
        ctx.beginPath();
        ctx.arc(mouse.x, mouse.y, 60 + pulse * 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      requestAnimationFrame(frame);
    }

    // Track cursor on window so interaction covers the full-width canvas,
    // not just the container-constrained section element.
    function onWindowMouseMove(e) {
      const rect = canvas.getBoundingClientRect();
      if (e.clientY < rect.top || e.clientY > rect.bottom) {
        onMouseLeave();
        return;
      }
      mouse.tx = e.clientX - rect.left;
      mouse.ty = e.clientY - rect.top;
      mouse.active = true;
    }
    window.addEventListener('mousemove', onWindowMouseMove, { passive: true });
    window.addEventListener('resize', resize);
    window.addEventListener('orientationchange', () => setTimeout(resize, 100));

    resize();
    requestAnimationFrame(() => {
      canvas.classList.add('is-ready');
      requestAnimationFrame(frame);
    });
  }
})();
