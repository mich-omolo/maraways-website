/* Turns the generated MW_DATA into the shapes the map, scenery and photo
   modules expect, and runs the small bits of page UI. */
var D = window.MW_DATA;

function toPairs(o) {                       /* {k:{name,lat,lng}} -> {k:[name,lat,lng]} */
  var out = {};
  for (var k in o) out[k] = [o[k].name, o[k].lat, o[k].lng];
  return out;
}
var P = toPairs(D.ea), W = toPairs(D.world);
var EA = D.safaris, INTL = D.holidays, ALL = EA.concat(INTL);
EA.forEach(function (t) { t.region = "ea"; });
INTL.forEach(function (t) { t.region = "intl"; });
var KIND = D.scenes;

function dict(t) { return t.region === "intl" ? W : P; }
function seqOf(t) {
  var X = dict(t);
  return t.stops.filter(function (s, j, a) { return j === 0 || s !== a[j - 1]; })
                .map(function (s) { return X[s][0]; });
}

var listEl = document.getElementById("triplist"),
    selEl  = document.getElementById("f-trip"),
    detail = document.getElementById("detail"),
    MODE   = "ea";

function renderList() {
  if (!listEl) return;
  var arr = MODE === "ea" ? EA : INTL;
  listEl.innerHTML = "";
  arr.forEach(function (t) {
    var li = document.createElement("li");
    li.innerHTML = '<button class="trip" data-id="' + t.id + '" aria-pressed="false">' +
      '<span class="nm">' + t.name + '</span>' +
      '<span class="pr">from $' + t.price.toLocaleString("en-US") + '</span>' +
      '<span class="me">' + t.meta + '</span></button>';
    listEl.appendChild(li);
  });
}
renderList();

/* ---- enquiry form: present on most pages ---- */
var fd = document.getElementById("f-date"), fa = document.getElementById("f-ad"),
    fc = document.getElementById("f-ch"), wa = document.getElementById("go-wa"),
    ml = document.getElementById("go-mail"), note = document.getElementById("note");

function summary() {
  var t = ALL.filter(function (x) { return x.id === (selEl && selEl.value); })[0] || ALL[0];
  var d = (fd && fd.value)
    ? new Date(fd.value + "T00:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })
    : "dates still flexible";
  var ad = Math.max(1, parseInt((fa && fa.value) || "2", 10)),
      ch = Math.max(0, parseInt((fc && fc.value) || "0", 10));
  return "Hello Maraways — I\u2019d like a quote for " + t.name + " (" + t.nights + " nights), departing " + d +
    ", for " + ad + " adult" + (ad > 1 ? "s" : "") +
    (ch ? " and " + ch + " child" + (ch > 1 ? "ren" : "") + " under 12" : "") +
    ". Could you send availability and a full price?";
}
function refresh() {
  if (!wa) return;
  var s = summary();
  wa.href = "https://wa.me/" + D.whatsapp + "?text=" + encodeURIComponent(s);
  if (ml) ml.href = "mailto:" + D.email +
    "?subject=" + encodeURIComponent("Travel enquiry — " + (selEl ? selEl.options[selEl.selectedIndex].text : "")) +
    "&body=" + encodeURIComponent(s);
  if (note) note.textContent = "Sends: \u201C" + s.slice(0, 54) + "\u2026\u201D";
}
[selEl, fd, fa, fc].forEach(function (el) {
  if (!el) return;
  el.addEventListener("input", refresh);
  el.addEventListener("change", refresh);
});
refresh();

/* ---- mobile navigation ---- */
var navBtn = document.getElementById("navtoggle");
if (navBtn) navBtn.addEventListener("click", function () {
  var open = document.body.classList.toggle("nav-open");
  navBtn.setAttribute("aria-expanded", open ? "true" : "false");
});
