/* Deneme sürüşü: kasada çeyiz, yolda inek ve leylek, sonda düğün. Fizik: matter-js. */
(() => {
  "use strict";
  const { Engine, Bodies, Body, Composite, Constraint } = Matter;
  const D = window.DY, INK = "#2b1d18";
  const root = document.getElementById("drive"), cv = root.querySelector("canvas"), ctx = cv.getContext("2d");
  const say = document.getElementById("say"), card = document.getElementById("card");
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const L = a => a[document.documentElement.lang === "en" ? 1 : 0];
  const T = (tr, en) => L([tr, en]);

  const img = new Image(); img.src = "assets/img/sprites.webp"; img.onload = () => draw();
  const spr = (n, x, y, s = 1) => { const p = D.sp[n]; if (p) ctx.drawImage(img, p[0], p[1], p[2], p[3], x + p[4] * s, y + p[5] * s, p[2] / 2 * s, p[3] / 2 * s); };

  /* ses: ilk dokunuşa kadar hiçbir şey yüklenmez */
  let ac, muted = false; const buf = {};
  function audio() {
    if (ac) { if (ac.state === "suspended") ac.resume(); return; }
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    ["korna0", "moo", "thud", "lost", "splat", "win", "cluck", "dugun"].forEach(load);
  }
  function load(n) {
    return buf[n] ||= fetch(`assets/ses/${n}.mp3`).then(r => r.arrayBuffer()).then(b => ac.decodeAudioData(b)).catch(() => null);
  }
  let music;
  function play(n, vol = .5, rate = 1) {
    if (!ac || muted) return;
    load(n).then(b => {
      if (!b || muted) return;
      const s = ac.createBufferSource(), g = ac.createGain();
      s.buffer = b; s.playbackRate.value = rate; g.gain.value = vol; s.connect(g).connect(ac.destination); s.start();
      if (n === "dugun") music = s;
    });
  }
  const hush = () => { try { music && music.stop(); } catch {} music = null; };

  /* yol */
  const END = 7600, STEP = 20, X0 = -700, X1 = END + 1400;
  const ROADS = [
    { th: 0, a: 34, b: 20, bumps: [1300, 1900, 2050, 3500, 4300, 4420, 5900, 6500], cargo: ["buzdolabi", "sandik", "pasta", "tavuk", "bohca"] },
    { th: 1, a: 46, b: 22, bumps: [1200, 1700, 2100, 3400, 3520, 4500, 5600, 6300, 6420], cargo: ["camasir", "sandik", "tv", "semaver", "yastik"] },
    { th: 3, a: 40, b: 26, bumps: [1400, 2000, 3500, 4200, 4320, 4440, 5800, 6400], cargo: ["babaanne", "gelinlik", "saksi", "yastik", "tavuk"] },
    { th: 2, a: 52, b: 24, bumps: [1200, 1320, 2000, 3600, 4400, 5700, 5820, 6500], cargo: ["buzdolabi", "avize", "davul", "besik", "tencere"] },
  ];
  let road = 0, veh = 0, timers = [], R = ROADS[0], TH = D.themes[0];
  const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  function gy(x) {
    const e = smooth((x - 500) / 700) * smooth((END - 500 - x) / 700);
    let y = -e * (R.a * (1 + Math.sin(x / 430)) + R.b * Math.sin(x / 200 + 1));
    for (const b of R.bumps) { const d = Math.abs(x - b); if (d < 56) y -= 28 * (1 + Math.cos(d / 56 * Math.PI)) / 2; }
    return y;
  }

  let eng, body, wheels, off, V, cargo, cow, stork, state, cam, tNow, flipT, best = null, deco;
  const inp = { gas: 0, brake: 0, horn: 0 };

  function build() {
    R = ROADS[road]; TH = D.themes[R.th]; V = D.veh[veh];
    eng = Engine.create({ positionIterations: 10, velocityIterations: 8 });
    eng.gravity.y = 1; eng.gravity.scale = .00125;
    const W = eng.world;
    for (let x = X0; x < X1; x += STEP) {
      const a = gy(x), b = gy(x + STEP), an = Math.atan2(b - a, STEP), l = Math.hypot(STEP, b - a);
      Composite.add(W, Bodies.rectangle(x + STEP / 2 - Math.sin(an) * 30, (a + b) / 2 + Math.cos(an) * 30, l + 4, 60, { isStatic: true, angle: an, friction: .9, collisionFilter: { category: 1 } }));
    }
    const y0 = -V.bot, o = { friction: .7, density: .0016, collisionFilter: { category: 2, mask: 5 } };
    const box = (x, y, w, h, d) => Bodies.rectangle(x + w / 2, y0 + y + h / 2, w, h, { ...o, density: d });
    const wall = V.wall - 4;
    const parts = [box(V.b0, -14, V.nose - V.b0, 18, .0032), box(V.b0 - 8, -14 - wall, 9, wall, .0004)];
    if (V.style === 1) parts.push(box(V.b1, -84, 32, 70, .0003), box(V.b1 + 40, -54, 78, 40, .0006));
    else if (V.style === 2) parts.push(box(V.b1, -114, 82, 100, .0004));
    else parts.push(box(V.b1, -98, 62, 84, .0004), box(V.b1 + 62, -54, 48, 40, .0006));
    body = Body.create({ parts, friction: .7, frictionAir: .002, collisionFilter: { category: 2, mask: 5 } });
    parts.forEach(p => (p.collisionFilter = { category: 2, mask: 5, group: 0 }));
    Body.setCentre(body, { x: (V.rx + V.fx) * .4, y: y0 + 4 });
    off = { x: body.position.x, y: body.position.y - y0 };
    Composite.add(W, body);
    wheels = [[V.rx, V.rr], [V.fx, V.fr]].map(([x, r]) => {
      const w = Bodies.circle(x, y0 + V.bot - r, r, { frictionAir: .001, friction: 1.4, frictionStatic: 2, density: .0014, collisionFilter: { category: 16, mask: 1 } }, 32);
      const k = .16 * V.spring, at = { x: x - off.x, y: V.bot - r - off.y };
      Composite.add(W, [w, Constraint.create({ bodyA: body, pointA: at, bodyB: w, length: 0, stiffness: k, damping: .12 })]);
      w.r = r; return w;
    });
    /* eşyayı kasaya diz: büyükler tabana, kalanlar üstüne */
    cargo = []; const laid = [], lo = V.b0 + 5, hi = V.b1 - 3;
    R.cargo.map(id => ({ id, ...D.items[id] })).sort((a, b) => b.w * b.h * (b.round ? .3 : 1) - a.w * a.h * (a.round ? .3 : 1)).forEach(it => {
      let bx = 0, by = -1e9, sc = -1e9;
      for (let x = lo; x + it.w <= hi; x += 3) {
        const on = laid.filter(q => q.x < x + it.w - 1 && q.x + q.w > x + 1), y = on.reduce((m, q) => Math.min(m, q.y), -15);
        const mid = x + it.w / 2, held = !on.length || on.some(q => q.y === y && !q.round && q.x <= mid - 6 && q.x + q.w >= mid + 6);
        const v = y - (held ? 0 : 200) - (x - lo) * .02; if (v > sc) { sc = v; bx = x; by = y; }
      }
      laid.push({ x: bx, y: by - it.h - .5, w: it.w, round: it.round }); put(it, bx + it.w / 2, by - it.h / 2 - .5);
    });
    function put(it, px, py) {
      const op = { frictionAir: .001, friction: .9, frictionStatic: 1.2, restitution: .04, density: .00022 + .0004 * it.m, collisionFilter: { category: 4, mask: 7 } };
      const b = it.round ? Bodies.circle(px, y0 + py, it.w / 2, op, 24) : Bodies.rectangle(px, y0 + py, it.w, it.h, op);
      Composite.add(W, b); cargo.push({ id: it.id, it, b, cond: 1, lost: false, pv: { x: 0, y: 0 }, cool: 0 });
    }
    cow = { x: 2900, honk: 0, go: 0, said: false, b: Bodies.rectangle(2900, gy(2900) - 40, 90, 84, { isStatic: true, collisionFilter: { category: 1 } }) };
    Composite.add(W, cow.b);
    stork = { t: -1, honk: 0, x: 0, y: 0, away: 0, take: null };
    state = "wait"; tNow = 0; flipT = 0; cam = { x: 0, y: 0, z: 1 };
    deco = []; let s = 7 + road * 31; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647;
    for (let q = -600; q < X1; q += 170 + rnd() * 260) if (Math.abs(q - END) > 500) deco.push([q, rnd() * 4 | 0, .85 + rnd() * .4]);
    for (let i = 0; i < 50; i++) step(true);
    tNow = 0; hud(); draw();
  }

  let sayT = 0;
  function talk(txt, cls = "") { say.textContent = txt; say.className = "say on " + cls; sayT = 3.2; }
  function hud() {
    document.getElementById("load").innerHTML = cargo.map(c => `<i class="${c.lost ? "gone" : c.cond < .6 ? "hurt" : ""}" title="${L(c.it.name)}">${icon(c.id + "", 26)}</i>`).join("");
  }
  function icon(id, h, hurt) {
    const p = D.sp[(hurt ? "hurt_" : "item_") + id] || D.sp["item_" + id], k = Math.min(h / p[3], h * 1.3 / p[2]);
    return `<span class="spr" style="width:${(p[2] * k).toFixed(1)}px;height:${(p[3] * k).toFixed(1)}px;background-size:${(img.naturalWidth || 2048) * k}px auto;background-position:${-p[0] * k}px ${-p[1] * k}px"></span>`;
  }
  const local = p => { const a = -body.angle, dx = p.x - body.position.x, dy = p.y - body.position.y; return { x: dx * Math.cos(a) - dy * Math.sin(a) + off.x, y: dx * Math.sin(a) + dy * Math.cos(a) + off.y }; };

  function step(settle) {
    const top = V.speed / 50, on = state === "run";
    let tgt = null;
    if (on && inp.gas) tgt = top; else if (on && inp.brake) tgt = body.velocity.x > .8 ? 0 : -2.6; else if (!on) tgt = 0;
    for (const w of wheels) {
      const cur = w.angularVelocity;
      if (tgt !== null) { const k = inp.gas ? .022 + V.force / 700000 : state === "done" ? .02 : .07; Body.setAngularVelocity(w, cur + (tgt / w.r - cur) * k); }
      else Body.setAngularVelocity(w, cur * .994);
    }
    /* çekiş: yere basan her teker kamyoneti hedef hıza doğru iter */
    const grip = wheels.filter(w => w.position.y + w.r > gy(w.position.x) - 7).length;
    if (grip && tgt !== null) {
      const c = Math.cos(body.angle), n = Math.sin(body.angle), v = body.velocity.x * c + body.velocity.y * n;
      const lim = inp.gas ? .09 + V.force / 100000 : inp.brake || state === "done" ? .16 : .12;
      const a = Math.max(-lim, Math.min(lim, (tgt - v) * .06)) * grip / 2 + n * .3472;
      const load = body.mass + wheels[0].mass * 2 + cargo.reduce((q, k) => q + (k.lost ? 0 : k.b.mass), 0);
      Body.applyForce(body, { x: body.position.x, y: body.position.y + 24 }, { x: c * a * load / 277.8, y: n * a * load / 277.8 });
    }
    for (const c of cargo) {
      if (c.lost) continue;
      const v = c.b.velocity; /* halat: eşyayı kasanın hızına yaklaştırır */
      const k = settle ? .2 : body.velocity.x > 6 ? .003 : .016;
      Body.setVelocity(c.b, { x: v.x + (body.velocity.x - v.x) * k, y: v.y });
      if (settle) Body.setAngularVelocity(c.b, c.b.angularVelocity * .6);
    }
    Engine.update(eng, 1000 / 60);
    if (settle) { cargo.forEach(c => (c.pv = { ...c.b.velocity })); return; }
    const dt = 1 / 60; tNow += dt;
    let ch = false;
    for (const c of cargo) {
      const v = c.b.velocity, hit = Math.hypot(v.x - c.pv.x, v.y - c.pv.y) * 60; c.pv = { ...v }; c.cool -= dt;
      if (c.lost || state === "wait") continue;
      const thr = c.it.t * 1.1;
      if (hit > thr && c.cool <= 0) { c.cool = .3; c.cond = Math.max(0, c.cond - Math.min(.5, .1 + (hit - thr) / thr * .4)); play("thud", .5, .9 + Math.random() * .4); ch = true; }
      const p = local(c.b.position);
      if (state === "run" && (p.x < V.b0 - 30 || p.x > V.nose + 20 || p.y > 14)) drop(c), ch = true;
    }
    if (ch) hud();
    const nose = body.position.x - off.x + V.nose;
    if (state === "run") {
      /* inek */
      if (!cow.go) {
        const d = cow.x - nose;
        if (d < 760 && !cow.said) { cow.said = true; talk(T("İnek yolda! Kornaya basılı tut.", "Cow on the road! Hold the horn."), "warn"); play("moo", .5); }
        if (d < 760 && inp.horn) { cow.honk += dt; if (cow.honk > .7) { cow.go = .001; Composite.remove(eng.world, cow.b); play("moo", .6, 1.15); talk(T("İnek: Tamam be, bağırma.", "Cow: Fine, no need to shout.")); } }
      } else cow.go += dt;
      /* leylek */
      if (stork.t < 0 && nose > 4900) { stork.t = 0; talk(T("Leylek kasaya dadandı! KORNA ÇAL!", "A stork's after your cargo! HONK!"), "warn"); }
      if (stork.t >= 0) {
        stork.t += dt;
        if (!stork.away) {
          const k = smooth(stork.t / 3.4);
          stork.x = body.position.x - off.x - 60 + (1 - k) * 700; stork.y = body.position.y - 420 + k * 270;
          if (inp.horn && stork.t > .4) { stork.honk += dt; if (stork.honk > .45) { stork.away = .001; talk(T("Leylek ürktü, eli boş döndü!", "The stork got scared and left empty-handed!")); } }
          else if (stork.t > 3.5) {
            const c = cargo.filter(c => !c.lost).sort((a, b) => a.it.m - b.it.m)[0];
            stork.away = .001;
            if (c) { c.lost = true; stork.take = c; Composite.remove(eng.world, c.b); play("lost", .5); hud(); talk(T(`LEYLEK KAPTI: ${c.it.name[0]} gitti!`, `THE STORK TOOK IT: ${c.it.name[1]} is gone!`), "bad"); }
          }
        } else { stork.away += dt; stork.x -= 3.2; stork.y -= 4.2; }
      }
      const up = Math.abs(((body.angle + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI);
      flipT = up > 1.5 ? flipT + dt : 0;
      if (flipT > 1.1) finish(false);
      else if (nose > END + 60) finish(true);
    }
    if (sayT > 0 && (sayT -= dt) <= 0) say.classList.remove("on");
  }

  function drop(c) {
    c.lost = true; c.cond = Math.min(c.cond, .3);
    c.b.collisionFilter.mask = 1;
    play(c.id === "tavuk" ? "cluck" : c.id === "pasta" ? "splat" : "lost", .55);
    talk(L(c.it.lost), "bad");
  }

  function finish(ok) {
    state = ok ? "done" : "flip";
    inp.gas = inp.brake = inp.horn = 0; root.querySelectorAll(".on[data-k]").forEach(b => b.classList.remove("on"));
    const kept = cargo.filter(c => !c.lost), good = kept.filter(c => c.cond >= .6).length;
    const stars = !ok ? 0 : kept.length === cargo.length && good >= cargo.length - 1 ? 3 : kept.length >= 3 ? 2 : 1;
    const h = !ok ? T("Kamyonet ters döndü!", "You flipped the truck!") : stars === 3 ? T("Helal olsun, halaya gel!", "Bravo! Join the dance!") : stars === 2 ? T("Fena değil evladım", "Not bad, kid") : T("Elde kalanla idare ederiz", "We'll manage with what's left");
    const p = !ok ? T("Eşyalar tarlaya saçıldı, düğün başlamadan bitti.", "Everything's in the field. The wedding ended before it began.")
      : T(`${cargo.length} eşyadan ${kept.length} tanesi düğüne ulaştı. `, `${kept.length} of ${cargo.length} items made it to the wedding. `) + (stars === 1 ? L(D.bad) : L(D.wedding[Math.random() * D.wedding.length | 0]));
    if (ok) { play("win", .5); timers.push(setTimeout(() => play("dugun", .4), 700)); } else play("splat", .6);
    timers.push(setTimeout(() => {
      card.querySelector("h3").textContent = h; card.querySelector("p").textContent = p;
      card.querySelector(".stars").innerHTML = ok ? [1, 2, 3].map(i => `<svg viewBox="0 0 24 24" class="${i <= stars ? "f" : ""}"><path d="m12 2 3 6.6 7.2.8-5.3 4.9 1.5 7.1L12 17.8l-6.4 3.6 1.5-7.1L1.8 9.4 9 8.6z"/></svg>`).join("") : "";
      card.querySelector(".stars").setAttribute("aria-label", T(`3 yıldızdan ${stars}`, `${stars} of 3 stars`));
      card.hidden = false; card.querySelector("button").focus({ preventScroll: true });
    }, ok ? 1500 : 500));
  }

  /* çizim */
  const poly = (p, f, w = 0) => { ctx.beginPath(); p.forEach((q, i) => (i ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]))); ctx.closePath(); ctx.fillStyle = f; ctx.fill(); if (w) { ctx.lineWidth = w; ctx.strokeStyle = INK; ctx.lineJoin = "round"; ctx.stroke(); } };
  const box = (x, y, w, h, f, r = 4, lw = 3) => { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); ctx.fillStyle = f; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } };
  const ball = (x, y, r, f, lw = 3) => { ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = f; ctx.fill(); if (lw) { ctx.lineWidth = lw; ctx.strokeStyle = INK; ctx.stroke(); } };
  const shade = (c, k) => { const n = parseInt(c.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f(n >> 8 & 255)},${f(n & 255)})`; };
  let W = 0, H = 0, dpr = 1, last = 0, acc = 0, seen = false, clock = 0;

  function prop(x, k, s) {
    ctx.save(); ctx.translate(x, gy(x) + 4); ctx.scale(s, s);
    const leaf = shade(TH.grass, TH.snow ? -.08 : -.2);
    if (k === 0) { box(-7, -70, 14, 72, "#8a5930", 3); ball(-22, -92, 32, leaf); ball(24, -96, 30, leaf); ball(0, -122, 36, leaf); }
    else if (k === 1) { for (let q = 0; q < 4; q++) box(-70 + q * 42, -44, 10, 46, "#c79358", 2, 2); box(-74, -36, 148, 9, "#c79358", 2, 2); box(-74, -19, 148, 9, "#c79358", 2, 2); }
    else if (k === 2) { box(-5, -230, 10, 232, "#8a5930", 2, 2); box(-34, -218, 68, 8, "#8a5930", 2, 2); }
    else { ball(-24, -14, 20, leaf); ball(22, -16, 22, leaf); ball(0, -24, 26, leaf); }
    ctx.restore();
  }
  function sign(x, t, col, tc) {
    const y = gy(x); box(x - 5, y - 74, 10, 78, "#8a5930", 2, 2); ctx.font = "22px 'Russo One',sans-serif";
    const w = ctx.measureText(t).width + 26; box(x - w / 2, y - 118, w, 48, col, 8); ctx.fillStyle = tc; ctx.textAlign = "center"; ctx.fillText(t, x, y - 86);
  }
  function layer(sc, col, base, amp, sd, houses) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(-10, H + 10);
    const o = cam.x * sc, z = H / 560;
    const f = u => H * .62 + (base - amp * (.5 + .3 * Math.sin(u / 260 + sd) + .2 * Math.sin(u / 97 + sd * 2))) * z;
    for (let x = -10; x <= W + 20; x += 10) ctx.lineTo(x, f(x + o));
    ctx.lineTo(W + 20, H + 10); ctx.fill();
    if (houses) for (let i = Math.floor(o / 390); i < (o + W) / 390 + 1; i++) {
      const u = i * 390 + (i * 97 % 160), x = u - o, y = f(u + 14) + 14, wl = TH.night ? "#5b5f86" : "#f3e3c8", rf = TH.night ? "#6b3a4c" : "#c9583c";
      ctx.fillStyle = wl; ctx.fillRect(x, y - 38, 56, 44); ctx.fillStyle = rf; ctx.beginPath(); ctx.moveTo(x - 8, y - 38); ctx.lineTo(x + 28, y - 70); ctx.lineTo(x + 64, y - 38); ctx.fill();
      ctx.fillStyle = TH.night ? "#ffd867" : "#6fa5b5"; ctx.fillRect(x + 9, y - 28, 12, 12); ctx.fillRect(x + 35, y - 28, 12, 12);
    }
  }

  function draw() {
    if (!W || !body) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const g = ctx.createLinearGradient(0, 0, 0, H * .85); g.addColorStop(0, TH.sky1); g.addColorStop(1, TH.sky2); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ball(W * .78, H * .2, Math.min(W, H) * .1, TH.sun, 0);
    if (TH.night) { ball(W * .78 + 14, H * .2 - 8, Math.min(W, H) * .085, shade(TH.sky1, .06), 0); ctx.fillStyle = "#fff"; for (let i = 0; i < 50; i++) ctx.fillRect(i * 373 % W, i * 197 % (H * .5), 2, 2); }
    layer(.12, TH.far, 10, 200, 5); layer(.3, TH.mid, 40, 110, 9, true);
    const z = Math.max(.55, Math.min(1.05, Math.min(W / 760, H / 470)));
    ctx.translate(W * (W < 600 ? .42 : .36) - cam.x * z, H * .73 - cam.y * z); ctx.scale(z, z);
    const lx = cam.x - W / z * .5 - 60, rx = cam.x + W / z * .75 + 60;
    deco.forEach(d => d[0] > lx - 80 && d[0] < rx + 80 && prop(...d));
    /* düğün yeri */
    if (rx > END - 200) {
      const y = gy(END), b = calm ? 0 : Math.abs(Math.sin(clock * 6)) * (state === "done" ? 14 : 5);
      box(END - 7, y - 250, 14, 252, "#fdf3dc", 3); box(END + 153, y - 250, 14, 252, "#fdf3dc", 3); box(END - 60, y - 290, 280, 54, "#d92f42", 10);
      ctx.fillStyle = "#fff4d8"; ctx.font = "32px 'Russo One',sans-serif"; ctx.textAlign = "center"; ctx.fillText(T("DÜĞÜN VAR!", "WEDDING!"), END + 80, y - 252);
      for (let s = 0; s < 3; s++) { box(END + 455 + s * 260, y - 250, 9, 252, "#8a5930", 2, 2); }
      for (let s = 0; s < 3; s++) { const a = s ? END + 200 + s * 260 : END + 167; const e = END + 459 + s * 260; ctx.beginPath(); ctx.moveTo(a, y - 245); ctx.quadraticCurveTo((a + e) / 2, y - 185, e, y - 245); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke(); for (let i = 1; i < 7; i++) { const t = i / 7, by = y - 245 + 120 * t * (1 - t); ball(a + (e - a) * t, by + 6, 6, ["#ffe27a", "#ff9d8a", "#9be3c0"][i % 3], 0); } }
      ["p_gelin", "p_damat", "p_0", "p_1", "p_2", "p_3", "p_4", "p_5"].forEach((n, i) => spr(n, END + 330 + i * 58, y - (i % 2 ? b : (state === "done" ? 14 : 5) - b), 1.1));
    }
    sign(2350, T("İNEK ÇIKABİLİR", "COWS AHEAD"), "#f7c948", "#d92f42"); sign(END - 900, T("DÜĞÜN 200 M", "WEDDING 200 M"), "#fff4dc", INK);
    if (cow.go < 3) { ctx.save(); ctx.translate(cow.x + cow.go * 40, gy(cow.x) - cow.go * 34); const s = Math.max(.35, 1 - cow.go * .2); ctx.scale(cow.go ? -s : s, s); ctx.globalAlpha = Math.min(1, 3 - cow.go); spr("an_inek", 0, 0); ctx.restore(); }
    const vt = f => { ctx.save(); ctx.translate(body.position.x, body.position.y); ctx.rotate(body.angle); ctx.translate(-off.x, -off.y); f(); ctx.restore(); };
    vt(() => spr("back_" + V.id, 0, 0));
    for (const c of cargo) { if (stork.take === c) continue; ctx.save(); ctx.translate(c.b.position.x, c.b.position.y); ctx.rotate(c.b.angle); spr((c.cond < .6 && D.sp["hurt_" + c.id] ? "hurt_" : "item_") + c.id, 0, 0); ctx.restore(); }
    vt(() => spr("front_" + V.id, 0, 0));
    for (const w of wheels) { ctx.save(); ctx.translate(w.position.x, w.position.y); ctx.rotate(w.angle); spr("wheel_" + w.r, 0, 0); ctx.restore(); }
    if (inp.horn) { const p = body.position; ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = "round"; for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(p.x - off.x + V.nose + 6, p.y - 40, 24 + i * 18 + (clock * 60 % 18), -.6, .5); ctx.stroke(); } }
    /* zemin */
    const pts = []; for (let x = Math.max(X0, Math.floor(lx / 20) * 20); x <= Math.min(X1, rx); x += 20) pts.push([x, gy(x)]);
    const strip = (a, b, c) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1] + a) : ctx.moveTo(p[0], p[1] + a))); for (let i = pts.length; i--;) ctx.lineTo(pts[i][0], pts[i][1] + b); ctx.fillStyle = c; ctx.fill(); };
    strip(4, 900, TH.dirt); strip(12, 52, TH.dirt2); strip(-2, 19, INK); strip(1, 14, TH.grass);
    if (stork.t >= 0 && stork.away < 4) { spr("an_leylek", stork.x, stork.y); if (stork.take) spr("item_" + stork.take.id, stork.x - 58, stork.y + 24, .8); }
    if (TH.snow && !calm) { ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = "#fff"; for (let i = 0; i < 46; i++) { const x = ((i * 137 - cam.x * .5 + clock * 24) % W + W) % W, y = (i * 71 + clock * (50 + i % 5 * 14)) % H; ctx.beginPath(); ctx.arc(x, y, 2 + i % 3, 0, 7); ctx.fill(); } }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); /* yol çubuğu */
    const k = Math.max(0, Math.min(1, (body.position.x) / END)); box(16, H - 14, W - 32, 6, "#fff4dc", 3, 2); box(16, H - 14, Math.max(6, (W - 32) * k), 6, "#d92f42", 3, 2);
  }

  function frame(t) {
    if (!seen) { last = 0; return; }
    const dt = last ? Math.min(.05, (t - last) / 1000) : 0; last = t; clock += dt;
    if (state !== "wait") { acc += dt; while (acc >= 1 / 60) { step(); acc -= 1 / 60; } }
    const tx = body.position.x + Math.min(120, body.velocity.x * 14), ty = Math.max(-260, gy(body.position.x) * .8), f = 1 - Math.pow(.02, dt);
    cam.x += (tx - cam.x) * f; cam.y += (ty - cam.y) * f;
    draw(); requestAnimationFrame(frame);
  }
  new IntersectionObserver(e => { const v = e[0].isIntersecting; if (v && !seen) { seen = true; requestAnimationFrame(frame); } else if (!v) { seen = false; hush(); } }, { threshold: .05 }).observe(root);
  new ResizeObserver(() => { W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, devicePixelRatio || 1); cv.width = W * dpr; cv.height = H * dpr; draw(); }).observe(cv);

  /* pedallar ve tuşlar */
  const btns = {}; root.querySelectorAll("[data-k]").forEach(b => (btns[b.dataset.k] = b));
  function set(k, on) {
    if (on) { audio(); if (state === "wait" && k !== "horn") { state = "run"; root.classList.add("started"); } }
    if (on && k === "horn" && !inp.horn) play("korna0", .45);
    if (state === "run" || state === "wait" || !on) inp[k] = on ? 1 : 0;
    btns[k].classList.toggle("on", !!on);
  }
  for (const k in btns) {
    const b = btns[k];
    b.addEventListener("pointerdown", e => { e.preventDefault(); b.setPointerCapture?.(e.pointerId); set(k, 1); });
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(n => b.addEventListener(n, () => set(k, 0)));
    b.addEventListener("contextmenu", e => e.preventDefault());
    b.addEventListener("keydown", e => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); set(k, 1); } });
    b.addEventListener("keyup", e => { if (e.key === " " || e.key === "Enter") set(k, 0); });
  }
  const KEY = { ArrowRight: "gas", KeyD: "gas", ArrowLeft: "brake", KeyA: "brake", KeyH: "horn" };
  const inView = () => { const r = root.getBoundingClientRect(); return r.bottom > 120 && r.top < innerHeight - 120; };
  addEventListener("keydown", e => { const k = KEY[e.code]; if (!k || e.repeat || e.ctrlKey || e.metaKey || e.altKey || !inView() || /INPUT|TEXTAREA|SELECT|VIDEO/.test(e.target.tagName)) return; set(k, 1); });
  addEventListener("keyup", e => { const k = KEY[e.code]; if (k) set(k, 0); });
  addEventListener("blur", () => Object.keys(btns).forEach(k => set(k, 0)));

  function reset(next) { hush(); timers.forEach(clearTimeout); timers = []; if (next) road = (road + 1) % ROADS.length; card.hidden = true; say.classList.remove("on"); root.classList.remove("started"); build(); }
  card.querySelector("[data-again]").addEventListener("click", () => reset(false));
  card.querySelector("[data-next]").addEventListener("click", () => reset(true));
  const mute = document.getElementById("mute");
  mute.addEventListener("click", () => { muted = !muted; mute.setAttribute("aria-pressed", String(muted)); if (muted) hush(); });

  window.DYG = {
    icon, play: n => { audio(); play(n, .55); }, relabel: () => { if (cargo) { hud(); draw(); } },
    setVeh(i) { veh = i; reset(false); }, get veh() { return veh; },
    test: { step, set, get s() { return { state, x: body.position.x, kept: cargo.filter(c => !c.lost).length, cond: cargo.map(c => +c.cond.toFixed(2)), vx: body.velocity.x, a: body.angle }; }, reset, draw() { cam.x = body.position.x + 60; cam.y = Math.max(-260, gy(body.position.x) * .8); draw(); } },
  };
  build();
  document.fonts?.ready.then(() => draw());
})();
