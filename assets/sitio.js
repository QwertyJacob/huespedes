{
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

/* campo de células: azules del cuerpo, naranjas de otra persona */
const campo = c => {
  const tira = c.classList.contains("tira"), k = Math.min(2, devicePixelRatio || 1), W = c.width = Math.round(c.clientWidth * k), H = c.height = Math.round(c.clientHeight * k);
  if (!W) return;
  const g = c.getContext("2d"), css = getComputedStyle(document.documentElement), col = v => css.getPropertyValue(v).trim();
  let s = +c.dataset.s || 41; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const p = tira ? 20 * k : W / 50, nx = tira ? Math.ceil(W / p) : 50, ny = tira ? Math.ceil(H / p) : 30, w = W / nx, h = H / ny;
  const otras = new Set(tira ? [ny * Math.floor(nx * +c.dataset.x) + 2] : [ny * 13 + 9, ny * 33 + 21, ny * 40 + 6]);
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) {
    const o = otras.has(ny * i + j), x = (i + .5 + (rnd() - .5) * .7) * w, y = (j + .5 + (rnd() - .5) * .7) * h, r = p * (o ? .42 : .23 + rnd() * .15);
    g.globalAlpha = o ? 1 : .45 + rnd() * .55; g.fillStyle = col(o ? "--guest" : "--cell");
    g.beginPath(); g.ellipse(x, y, r * (.8 + rnd() * .3), r, rnd() * 3.1, 0, 6.3); g.fill();
  }
};
const lienzos = $$("canvas"), pinta = () => lienzos.forEach(campo);
pinta();
matchMedia("(prefers-color-scheme:dark)").addEventListener("change", pinta);
let rz, ancho = innerWidth; addEventListener("resize", () => { if (innerWidth !== ancho) { ancho = innerWidth; clearTimeout(rz); rz = setTimeout(pinta, 150); } });

/* recuadro: fichas, citas originales y datos de las figuras */
const pop = document.body.appendChild(Object.assign(document.createElement("div"), { id: "pop", hidden: true }));
pop.setAttribute("role", "status");
let de = null, t1, t2, datos;
const fichas = () => datos ??= fetch("assets/fichas.json").then(r => r.ok ? r.json() : Promise.reject()).catch(() => { datos = null; return {}; });
const pon = (el, h) => {
  de = el; pop.innerHTML = h; pop.hidden = false;
  const r = el.getClientRects()[0] || el.getBoundingClientRect(), b = pop.getBoundingClientRect();
  const x = Math.max(12, Math.min(r.left + r.width / 2 - b.width / 2, document.documentElement.clientWidth - b.width - 12)), arriba = r.top > b.height + 14;
  pop.style.left = x + scrollX + "px"; pop.style.top = scrollY + (arriba ? r.top - b.height - 8 : r.bottom + 8) + "px";
};
const muestra = async el => {
  clearTimeout(t2); if (de === el && !pop.hidden) return;
  if (el.dataset.o) return pon(el, `<span class="s">Original:</span> “${esc(el.dataset.o)}”`);
  if (el.dataset.tip) return pon(el, esc(el.dataset.tip));
  de = el; const f = (await fichas())[el.dataset.f];
  if (f && de === el) pon(el, `<b>${esc(f[0])}</b><p class="s">Ficha ${esc(el.dataset.f.replace(":", "·"))}, ${esc(f[1])}</p>${f[2] ? `<p>${esc(f[2])}</p>` : ""}${sinRaton ? `<p><a href="${esc(el.getAttribute("href"))}">Ver la ficha</a></p>` : ""}`);
};
const quita = () => { clearTimeout(t1); clearTimeout(t2); pop.hidden = true; de = null; };
const SEL = ".ref,.cit,[data-tip]";
let sinRaton = matchMedia("(hover:none)").matches;
addEventListener("pointerdown", e => { sinRaton = e.pointerType !== "mouse"; }, true);
document.addEventListener("pointerover", e => {
  if (e.pointerType !== "mouse") return;
  if (pop.contains(e.target)) return clearTimeout(t2);
  const el = e.target.closest?.(SEL); clearTimeout(t1);
  if (el) { clearTimeout(t2); t1 = setTimeout(muestra, 90, el); } else if (de) { clearTimeout(t2); t2 = setTimeout(quita, 180); }
});
document.addEventListener("focusin", e => { const el = e.target.closest?.(SEL); if (el && el.matches(":focus-visible")) muestra(el); });
document.addEventListener("focusout", e => { if (e.target === de && !pop.contains(e.relatedTarget)) t2 = setTimeout(quita, 180); });
document.addEventListener("keydown", e => { if (e.key === "Escape") quita(); });
document.addEventListener("click", e => {
  const el = e.target.closest?.(SEL);
  if (el && sinRaton && !pop.contains(el)) { if (el.matches("a")) e.preventDefault(); de === el && !pop.hidden ? quita() : muestra(el); return; }
  const a = e.target.closest?.('a[href^="#"]');
  if (a) { const id = a.getAttribute("href").slice(1); if (abre(id) && location.hash.slice(1) === id) $("#" + CSS.escape(id)).scrollIntoView(); }
  if (!pop.contains(e.target) || a) quita();
});

