/* Maraways static site generator.
   No dependencies. Reads src/, writes dist/.
   Run: node build.mjs      Watch: node build.mjs --watch          */

import { readFileSync, writeFileSync, mkdirSync, rmSync, readdirSync, statSync, copyFileSync, existsSync, watch } from "node:fs";
import { join, dirname, extname } from "node:path";

const SRC = "src", OUT = "dist", PUB = "public";
const read = (p) => readFileSync(p, "utf8");
const data = (f) => JSON.parse(read(join(SRC, "data", f)));

/* ---------------------------------------------------------------- data */
const site     = data("site.json");
const places   = data("places.json");
const safaris  = data("safaris.json").map(t => ({ ...t, region: "ea",   base: "safaris"  }));
const holidays = data("holidays.json").map(t => ({ ...t, region: "intl", base: "holidays" }));
const services = data("services.json");
const trips    = [...safaris, ...holidays];

const money = (n) => "$" + n.toLocaleString("en-US");
const clip  = (s, n = 155) => s.length <= n ? s : s.slice(0, s.lastIndexOf(" ", n - 1)).replace(/[,;:]$/, "") + "…";
const esc   = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const url   = (t) => `/${t.base}/${t.slug}/`;
const dict  = (t) => (t.region === "intl" ? places.world : places.ea);
const photo = (t) => (t.image ? "/images/" + t.image : "/images/trips/" + t.slug + ".jpg");
const photoAlt = (t) => "/images/trips/" + t.slug + ".jpg";
const route = (t) => t.stops.filter((s, i, a) => i === 0 || s !== a[i - 1]).map(s => dict(t)[s].name);

/* -------------------------------------------------------------- layout */
const shell = read(join(SRC, "templates", "base.html"));
const partial = (n) => read(join(SRC, "templates", n + ".html"));

function page({ title, description, body, path, cls = "", jsonld = "", og = "" }) {
  const canonical = site.baseUrl + path;
  const html = shell
    .replace(/{{title}}/g, esc(title))
    .replace(/{{description}}/g, esc(description))
    .replace(/{{canonical}}/g, canonical)
    .replace(/{{bodyclass}}/g, cls)
    .replace(/{{stage}}/g, cls.includes("has-map")
      ? '<div id="stage" aria-hidden="true"><div id="fallback"></div><div id="labels"></div><div id="boot">BUILDING MAP</div></div>\n<div class="scrim" aria-hidden="true"></div>'
      : "")
    .replace(/{{robots}}/g, site.noindex ? "noindex,nofollow" : "index,follow")
    .replace(/{{og}}/g, og)
    .replace(/\/images\/social-share\.jpg/g, site.baseUrl + "/images/social-share.jpg")
    .replace(/{{jsonld}}/g, jsonld)
    .replace(/{{header}}/g, nav(path))
    .replace(/{{footer}}/g, footer())
    .replace(/{{body}}/g, body);
  const dir = join(OUT, path);
  mkdirSync(dir, { recursive: true });
  writeFileSync(join(dir, "index.html"), html);
  return path;
}

const nav = (here) => partial("header")
  .replace("{{nav}}", site.nav.map(n =>
    `<a href="${n.href}"${here.startsWith(n.href) ? ' aria-current="page"' : ""}>${n.label}</a>`).join("\n      "))
  .replace(/{{whatsapp}}/g, site.whatsapp);

const footer = () => partial("footer")
  .replace(/{{phone}}/g, site.phone).replace(/{{phoneRaw}}/g, site.phoneRaw)
  .replace(/{{phone2}}/g, site.phone2).replace(/{{phone2Raw}}/g, site.phone2Raw)
  .replace(/{{email}}/g, site.email).replace(/{{whatsapp}}/g, site.whatsapp)
  .replace(/{{street}}/g, site.address.street).replace(/{{city}}/g, site.address.city)
  .replace(/{{hours}}/g, site.hours)
  .replace(/{{instagram}}/g, site.social.instagram).replace(/{{facebook}}/g, site.social.facebook)
  .replace(/{{year}}/g, new Date().getFullYear())
  .replace(/{{draft}}/g, site.draft
    ? `<p class="concept">Preview build. Rates, inclusions and photographs are placeholders for layout and must be replaced with real figures before this goes live.</p>` : "");

/* --------------------------------------------------------------- parts */
const shot = (kind, src, title, sub, cls = "") =>
  `<figure class="shot ${cls}" data-kind="${kind}" data-key="gallery:${src || kind}"${src ? ` data-src="/images/${src}"` : ""}>
     ${title ? `<figcaption><b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ""}</figcaption>` : ""}
   </figure>`;

