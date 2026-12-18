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