/* fichas plegadas */
const abre = id => {
  const d = id && document.getElementById(id); if (!d) return false;
  for (let p = d; p; p = p.parentElement) if (p.tagName === "DETAILS") p.open = true;
  $$(".ficha.aqui").forEach(x => x.classList.remove("aqui")); if (d.matches(".ficha")) d.classList.add("aqui");
  return true;
};
const ve = () => { const id = decodeURIComponent(location.hash.slice(1)); if (abre(id)) document.getElementById(id).scrollIntoView(); };
addEventListener("hashchange", ve); if (location.hash) { ve(); document.fonts?.ready.then(ve); }
const todas = $("#todas");
if (todas) { todas.hidden = false; todas.addEventListener("click", () => { const f = $$(".ficha"), v = !f.every(x => x.open); f.forEach(x => { x.open = v; }); todas.textContent = v ? "Cerrar todas" : "Abrir todas"; }); }

/* índice */
const toc = $(".toc");
if (toc) {
  const d = $("details", toc), mq = matchMedia("(max-width:900px)"), m = () => { d.open = !mq.matches; }; m(); mq.addEventListener("change", m);
  toc.classList.add("js");
  d.addEventListener("click", e => { if (e.target.closest("a") && mq.matches) d.open = false; });
  const L = $$("a", toc).map(a => [a, document.getElementById(a.getAttribute("href").slice(1))]).filter(x => x[1]);
  let pide = false; const marca = () => {
    pide = false; let y = null; for (const x of L) if (x[1].getBoundingClientRect().top < innerHeight * .3) y = x; y ??= L[0];
    $$(".ya", toc).forEach(a => a.classList.remove("ya")); $$(".on", toc).forEach(a => a.classList.remove("on"));
    y[0].classList.add("ya"); for (let p = y[0].closest("li"); p && toc.contains(p); p = p.parentElement.closest("li")) p.classList.add("on");
  };
  marca(); addEventListener("scroll", () => { if (!pide) { pide = true; requestAnimationFrame(marca); } }, { passive: true });
}

/* simulación del muestreo */
const sim = $("#sim");
if (sim) {
  $(".ctl", sim).hidden = false;
  const C = $("#s-c"), N = $("#s-n"), dos = v => +v.toPrecision(v < 1 ? 1 : 2), es = v => v.toLocaleString("es-ES", { useGrouping: "always", maximumFractionDigits: 2 });
  const poisson = l => { const L = Math.exp(-l); let k = 0, p = Math.random(); while (p > L && k < 60) { k++; p *= Math.random(); } return k; };
  const hace = () => {
    const c = dos(10 ** C.value), n = dos(10 ** N.value), l = c * n / 1e6, p = Math.exp(-l) * 100;
    $("#o-c").textContent = es(c); $("#o-n").textContent = es(n);
    $("#sim-p").textContent = p < 1 ? "Menos del 1%" : p > 99 && p < 100 ? "Más del 99%" : Math.round(p) + "%";
    const k = $$("#tubos i").map(i => { const s = poisson(l) > 0; i.className = s ? "si" : ""; return s; }).filter(Boolean).length;
    $("#sim-n").textContent = `En estas 40 extracciones simuladas, ${k} dan positivo y ${40 - k} negativo.`;
    $("#tubos").setAttribute("aria-label", `Cuarenta extracciones simuladas: ${k} encuentran células y ${40 - k} no.`);
  };
  C.addEventListener("input", hace); N.addEventListener("input", hace); $("#s-b").addEventListener("click", hace);
}

/* página de fuentes */
const q = $("#q");
if (q) {
  $(".filtros").hidden = false;
  const llano = s => s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""), li = $$(".lf li").map(x => [x, llano(x.textContent)]), c = $("#fc"), e = $("#fe");
  const filtra = () => {
    const w = llano(q.value).split(/\s+/).filter(Boolean); let n = 0;
    for (const [x, t] of li) { const v = (!c.value || x.dataset.c === c.value) && (!e.value || x.dataset.e === e.value) && w.every(y => t.includes(y)); x.hidden = !v; n += v; }
    $("#cu").textContent = n === li.length ? `${n} fichas` : n ? `${n} de ${li.length} fichas` : "Ninguna ficha coincide. Prueba con menos palabras o quita un filtro.";
  };
  [q, c, e].forEach(x => x.addEventListener("input", filtra));
  let pedido = false; const trae = () => {                         // el texto de las fichas se pide solo cuando alguien busca
    if (pedido) return; pedido = true;
    fetch("assets/textos.json").then(r => r.json()).then(T => { for (const x of li) x[1] += " " + llano(T[x[0].dataset.i] || ""); filtra(); }).catch(() => { pedido = false; });
  };
  q.addEventListener("focus", trae); q.addEventListener("input", trae);
  const h = new URLSearchParams(location.search).get("q"); if (h) { q.value = h; trae(); } filtra();
}
}
