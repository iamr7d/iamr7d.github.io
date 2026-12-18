// Fold-out sections: "Open the live demos" and "Read the rest of my journey".
document.querySelectorAll(".more-btn").forEach(b => {
  const body = document.getElementById(b.dataset.more);
  if (!body) return;
  const label = b.innerHTML;
  b.addEventListener("click", () => {
    const open = body.hidden;
    body.hidden = !open;
    b.setAttribute("aria-expanded", open);
    b.innerHTML = open ? "Close &uarr;" : label;
    if (!open) b.closest(".more-wrap").scrollIntoView({ block: "center" });
    // let layout-dependent scripts (fit, thread, canvases) re-measure
    setTimeout(() => dispatchEvent(new Event("resize")), 50);
    setTimeout(() => dispatchEvent(new Event("resize")), 700);
  });
});

// Kannadi and Mayilpeeli open in a popup on this page instead of a new page.
document.querySelectorAll("a[data-pop]").forEach(a => a.addEventListener("click", e => {
  if (e.metaKey || e.ctrlKey || e.shiftKey) return;
  e.preventDefault();
  const d = document.createElement("dialog");
  d.className = "pop";
  d.innerHTML = '<iframe src="' + a.getAttribute("href") + '" title="' + (a.getAttribute("aria-label") || a.textContent) + '" allow="autoplay; fullscreen"></iframe><button type="button" aria-label="Close">&times;</button>';
  document.body.append(d);
  d.showModal();
  document.documentElement.style.overflow = "hidden";
  const close = () => { d.close(); d.remove(); document.documentElement.style.overflow = ""; };
  d.querySelector("button").onclick = close;
  d.addEventListener("cancel", e2 => { e2.preventDefault(); close(); });
  d.onclick = ev => { if (ev.target === d) close(); };
}));