const card = (t) => `<a class="tcard" href="${url(t)}">
  <figure class="shot" data-kind="${t.scene}" data-key="trip:${t.slug}" data-src="${photo(t)}" data-alt="${photoAlt(t)}"></figure>
  <div class="tcard-b">
    <h3>${esc(t.name)}</h3>
    <p class="meta">${esc(t.meta)}</p>
    <p class="blurb">${esc(t.blurb.split(". ")[0])}.</p>
    <p class="from">from <b>${money(t.price)}</b> <span>per person</span></p>
  </div></a>`;

const rateRows = (list) => list.map(t =>
  `<tr><td><a class="t" href="${url(t)}">${esc(t.name)}</a><span class="s">${route(t).join(" → ")}</span></td>
   <td class="num">${t.nights}</td><td class="num"><span class="price">${money(t.price)}</span></td></tr>`).join("\n");

const enquiry = (preselect = "") => partial("enquiry")
  .replace("{{options}}", [["East African safaris", safaris], ["Worldwide holidays", holidays]]
    .map(([label, arr]) => `<optgroup label="${label}">` +
      arr.map(t => `<option value="${t.id}"${t.id === preselect ? " selected" : ""}>${esc(t.name)} — ${t.nights} nights</option>`).join("") +
      "</optgroup>").join(""))
  .replace(/{{whatsapp}}/g, site.whatsapp).replace(/{{email}}/g, site.email);

/* ------------------------------------------------------------- json-ld */
const orgLd = JSON.stringify({
  "@context": "https://schema.org", "@type": "TravelAgency",
  "@id": site.baseUrl + "/#organisation", name: site.name, url: site.baseUrl + "/",
  telephone: site.phoneRaw, email: site.email, priceRange: "$$",
  address: { "@type": "PostalAddress", streetAddress: site.address.street, addressLocality: site.address.city, addressCountry: site.address.country },
  geo: { "@type": "GeoCoordinates", latitude: site.address.lat, longitude: site.address.lng },
  areaServed: ["Kenya", "Tanzania", "Uganda"].map(n => ({ "@type": "Country", name: n })),
  sameAs: Object.values(site.social),
  memberOf: { "@type": "Organization", name: "Kenya Association of Tour Operators (KATO)" }
});

function tripLd(t) {
  const o = {
    "@context": "https://schema.org", "@type": "TouristTrip",
    name: t.name, description: t.blurb, url: site.baseUrl + url(t),
    provider: { "@id": site.baseUrl + "/#organisation" },
    itinerary: { "@type": "ItemList", itemListElement: route(t).map((n, i) => ({ "@type": "ListItem", position: i + 1, name: n })) }
  };
  /* Offers are deliberately omitted while prices are placeholders — publishing
     invented figures into search results is hard to undo. Set site.draft to
     false once the real rate card is in, and this block switches on. */
  if (!site.draft) o.offers = { "@type": "Offer", price: t.price, priceCurrency: "USD",
    availability: "https://schema.org/InStock", url: site.baseUrl + url(t) };
  return JSON.stringify(o);
}

/* --------------------------------------------------------------- pages */
function home() {
  const tpl = read(join(SRC, "pages", "home.html"));
  return page({
    path: "/", cls: "has-map",
    title: `${site.name} — Kenya Safaris & Worldwide Holidays from Nairobi`,
    description: site.description,
    jsonld: orgLd,
    body: tpl
      .replace("{{safariCards}}", safaris.slice(0, 6).map(card).join("\n"))
      .replace("{{holidayCards}}", holidays.slice(0, 6).map(card).join("\n"))
      .replace("{{rateEA}}", rateRows(safaris))
      .replace("{{rateINTL}}", rateRows(holidays))
      .replace("{{gallery}}", [
        shot("mara", "LionatMaasaiMara.jpg", "Lion pride at dusk", "Maasai Mara National Reserve", "tall"),
        shot("amboseli", "elephants-at-amboseli.jpg", "Elephant herds under Kilimanjaro", "Amboseli National Park", "wide"),
        shot("nakuru", "bird-inmara.jpg", "Flamingo on the soda flats", "Lake Nakuru"),
        shot("beach", "beachgetaways.jpg", "Reef and white sand", "Diani, south coast"),
        shot("samburu", "samburu.jpg", "The dry north", "Samburu National Reserve"),
        shot("crater", "zebras-ngorongoro.jpg", "Zebra on the crater floor", "Ngorongoro, Tanzania"),
        shot("dhow", "mara-serena.jpg", "Dhow at sunset", "Zanzibar channel", "wide")
      ].join("\n"))
      .replace("{{enquiry}}", enquiry())
  });
}

