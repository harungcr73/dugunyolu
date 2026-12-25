/* Ana sayfa: dil, çeyiz rafı, garaj, kornalar, bölümler. */
(() => {
  "use strict";
  const D = window.DY, G = window.DYG, $ = s => document.getElementById(s);
  let lang;
  try { lang = localStorage.getItem("dy-lang"); } catch {}
  if (lang !== "tr" && lang !== "en") lang = (navigator.language || "tr").toLowerCase().startsWith("tr") ? "tr" : "en";
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const L = a => a[lang === "en" ? 1 : 0];
  const spr = (n, k = 1) => { const p = D.sp[n]; return `<span class="spr" style="width:${p[2] / 2 * k}px;height:${p[3] / 2 * k}px;background-size:${1024 * k}px auto;background-position:${-p[0] / 2 * k}px ${-p[1] / 2 * k}px"></span>`; };
  const two = a => `data-tr="${a[0].replace(/"/g, "&quot;")}" data-en="${a[1].replace(/"/g, "&quot;")}"`;

  /* çeyiz rafı */
  const shelf = $("shelf"), line = $("line");
  for (const id in D.items) {
    const it = D.items[id], b = document.createElement("button");
    b.type = "button"; b.className = "it";
    b.innerHTML = `<span class="ob">${spr("item_" + id, 1.15)}</span><span class="nm" ${two(it.name)}></span>`;
    b.addEventListener("click", () => {
      const o = b.querySelector(".ob"), fell = b.classList.toggle("fell");
      b.setAttribute("aria-pressed", String(fell));
      o.innerHTML = spr((fell && D.sp["hurt_" + id] ? "hurt_" : "item_") + id, 1.15);
      line.innerHTML = `<span ${two(fell ? it.lost : [`${it.name[0]} geri yüklendi.`, `${it.name[1]} is back on the truck.`])}></span>`;
      line.firstChild.textContent = L(fell ? it.lost : [`${it.name[0]} geri yüklendi.`, `${it.name[1]} is back on the truck.`]);
      G.play(fell ? (id === "tavuk" ? "cluck" : id === "pasta" ? "splat" : "lost") : "thud");
    });
    b.setAttribute("aria-pressed", "false");
    shelf.appendChild(b);
  }

  /* garaj */
  let cur = 0; const car = $("car"), im = new Image(); im.src = "assets/img/sprites.webp"; im.onload = () => drawCar();
  const maxS = 660, maxF = 13800;
  D.veh.forEach((v, i) => {
    const b = document.createElement("button");
    b.type = "button"; b.style.setProperty("--c", v.col);
    b.innerHTML = `<i></i><span ${two(v.name)}></span>`;
    b.addEventListener("click", () => pick(i));
    $("names").appendChild(b);
  });
  function drawCar() {
    const v = D.veh[cur], w = car.clientWidth, h = car.clientHeight, r = Math.min(2, devicePixelRatio || 1), c = car.getContext("2d");
    if (!w) return;
    car.width = w * r; car.height = h * r; const k = Math.min(w / 430, h / 215);
    c.scale(r, r); c.translate(w / 2 - (v.b0 + v.nose) / 2 * k, h - (v.bot + 6) * k); c.scale(k, k);
    c.fillStyle = "rgba(43,29,24,.22)"; c.beginPath(); c.ellipse((v.b0 + v.nose) / 2, v.bot, (v.nose - v.b0) / 2 + 12, 6, 0, 0, 7); c.fill();
    const s = (n, x, y) => { const p = D.sp[n]; c.drawImage(im, p[0], p[1], p[2], p[3], x + p[4], y + p[5], p[2] / 2, p[3] / 2); };
    s("back_" + v.id, 0, 0); s("front_" + v.id, 0, 0); s("wheel_" + v.rr, v.rx, v.bot - v.rr); s("wheel_" + v.fr, v.fx, v.bot - v.fr);
  }
  function pick(i) {
    cur = i; const v = D.veh[i];
    [...$("names").children].forEach((b, j) => b.setAttribute("aria-pressed", String(j === i)));
    $("car-name").textContent = L(v.name); $("car-desc").textContent = L(v.desc);
    const bar = (t, x) => `<div><dt>${L(t)}</dt><dd><i style="width:${Math.round(x * 100)}%"></i></dd></div>`;
    $("car-stats").innerHTML = bar(["Hız", "Speed"], v.speed / maxS) + bar(["Güç", "Power"], v.force / maxF) + bar(["Yumuşaklık", "Softness"], .6 / v.spring) + `<div><dt>${L(["Fiyat", "Price"])}</dt><dd class="t">${v.price ? v.price.toLocaleString("tr-TR") + L([" ₺ oyun parası", " in-game ₺"]) : L(["Baştan senin", "Yours from the start"])}</dd></div>`;
    drawCar();
  }
  addEventListener("resize", drawCar);
  $("car-go").addEventListener("click", () => { G.setVeh(cur); $("drive").scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" }); });

  [["Araba", "Car"], ["Nostalji", "Classic"], ["Tır", "Truck"], ["Ahu-ga", "Ahooga"], ["Motor", "Moped"]].forEach((n, i) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.innerHTML = `<span ${two(n)}></span>`;
    b.addEventListener("click", () => G.play("korna" + i)); $("horns").appendChild(b);
  });

  /* bölümler */
  const AN = { kopek: "an_kopek", kaz: "an_kaz", inek: "an_inek", koyun: "an_koyun", keci: "an_keci", esek: "an_esek", leylek: "an_leylek", deve: "an_deve", ayi: "an_ayi", cocuk: "p_1" };
  D.levels.forEach(l => {
    const li = document.createElement("li"), a = AN[l.sp];
    li.innerHTML = `<div><h3 ${two(l.name)}></h3><p ${two(l.tease)}></p></div>${a ? spr(a, Math.min(62 / (D.sp[a][3] / 2), 74 / (D.sp[a][2] / 2))) : ""}`;
    $("levels").appendChild(li);
  });

  $("halay").innerHTML = ["p_0", "p_1", "p_2", "p_gelin", "p_damat", "p_3", "p_4", "p_5"].map(n => spr(n, 1.25)).join("");

  function apply() {
    document.documentElement.lang = lang;
    document.querySelectorAll("[data-en]").forEach(el => { if (el.dataset.tr === undefined) el.dataset.tr = el.textContent; el.textContent = L([el.dataset.tr, el.dataset.en]); });
    document.querySelectorAll("img[data-src-en]").forEach(m => { m.dataset.srcTr ||= m.getAttribute("src"); m.src = L([m.dataset.srcTr, m.dataset.srcEn]); });
    const v = $("video"), s = `assets/tanitim_${lang}.mp4`; if (v.getAttribute("src") !== s) { v.src = s; v.poster = `assets/shots/${lang}_1.webp`; }
    document.querySelectorAll("[data-lang-toggle]").forEach(b => (b.innerHTML = lang === "en" ? "TR/<b>EN</b>" : "<b>TR</b>/EN"));
    pick(cur); G.relabel();
  }
  document.querySelectorAll("[data-lang-toggle]").forEach(b => b.addEventListener("click", () => { lang = lang === "en" ? "tr" : "en"; try { localStorage.setItem("dy-lang", lang); } catch {} apply(); }));
  apply();
})();
