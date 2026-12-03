// Writing pages: menu, reading progress, sharing, quote sharing, contents, copy code, search and topics.
(() => {
  const root = document.documentElement;

  /* the menu on small screens */
  const menu = document.querySelector(".wr-menu");
  menu?.addEventListener("click", () => {
    const open = menu.getAttribute("aria-expanded") !== "true";
    menu.setAttribute("aria-expanded", String(open)); document.querySelector(".wr-top")?.classList.toggle("is-open", open);
  });

  /* the bar hides while reading down, returns on the way up */
  const top = document.querySelector(".wr-top"), bar = document.querySelector(".wr-progress i"), body = document.querySelector(".wr-body");
  let lastY = scrollY, ticking = false;
  const onScroll = () => {
    ticking = false;
    const y = scrollY;
    if (top && !top.classList.contains("is-open")) top.classList.toggle("is-hidden", y > 140 && y > lastY + 2);
    if (top && y < lastY - 2) top.classList.remove("is-hidden");
    lastY = y;
    if (bar && body) {
      const r = body.getBoundingClientRect(), span = r.height - innerHeight * 0.6;
      bar.style.transform = `scaleX(${Math.min(1, Math.max(0, -r.top / Math.max(1, span)))})`;
    }
  };
  addEventListener("scroll", () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true });
  onScroll();

  /* sharing */
  if (navigator.share) root.classList.add("has-native-share");
  document.querySelectorAll(".wr-share").forEach((s) => {
    const url = s.dataset.url, title = s.dataset.title;
    s.querySelector(".wr-share__native")?.addEventListener("click", () => navigator.share({ title, url }).catch(() => {}));
    const copy = s.querySelector(".wr-share__copy");
    copy?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(url); } catch (e) { const t = document.createElement("textarea"); t.value = url; document.body.appendChild(t); t.select(); document.execCommand("copy"); t.remove(); }
      copy.classList.add("is-done"); setTimeout(() => copy.classList.remove("is-done"), 1600);
    });
  });

  /* select a passage, share it as a quote */
  const pop = document.querySelector(".wr-pop"), art = document.querySelector(".wr-article");
  if (pop && body && art) {
    const quote = () => String(getSelection()).trim().replace(/\s+/g, " ");
    const hide = () => { pop.hidden = true; };
    document.addEventListener("selectionchange", () => {
      const sel = getSelection(), q = quote();
      if (!sel.rangeCount || q.length < 8 || !body.contains(sel.anchorNode)) return hide();
      const r = sel.getRangeAt(0).getBoundingClientRect();
      pop.style.left = `${r.left + r.width / 2 + scrollX}px`; pop.style.top = `${r.top + scrollY - 10}px`; pop.hidden = false;
    });
    pop.addEventListener("mousedown", (e) => e.preventDefault());
    pop.addEventListener("click", async (e) => {
      const act = e.target.closest("button")?.dataset.act; if (!act) return;
      const q = quote().slice(0, 240), url = art.dataset.url, u = encodeURIComponent(url);
      if (act === "x") open(`https://x.com/intent/post?text=${encodeURIComponent("“" + q + "”")}&url=${u}&via=iam_r7d`, "_blank", "noopener");
      if (act === "linkedin") open(`https://www.linkedin.com/sharing/share-offsite/?url=${u}`, "_blank", "noopener");
      if (act === "copy") { try { await navigator.clipboard.writeText(`“${q}”\n\n${art.dataset.title}, by Rahulraj P V\n${url}`); } catch (err) {} }
      hide();
    });
  }

  /* contents: mark the section being read */
  const toc = [...document.querySelectorAll(".wr-toc a")];
  if (toc.length && "IntersectionObserver" in window) {
    const map = new Map(toc.map((a) => [a.getAttribute("href").slice(1), a]));
    const io = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting) { toc.forEach((a) => a.classList.remove("is-on")); map.get(e.target.id)?.classList.add("is-on"); }
    }), { rootMargin: "-80px 0px -70% 0px" });
    map.forEach((_, id) => { const h = document.getElementById(id); if (h) io.observe(h); });
  }

  /* copy buttons on code */
  document.querySelectorAll(".wr-body pre").forEach((pre) => {
    const b = document.createElement("button"); b.type = "button"; b.className = "wr-copycode"; b.textContent = "Copy";
    b.addEventListener("click", async () => { try { await navigator.clipboard.writeText(pre.innerText.replace(/Copy(ied)?$/, "").trim()); b.textContent = "Copied"; setTimeout(() => (b.textContent = "Copy"), 1400); } catch (e) {} });
    pre.appendChild(b);
  });

  /* index: search and topics, ?tag= kept in the address so a topic can be shared */
  const cards = [...document.querySelectorAll(".wr-index .wr-card")];
  if (cards.length) {
    const input = document.querySelector(".wr-search input"), chips = [...document.querySelectorAll(".wr-chips button")], empty = document.querySelector(".wr-index .wr-empty");
    let tag = new URLSearchParams(location.search).get("tag") || "";
    const apply = () => {
      const q = (input?.value || "").trim().toLowerCase(); let n = 0;
      cards.forEach((c) => { const ok = (!tag || c.dataset.tags.split(" ").includes(tag)) && (!q || c.dataset.search.includes(q)); c.hidden = !ok; n += ok; });
      chips.forEach((b) => b.classList.toggle("is-on", b.dataset.tag === tag));
      if (empty) empty.hidden = n > 0;
    };
    chips.forEach((b) => b.addEventListener("click", () => {
      tag = b.dataset.tag; const u = new URL(location.href);
      tag ? u.searchParams.set("tag", tag) : u.searchParams.delete("tag"); history.replaceState(null, "", u); apply();
    }));
    input?.addEventListener("input", apply);
    apply();
  }
})();
