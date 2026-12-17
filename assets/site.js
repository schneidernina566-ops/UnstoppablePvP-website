
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const menu = $("#menu-button"), mobile = $("#mobile-menu");
  menu?.addEventListener("click", () => { mobile.hidden = !mobile.hidden; menu.setAttribute("aria-expanded", String(!mobile.hidden)); });
  mobile?.addEventListener("click", (e) => { if (e.target.closest("a")) mobile.hidden = true; });

  $$('button[aria-label^="IP "]').forEach((b) => b.addEventListener("click", async () => {
    const label = $("span", b), ip = b.getAttribute("aria-label").slice(3, -9);
    let message = "IP kopiert";
    try { await navigator.clipboard.writeText(ip); } catch { message = "Bitte von Hand kopieren"; }
    label.textContent = message;
    setTimeout(() => { label.textContent = ip; }, 1800);
  }));

  $("#faq-search")?.addEventListener("input", (e) => {
    const q = e.target.value.trim().toLowerCase();
    $$("main section").forEach((s) => {
      const items = $$("details", s);
      items.forEach((d) => { d.hidden = q !== "" && !(d.textContent + $("h2", s).textContent).toLowerCase().includes(q); });
      s.hidden = items.every((d) => d.hidden);
    });
    $("#faq-empty").hidden = $$("main section").some((s) => !s.hidden);
  });

  $$("button[data-filter]").forEach((b) => b.addEventListener("click", () => {
    $$("button[data-filter]").forEach((x) => { x.classList.toggle("btn-primary", x === b); x.classList.toggle("btn-ghost", x !== b); });
    let shown = 0;
    $$("[data-category]").forEach((c) => { c.hidden = b.dataset.filter !== "" && c.dataset.category !== b.dataset.filter; if (!c.hidden) shown++; });
    $("#news-empty").hidden = shown > 0;
  }));

  const canvas = $("canvas"), ctx = canvas?.getContext("2d");
  if (ctx && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const resize = () => { canvas.width = canvas.offsetWidth; canvas.height = canvas.offsetHeight; };
    resize(); addEventListener("resize", resize);
    const dots = Array.from({ length: 55 }, () => ({ x: Math.random(), y: Math.random(), s: 2 + Math.random() * 3, v: 0.0003 + Math.random() * 0.0008 }));
    const draw = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      for (const d of dots) { d.y = d.y < 0 ? 1 : d.y - d.v; ctx.fillStyle = `rgba(181,107,255,${0.2 + d.y * 0.5})`; ctx.fillRect(d.x * canvas.width, d.y * canvas.height, d.s, d.s); }
      requestAnimationFrame(draw);
    };
    draw();
  }

  // ---- Verbindung zur vollen Website (assets/config.js) ----
  const SITE = ((window.UCB && window.UCB.site) || "").replace(/\/+$/, "");
  const MODES = [["Normal SMP", "normal-smp"], ["Dupe SMP", "dupe-smp"], ["Citybuild", "citybuild"], ["SMP", "smp"]];
  const MODE_NAMES = { "smp": "Unstoppable SMP", "citybuild": "Unstoppable Citybuild", "dupe-smp": "Unstoppable Dupe SMP", "normal-smp": "Unstoppable Normal SMP" };
  const MODE_LOGOS = { "smp": "smp.png", "citybuild": "citybuild.png", "dupe-smp": "dupe-smp.png", "normal-smp": "normal-smp.png" };
  const root = (document.currentScript && document.currentScript.src ? new URL("..", document.currentScript.src).href : "");

  if (SITE) {
    // Anmelden-Link und Shop auf die volle Website
    $$('a[href$="shop/"]').forEach((a) => { a.href = SITE + "/shop"; });
    const login = (cls) => { const a = document.createElement("a"); a.href = SITE + "/login"; a.className = cls; a.textContent = "Anmelden"; return a; };
    const actions = $("header .lg\\:flex.gap-2, header div.hidden.gap-2");
    if (actions) actions.insertBefore(login("btn btn-ghost btn-sm"), actions.lastElementChild);
    const mobileRow = $("#mobile-menu .mt-2.flex");
    if (mobileRow) mobileRow.insertBefore(login("btn btn-ghost btn-sm"), mobileRow.lastElementChild);
  }

  const dot = (el, cls) => { const d = el.querySelector("span[aria-hidden]"); if (d) d.className = "h-2.5 w-2.5 shrink-0 rounded-full " + cls; };
  const KEY_BY_TITLE = { "Unstoppable SMP": "smp", "Unstoppable Citybuild": "citybuild", "Unstoppable Dupe SMP": "dupe-smp", "Unstoppable Normal SMP": "normal-smp" };
  const modeOf = (el) => {
    for (let n = el.parentElement, depth = 0; n && depth < 8; n = n.parentElement, depth++) {
      // Spielmodus-Karte: die Überschrift nennt den Modus eindeutig.
      const heads = $$("h2, h3, h4", n);
      if (heads.length === 1) return KEY_BY_TITLE[heads[0].textContent.trim()] || null;
      if (heads.length > 1) return null;
      // Kurze Liste (Startseite): der Zeilentext nennt den Modus.
      let t = n.textContent || "";
      const hits = new Set();
      for (const [label, key] of MODES) { if (t.includes(label)) { hits.add(key); t = t.split(label).join(" "); } }
      if (hits.size === 1) return [...hits][0];
      if (hits.size > 1) return null;
    }
    return null;
  };
  const modeStatusLabels = () => $$("span.inline-flex.items-center.gap-2.text-sm").filter((e) => e.id !== "net-state" && e.lastChild && e.lastChild.nodeType === 3);
  const labelsByMode = () => modeStatusLabels().map((el) => [el, modeOf(el)]).filter(([, k]) => k);

  const statusText = (s) => !s || !s.known ? "Status momentan nicht verfügbar" : s.online ? `Online · ${s.players} / ${s.maxPlayers} Spieler` : "Offline";
  const statusColor = (s) => !s || !s.known ? "bg-white/40" : s.online ? "bg-emerald-400" : "bg-red-400";

  function applyNetwork(data) {
    const byKey = Object.fromEntries(data.servers.map((x) => [x.key, x]));
    for (const [el, key] of labelsByMode()) { el.lastChild.textContent = statusText(byKey[key]); dot(el, statusColor(byKey[key])); }
    const state = $("#net-state");
    if (state) {
      const known = data.servers.some((x) => x.known);
      state.lastElementChild.textContent = known ? `${data.online} von ${data.servers.length} Modi online` : "Status momentan nicht verfügbar";
      state.firstElementChild.className = "h-2.5 w-2.5 shrink-0 rounded-full " + (known ? (data.online > 0 ? "bg-emerald-400" : "bg-red-400") : "bg-white/40");
      const pl = $("#net-players"); if (pl) pl.textContent = known ? String(data.players) : "–";
    }
  }

  async function fetchNetwork() {
    const r = await fetch(SITE + "/api/network", { signal: AbortSignal.timeout(6000), cache: "no-store" });
    if (!r.ok) throw new Error();
    const d = await r.json();
    if (!Array.isArray(d.servers)) throw new Error();
    return d;
  }

  // ---- Statusseite ----
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const lvl = (good, warn, v) => v == null ? "" : v >= good ? "st-good" : v >= warn ? "st-warn" : "st-bad";
  const lvlLow = (good, warn, v) => v == null ? "" : v < good ? "st-good" : v < warn ? "st-warn" : "st-bad";
  const mb = (v) => v == null ? "–" : v >= 1024 ? (v / 1024).toFixed(1).replace(".", ",") + " GB" : v + " MB";
  const up = (sec) => { if (sec == null) return "–"; const d = Math.floor(sec / 86400), h = Math.floor(sec % 86400 / 3600), m = Math.floor(sec % 3600 / 60); return d ? `${d} Tg. ${h} Std.` : h ? `${h} Std. ${m} Min.` : `${m} Min.`; };
  const metric = (label, value, cls, hint) => { const w = el("div"); w.append(el("dt", null, label)); const dd = el("dd", cls || "", value); w.append(dd); if (hint) w.append(el("div", "st-small", hint)); return w; };

  function renderCard(s) {
    const c = el("section", "glass st-card");
    const head = el("div", "st-head");
    const img = el("img"); img.src = root + "logos/" + (MODE_LOGOS[s.key] || "smp.png"); img.alt = ""; img.width = 40; img.height = 40;
    const title = el("div"); title.append(el("h2", null, MODE_NAMES[s.key] || s.key));
    const st = el("div", "muted"); const d = el("span", "st-dot " + (s.known ? (s.online ? "on" : "off") : "")); st.append(d, document.createTextNode(statusText(s)));
    title.append(st); head.append(img, title); c.append(head);
    if (!s.known) { c.append(el("p", "muted", "Dieser Server hat noch keine Statistiken gesendet. Sobald UnstoppableStats dort läuft, erscheinen sie hier.")); return c; }
    if (!s.online) { c.append(el("p", "muted", "Offline. Letzte Meldung: " + (s.updatedAt ? new Date(s.updatedAt).toLocaleString("de-DE") : "–"))); return c; }
    const dl = el("dl", "st-metrics");
    dl.append(
      metric("Spieler", `${s.players}/${s.maxPlayers}`),
      metric("TPS", s.tps != null ? s.tps.toFixed(1).replace(".", ",") : "–", lvl(18, 15, s.tps)),
      metric("MSPT", s.mspt != null ? s.mspt.toFixed(1).replace(".", ",") + " ms" : "–", lvlLow(40, 50, s.mspt)),
      metric("CPU (Server)", s.cpuProcess != null ? Math.round(s.cpuProcess) + " %" : "–", lvlLow(70, 90, s.cpuProcess)),
      metric("Laufzeit", up(s.uptimeSeconds)),
      metric("Version", s.version || "–", "", s.software || ""));
    c.append(dl);
    if (s.ramUsedMb != null && s.ramMaxMb) {
      const pct = Math.min(100, s.ramUsedMb / s.ramMaxMb * 100);
      const box = el("div", "st-ram"), top = el("div", "st-ram-top"); top.append(el("span", null, "Arbeitsspeicher"), el("span", null, `${mb(s.ramUsedMb)} von ${mb(s.ramMaxMb)}`));
      const bar = el("div", "st-bar"), fill = el("span"); fill.style.width = pct + "%"; fill.style.background = pct < 70 ? "#7ce38b" : pct < 90 ? "#ffb020" : "#ff6b6b"; bar.append(fill); box.append(top, bar); c.append(box);
    }
    const extra = [s.worlds != null && `${s.worlds} Welten`, s.loadedChunks != null && `${s.loadedChunks} Chunks`, s.entities != null && `${s.entities} Entities`].filter(Boolean);
    if (extra.length) c.append(el("p", "st-small", extra.join(" · ")));
    if (s.playerList && s.playerList.length) { const ul = el("ul", "st-players"); ul.setAttribute("aria-label", "Spieler online"); for (const p of s.playerList.slice(0, 60)) ul.append(el("li", null, p.name)); c.append(ul); }
    return c;
  }

  const board = $("#status-board");
  async function loadBoard() {
    const note = $("#status-note");
    if (!SITE) { board.replaceChildren(); note.textContent = "Live-Statistiken erscheinen hier, sobald die Seite mit der Website-API verbunden ist (assets/config.js). Den Spielerstand siehst du bis dahin auf der Startseite."; return; }
    try {
      const d = await fetchNetwork();
      board.replaceChildren(...d.servers.map(renderCard));
      note.textContent = "Die Werte kommen vom Plugin UnstoppableStats auf dem jeweiligen Server und werden alle 15 Sekunden aktualisiert. Stand: " + new Date().toLocaleTimeString("de-DE") + " Uhr.";
    } catch { note.textContent = "Der Status konnte nicht geladen werden. Bitte versuche es später erneut."; }
  }
  if (board) { loadBoard(); setInterval(() => { if (!document.hidden) loadBoard(); }, 15000); }

  // ---- Netzwerkstatus (Startseite, Spielmodi) ----
  const state = $("#net-state");
  if (SITE && (state || modeStatusLabels().length)) {
    const tick = async () => { try { applyNetwork(await fetchNetwork()); } catch { /* alter Stand bleibt */ } };
    tick(); setInterval(() => { if (!document.hidden) tick(); }, 15000);
  } else if (state) {
    const show = (color, text, players = "–") => {
      state.lastElementChild.textContent = text;
      state.firstElementChild.className = "h-2.5 w-2.5 shrink-0 rounded-full " + color;
      $("#net-players").textContent = players;
    };
    const load = async () => {
      try {
        const r = await fetch("https://api.mcstatus.io/v2/status/java/" + encodeURIComponent(state.dataset.ip), { signal: AbortSignal.timeout(6000) });
        if (!r.ok) throw new Error();
        const d = await r.json();
        if (d.online === true && Number.isInteger(d.players?.online)) show("bg-emerald-400", `Online · ${d.players.online} / ${d.players.max} Spieler`, d.players.online);
        else if (d.online === false) show("bg-red-400", "Offline");
        else throw new Error();
      } catch { show("bg-white/40", "Status momentan nicht verfügbar"); }
    };
    load(); setInterval(load, 60000);
  }
})();
