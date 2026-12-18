/* Festival greeting in the top corner of the header.
   Each festival shows for a few days around its main day, then goes by itself.
   Dates: Easter (Western, computed), Lunar New Year (Chinese calendar), Eid (Umm al-Qura
   calendar; the day may move by one with the moon sighting, so the window is a few days wide),
   Diwali, Holi, Thiruvonam and Vishu (Indian calendars, checked against published tables). */
(function () {
  var el = document.getElementById("xmas");
  if (!el) return;

  var D = {
    easter:  ["2027-03-28","2028-04-16","2029-04-01","2030-04-21","2031-04-13","2032-03-28","2033-04-17","2034-04-09","2035-03-25","2036-04-13"],
    lunar:   ["2027-02-06","2028-01-26","2029-02-13","2030-02-03","2031-01-23","2032-02-11","2033-01-31","2034-02-19","2035-02-08","2036-01-28"],
    fitr:    ["2027-03-09","2028-02-26","2029-02-14","2030-02-04","2031-01-24","2032-01-14","2033-01-02","2033-12-23","2034-12-12","2035-12-01","2036-11-19"],
    adha:    ["2027-05-16","2028-05-05","2029-04-24","2030-04-13","2031-04-02","2032-03-22","2033-03-11","2034-03-01","2035-02-18","2036-02-07"],
    /* Indian festival dates: Drik Panchang, timeanddate, Prokerala, QPP; 2032 on are provisional */
    diwali:  ["2027-10-29","2028-10-17","2029-11-05","2030-10-26","2031-11-14","2032-11-02","2033-10-22","2034-11-10","2035-10-30","2036-10-18"],
    holi:    ["2027-03-22","2028-03-11","2029-03-01","2030-03-20","2031-03-09","2032-03-27","2033-03-16","2034-03-05","2035-03-24","2036-03-12"],
    onam:    ["2027-09-12","2028-09-01","2029-08-22","2030-09-09","2031-08-30","2032-09-16","2033-09-07","2034-08-28","2035-09-14","2036-09-03"],
    vishu:   ["2027-04-15","2028-04-14","2029-04-14","2030-04-15","2031-04-15"]
  };

  /* days shown before and after the main day */
  var WIN = { easter: [2, 1], lunar: [1, 6], fitr: [1, 2], adha: [1, 2], diwali: [2, 2], holi: [2, 1], onam: [3, 1], vishu: [1, 1] };

  var S = 'stroke="#b8a26a" stroke-width="1"';
  function bauble(fill, h, r, cls) {
    var cy = h - r - 1;
    return '<svg class="fx fx--swing ' + (cls || "") + '" viewBox="0 0 24 ' + h + '" style="height:' + (h * 0.95) + 'px" aria-hidden="true"><path d="M12 0V' + (cy - r - 3) + '" ' + S + '/><rect x="9.5" y="' + (cy - r - 4) + '" width="5" height="4" rx="1" fill="#c9a94a"/><circle cx="12" cy="' + cy + '" r="' + r + '" fill="' + fill + '"/><path d="M' + (12 - r + 2) + ' ' + (cy - 2) + 'q' + (r - 2) + ' 5 ' + (2 * r - 4) + ' 0" stroke="#f3d27a" stroke-width="1.5" fill="none"/><circle cx="' + (12 - r / 3) + '" cy="' + (cy - r / 2.4) + '" r="2" fill="#fff" opacity=".55"/></svg>';
  }
  var ART = {
    xmas: bauble("#c0392b", 50, 10) + bauble("#1b6e3c", 36, 9, "fx--slow"),
    ny: bauble("#c9a227", 50, 10) + bauble("#b9c3cc", 36, 9, "fx--slow"),
    lunar: '<svg class="fx fx--swing" viewBox="0 0 30 58" style="height:56px" aria-hidden="true"><path d="M15 0v12" ' + S + '/><rect x="9" y="11" width="12" height="4" rx="1" fill="#d4a017"/><ellipse cx="15" cy="27" rx="13" ry="12" fill="#d0201a"/><path d="M15 15v24M9 16q-4 11 0 22M21 16q4 11 0 22" stroke="#f2b33d" stroke-width="1" fill="none" opacity=".8"/><rect x="9" y="38" width="12" height="4" rx="1" fill="#d4a017"/><path d="M13 42v12M15 42v14M17 42v12" stroke="#d0201a" stroke-width="1.4"/></svg>',
    eid: '<svg class="fx fx--swing" viewBox="0 0 30 60" style="height:58px" aria-hidden="true"><path d="M15 0v10" ' + S + '/><path d="M10 10h10l-2 5h-6z" fill="#c9a227"/><path d="M8 16h14l3 9-3 15H8L5 25z" fill="#d9b44a"/><path d="M10 20h10l2 6-2 11H10l-2-11z" fill="#fff3c4"/><circle cx="15" cy="28" r="2.6" fill="#ffb300"/><path d="M8 40h14l-3 5h-8z" fill="#c9a227"/><path d="M15 45v8" ' + S + '/></svg>' +
         '<svg class="fx fx--glow" viewBox="0 0 26 26" style="height:24px;margin-top:6px" aria-hidden="true"><path d="M17 3a10 10 0 1 0 6 16A8 8 0 1 1 17 3z" fill="#d4a017"/><path d="M20 8l.9 2.2 2.3.2-1.8 1.5.6 2.3-2-1.3-2 1.3.6-2.3-1.8-1.5 2.3-.2z" fill="#d4a017"/></svg>',
    /* Indian festival dates: Drik Panchang, timeanddate, Prokerala, QPP; 2032 on are provisional */
    diwali: '<svg class="fx" viewBox="0 0 40 34" style="height:32px;margin-top:10px" aria-hidden="true"><path class="fx-flame" d="M20 2c4 6 5 9 4 12a4 4 0 0 1-8 0c-1-3 0-6 4-12z" fill="#ffb300"/><path class="fx-flame" d="M20 7c2 4 2.5 5.5 2 7a2 2 0 0 1-4 0c-.5-1.5 0-3 2-7z" fill="#fff1b0"/><path d="M3 18h34c-2 9-9 14-17 14S5 27 3 18z" fill="#b5541c"/><path d="M3 18h34" stroke="#7a3410" stroke-width="2"/><path d="M8 24q12 5 24 0" stroke="#f3c26b" stroke-width="1.4" fill="none"/></svg>',
    holi: '<svg class="fx fx--pulse" viewBox="0 0 46 34" style="height:32px;margin-top:8px" aria-hidden="true"><circle cx="12" cy="20" r="10" fill="#ff4fa3" opacity=".8"/><circle cx="24" cy="13" r="10" fill="#ffd23f" opacity=".8"/><circle cx="33" cy="22" r="10" fill="#22b573" opacity=".75"/><circle cx="22" cy="25" r="8" fill="#3d8bff" opacity=".7"/><circle cx="5" cy="8" r="2" fill="#ff4fa3"/><circle cx="42" cy="9" r="2" fill="#3d8bff"/><circle cx="40" cy="31" r="1.6" fill="#ffd23f"/></svg>',
    easter: '<svg class="fx fx--wobble" viewBox="0 0 30 38" style="height:34px;margin-top:8px" aria-hidden="true"><path d="M15 2C7 2 2 14 2 23c0 8 6 13 13 13s13-5 13-13C28 14 23 2 15 2z" fill="#9ad0f5"/><path d="M3 18l4-3 4 3 4-3 4 3 4-3 4 3" stroke="#ff8fb1" stroke-width="2" fill="none"/><path d="M2.5 26h25" stroke="#ffd23f" stroke-width="3"/><circle cx="9" cy="31.5" r="1.6" fill="#fff"/><circle cx="15" cy="32" r="1.6" fill="#fff"/><circle cx="21" cy="31.5" r="1.6" fill="#fff"/></svg>',
    vishu: '<svg class="fx fx--swing" viewBox="0 0 30 60" style="height:58px" aria-hidden="true"><path d="M15 0v10q-3 18 0 40" stroke="#7a8b3a" stroke-width="1.4" fill="none"/>' +
           [[15,12,4],[11,17,3.6],[19,18,3.6],[13,23,3.4],[18,25,3.4],[14,30,3.2],[17,34,3],[14,39,2.8],[16,43,2.6],[15,47,2.4]].map(function (c) { return '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="' + c[2] + '" fill="#ffd000" stroke="#e6a700" stroke-width=".6"/>'; }).join("") + '</svg>',
    onam: '<svg class="fx fx--spin" viewBox="0 0 40 40" style="height:36px;margin-top:6px" aria-hidden="true">' +
          (function () { var s = "", i, a; for (i = 0; i < 12; i++) { a = i * 30; s += '<ellipse cx="20" cy="7" rx="3.4" ry="6" fill="' + (i % 2 ? "#ff8a00" : "#ffd000") + '" transform="rotate(' + a + ' 20 20)"/>'; } for (i = 0; i < 8; i++) { a = i * 45 + 22; s += '<ellipse cx="20" cy="12" rx="2.6" ry="4.4" fill="#e53935" transform="rotate(' + a + ' 20 20)"/>'; } return s; })() +
          '<circle cx="20" cy="20" r="5.5" fill="#fff8e1"/><circle cx="20" cy="20" r="2.6" fill="#7cb342"/></svg>'
  };
  ART.fitr = ART.adha = ART.eid;
  var TEXT = { xmas: "Happy Christmas", lunar: "Happy Lunar New Year", fitr: "Eid Mubarak", adha: "Eid Mubarak", diwali: "Happy Diwali", holi: "Happy Holi", easter: "Happy Easter", vishu: "Happy Vishu", onam: "Happy Onam" };
  var COLOR = { xmas: "#a8231a", ny: "#9a7b1c", lunar: "#c0150f", fitr: "#1b6e3c", adha: "#1b6e3c", diwali: "#c25a0a", holi: "#d81b7a", easter: "#3b7fc4", vishu: "#a87b00", onam: "#2e7d32" };

  /* ?festival=diwali previews a theme on any day */
  var force = (location.search.match(/[?&]festival=(\w+)/) || [])[1];
  var now = new Date(), today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), DAY = 864e5;
  var pick = null, best = 1e9;
  function consider(key, main, before, after) {
    var d = (today - main) / DAY;
    if (d >= -before && d <= after && Math.abs(d) < best) { best = Math.abs(d); pick = { key: key, main: main }; }
  }
  Object.keys(D).forEach(function (k) {
    D[k].forEach(function (s) { var p = s.split("-"); consider(k, Date.UTC(+p[0], +p[1] - 1, +p[2]), WIN[k][0], WIN[k][1]); });
  });
  var y = now.getFullYear(), m = now.getMonth(), t = now.getDate();
  if (m === 11 && t <= 26) consider("xmas", Date.UTC(y, 11, 25), 24, 1);
  if ((m === 11 && t >= 27) || (m === 0 && t <= 7)) consider("ny", Date.UTC(m === 0 ? y : y + 1, 0, 1), 5, 6);
  if (force && ART[force]) pick = { key: force, main: Date.UTC(y + (force === "ny" ? 1 : 0), 0, 1) };
  if (!pick) { el.remove(); return; }

  var key = pick.key, text = TEXT[key] || ("Happy New Year " + new Date(pick.main).getUTCFullYear());
  el.setAttribute("aria-label", text);
  el.innerHTML = '<span class="xmas__t" style="color:' + COLOR[key] + '">' + text + '<i aria-hidden="true">✦</i></span><span class="xmas__art">' + ART[key] + '</span>';
  el.className = "xmas xmas--" + key;
  document.documentElement.classList.add("season-" + key);

  /* only at the top of the page: it fades out and stops moving once you scroll */
  var up = null;
  function onScroll() { var u = scrollY < 60; if (u !== up) { up = u; el.classList.toggle("is-away", !u); } }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
