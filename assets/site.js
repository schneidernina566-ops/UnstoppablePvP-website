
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

  const state = $("#net-state");
  if (state) {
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