function listing(base, heading, lede, list) {
  const tpl = read(join(SRC, "pages", "listing.html"));
  return page({
    path: `/${base}/`,
    title: `${heading} — ${site.name}`,
    description: lede,
    jsonld: JSON.stringify({ "@context": "https://schema.org", "@type": "ItemList",
      itemListElement: list.map((t, i) => ({ "@type": "ListItem", position: i + 1, name: t.name, url: site.baseUrl + url(t) })) }),
    body: tpl.split("{{heading}}").join(esc(heading)).split("{{lede}}").join(esc(lede))
      .replace("{{cards}}", list.map(card).join("\n"))
      .replace("{{rows}}", rateRows(list))
      .replace("{{ratecap}}", base === "safaris"
        ? "Per person sharing, low season, land only."
        : "Per person sharing from Nairobi, including return flights and transfers.")
      .replace("{{enquiry}}", enquiry())
  });
}

function tripPage(t) {
  const tpl = read(join(SRC, "pages", "trip.html"));
  const sibs = trips.filter(x => x.region === t.region && x.id !== t.id).slice(0, 3);
  return page({
    path: url(t),
    title: `${t.name} — ${t.nights} nights from ${money(t.price)} | ${site.name}`,
    description: clip(t.blurb),
    jsonld: tripLd(t),
    body: tpl
      .replace(/{{name}}/g, esc(t.name))
      .replace(/{{meta}}/g, esc(t.meta))
      .replace(/{{blurb}}/g, esc(t.blurb))
      .replace(/{{price}}/g, money(t.price))
      .replace(/{{nights}}/g, t.nights)
      .replace(/{{days}}/g, t.days.length)
      .replace(/{{best}}/g, esc(t.best))
      .replace(/{{scene}}/g, t.scene)
      .replace(/{{imgattr}}/g, ` data-key="trip:${t.slug}" data-src="${photo(t)}" data-alt="${photoAlt(t)}"`)
      .replace(/{{backHref}}/g, `/${t.base}/`)
      .replace(/{{backLabel}}/g, t.base === "safaris" ? "All safaris" : "All holidays")
      .replace("{{routeline}}", route(t).map(esc).join(' <i>→</i> '))
      .replace("{{itinerary}}", t.days.map((d, i) =>
        `<li><span class="n">Day ${i + 1}</span><div><h3>${esc(d.title)}</h3><p>${esc(d.text)}</p></div></li>`).join("\n"))
      .replace("{{siblings}}", sibs.map(card).join("\n"))
      .replace("{{enquiry}}", enquiry(t.id))
  });
}

function servicesPages() {
  const made = [];
  const tplL = read(join(SRC, "pages", "services.html"));
  made.push(page({
    path: "/services/", title: `Travel services in Nairobi — ${site.name}`,
    description: "Flight ticketing, hotel booking, airport transfers, car rental, visas and insurance, and corporate or group travel, from a KATO-bonded Nairobi operator.",
    jsonld: orgLd,
    body: tplL.replace("{{cards}}", services.map(s =>
      `<a class="scard" href="/services/${s.slug}/"><h3>${esc(s.name)}</h3><p>${esc(s.blurb)}</p><span class="more">Read more</span></a>`).join("\n"))
      .replace("{{enquiry}}", enquiry())
  }));
  const tplD = read(join(SRC, "pages", "service.html"));
  for (const s of services) made.push(page({
    path: `/services/${s.slug}/`,
    title: `${s.name} — ${site.name}`, description: s.blurb, jsonld: orgLd,
    body: tplD.replace(/{{name}}/g, esc(s.name)).replace(/{{blurb}}/g, esc(s.blurb))
      .replace(/{{scene}}/g, s.scene)
      .replace("{{points}}", s.points.map(p => `<li>${esc(p)}</li>`).join("\n"))
      .replace("{{others}}", services.filter(x => x.slug !== s.slug).map(x =>
        `<a class="scard" href="/services/${x.slug}/"><h3>${esc(x.name)}</h3><p>${esc(x.blurb)}</p><span class="more">Read more</span></a>`).join("\n"))
      .replace("{{enquiry}}", enquiry())
  }));
  return made;
}

function simple(name, path, title, description, extra = {}) {
  let body = read(join(SRC, "pages", name + ".html"));
  for (const [k, v] of Object.entries({
    phone: site.phone, phoneRaw: site.phoneRaw, phone2: site.phone2, phone2Raw: site.phone2Raw,
    email: site.email, whatsapp: site.whatsapp, street: site.address.street, city: site.address.city,
    hours: site.hours, founded: site.founded, ...extra
  })) body = body.split(`{{${k}}}`).join(v);
  body = body.replace("{{enquiry}}", enquiry());
  return page({ path, title, description, jsonld: orgLd, body });
}

