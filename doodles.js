/* hand-drawn doodles in Education and Experience draw themselves when they scroll into view */
(function () {
  var box = document.querySelector(".edu-next"); if (!box) return;
  box.querySelectorAll(".dd path, .dd circle").forEach(function (p) {
    var n = Math.ceil(p.getTotalLength ? p.getTotalLength() : 200); p.style.strokeDasharray = n; p.style.strokeDashoffset = n;
  });
  new IntersectionObserver(function (es, o) { es.forEach(function (e) { if (e.isIntersecting) { box.classList.add("dd-on"); o.disconnect(); } }); }, { threshold: .15 }).observe(box);
})();