/* ---------------------------------------------------------------- bundle */
function bundle() {
  const js = join(SRC, "assets", "js");
  const payload = `window.MW_DATA=${JSON.stringify({
    ea: places.ea, world: places.world,
    safaris: safaris.map(t => ({ id: t.id, name: t.name, nights: t.nights, price: t.price, mode: t.mode, stops: t.stops, meta: t.meta, blurb: t.blurb, href: url(t) })),
    holidays: holidays.map(t => ({ id: t.id, name: t.name, nights: t.nights, price: t.price, mode: "air", stops: t.stops, meta: t.meta, blurb: t.blurb, href: url(t) })),
    whatsapp: site.whatsapp, email: site.email,
    scenes: Object.fromEntries(trips.map(t => [t.id, t.scene])),
    photos: Object.fromEntries(trips.map(t => [t.id, { key: "trip:" + t.slug, src: photo(t), alt: photoAlt(t) }]))
  })};`;
  const adapter = read(join(js, "adapter.js"));
  let out = ["(function(){\"use strict\";", payload, adapter,
    read(join(js, "_scenes.js")), read(join(js, "_photos.js")),
    read(join(js, "_map.js")), "})();"].join("\n");
  /* contact details live in site.json, never hardcoded in the modules */
  out = out.split("254722659377").join(site.whatsapp)
           .split("sales@maraways.co.ke").join(site.email);
  mkdirSync(join(OUT, "js"), { recursive: true });
  writeFileSync(join(OUT, "js", "app.js"), out);
  copyFileSync(join(js, "three.min.js"), join(OUT, "js", "three.min.js"));
  if (existsSync(join(js, "three.LICENSE.txt"))) copyFileSync(join(js, "three.LICENSE.txt"), join(OUT, "js", "three.LICENSE.txt"));
  mkdirSync(join(OUT, "css"), { recursive: true });
  copyFileSync(join(SRC, "assets", "css", "site.css"), join(OUT, "css", "site.css"));
  return (out.length / 1024).toFixed(0);
}

function copyDir(from, to) {
  if (!existsSync(from)) return 0;
  let n = 0;
  for (const e of readdirSync(from)) {
    const f = join(from, e), t = join(to, e);
    if (statSync(f).isDirectory()) { mkdirSync(t, { recursive: true }); n += copyDir(f, t); }
    else { mkdirSync(dirname(t), { recursive: true }); copyFileSync(f, t); n++; }
  }
  return n;
}

/* ------------------------------------------------------------------ run */
function build() {
  const t0 = Date.now();
  rmSync(OUT, { recursive: true, force: true });
  mkdirSync(OUT, { recursive: true });

  const paths = [];
  paths.push(home());
  paths.push(listing("safaris", "Safaris in East Africa",
    "Nine routes out of Nairobi, from two nights in the Mara to ten across Kenya and Tanzania. Every one priced, and drawn on the map.", safaris));
  paths.push(listing("holidays", "Worldwide holidays",
    "Fifteen holidays flying out of Nairobi, with flights, hotels, transfers and the visa paperwork handled by one desk.", holidays));
  trips.forEach(t => paths.push(tripPage(t)));
  paths.push(...servicesPages());
  paths.push(simple("about", "/about/", `About — ${site.name}`,
    "A KATO-bonded tour operator in Nairobi, running safaris for visitors and holidays for the people who live here."));
  paths.push(simple("contact", "/contact/", `Contact — ${site.name}`,
    `Call ${site.phone}, WhatsApp, or email ${site.email}. Bruce House, Standard Street, Nairobi.`));

  const kb = bundle();
  const imgs = copyDir(PUB, OUT);

  writeFileSync(join(OUT, "robots.txt"), site.noindex
    ? "User-agent: *\nDisallow: /\n"
    : `User-agent: *\nAllow: /\n\nSitemap: ${site.baseUrl}/sitemap.xml\n`);
  writeFileSync(join(OUT, "sitemap.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n` +
    paths.map(p => `  <url><loc>${site.baseUrl}${p}</loc><priority>${p === "/" ? "1.0" : "0.7"}</priority></url>`).join("\n") +
    `\n</urlset>\n`);
  writeFileSync(join(OUT, "_headers"),
    `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n` +
    (site.noindex ? `  X-Robots-Tag: noindex\n` : "") +
    `\n/js/*\n  Cache-Control: public, max-age=31536000, immutable\n/css/*\n  Cache-Control: public, max-age=31536000, immutable\n`);
  writeFileSync(join(OUT, "_redirects"),
    `/index.php/tours-and-safaris  /safaris/  301\n/index.php/contact  /contact/  301\n` +
    `/index.php/about-us  /about/  301\n/index.php/gallery  /  301\n/index.php  /  301\n`);
  writeFileSync(join(OUT, "404.html"), read(join(SRC, "pages", "404.html")));

  console.log(`built ${paths.length} pages · app.js ${kb} kB · ${imgs} public files · ${Date.now() - t0} ms`);
}

build();
if (process.argv.includes("--watch")) {
  let t; watch(SRC, { recursive: true }, () => { clearTimeout(t); t = setTimeout(build, 120); });
  console.log("watching src/ …");
}
