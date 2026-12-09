/* Béziers Angels — site (même arborescence que beziers-angels.com) et billetterie.
   Prototype front-end : aucun paiement réel, aucune donnée envoyée. */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const fmt = (n) => n.toFixed(2).replace(".", ",").replace(",00", "") + " €";
  const MAX_SEATS = 10;
  const SEAT_BY_ID = new Map(SEAT_LIST.map((s) => [s.id, s]));
  const MAX_PMR = 4;
  const OFFICIAL = "https://www.beziers-angels.com";
  const DAYS = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
  const MONTHS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];

  const dayLabel = (iso) => { const d = new Date(iso + "T12:00:00"); return { d: d.getDate(), m: MONTHS[d.getMonth()].slice(0, 3), w: DAYS[d.getDay()], full: MONTHS[d.getMonth()] }; };
  const matchLabel = (m) => { const x = dayLabel(m.date); return `${x.w} ${x.d} ${x.full} · ${m.time.replace(":", "h")}`; };
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  /* ---------- Arborescence (menu du site officiel) ---------- */
  const NAV = [
    { label: "Actus", href: "#actus" },
    { label: "Club", children: [
      { label: "Club des supporters", href: "#club-supporters" }] },
    { label: "Équipe pro", children: [
      { label: "Effectif", href: "#equipe-effectif" },
      { label: "Staff", href: "#equipe-staff" },
      { label: "Classement", href: "#equipe-classement" },
      { label: "Calendrier", href: "#equipe-calendrier" }] },
    { label: "Secteur amateur", children: AMATEUR.map((t) => ({ label: t.label, href: "#amateur/" + t.slug })) },
  ];

  /* Barre du haut, comme sur le site officiel */
  const UTIL = [
    { label: "Boutique", href: "#boutique" },
    { label: "Billetterie", href: "#billetterie" },
    { label: "Mon compte", href: "#compte" },
    { label: "Panier", href: "#panier" }
  ];

  /* ---------- État de la billetterie ---------- */
  const state = {
    matchId: MATCHES.find((m) => m.status === "open").id,
    seats: new Map(),
    step: 1
  };

  /* ---------- Blocs de rendu ---------- */
  function matchList(items) {
    return `<ul class="match-list">${items.map((m) => {
      const sold = m.status === "soldout";
      const d = dayLabel(m.date);
      return `<li class="match ${sold ? "is-sold" : ""}">
        <div class="match-day"><b>${d.d}</b><span>${d.m}</span></div>
        <div class="match-body">
          <p class="match-comp">${esc(m.competition)}</p>
          <h3>Béziers Angels <span>vs</span> ${esc(m.opponent)}</h3>
          <p class="match-meta">${matchLabel(m)} · ${CLUB.venue}</p>
          ${m.note ? `<p class="match-note">${esc(m.note)}</p>` : ""}
        </div>
        ${sold ? `<span class="pill">Complet</span>` : `<a class="btn btn-small btn-accent" href="#billetterie/${m.id}" data-match="${m.id}">Réserver</a>`}
      </li>`;
    }).join("")}</ul>`;
  }

  /* Actualités : titres et textes repris du site officiel, dates dans l'ordre de la liste officielle */
  const NEWS_DATES = ["2026-12-06", "2026-12-04", "2026-12-01", "2026-11-28", "2026-11-23", "2026-11-21", "2026-11-18", "2026-11-17", "2026-11-14"];
  const NEWS_ITEMS = CONTENT.news.map((n, i) => ({ idx: i, title: n.title, paras: n.paras, date: NEWS_DATES[i] }));

  function newsList(items) {
    return `<ul class="news-list">${items.map((n) => {
      const d = dayLabel(n.date);
      return `<li><time datetime="${n.date}"><b>${d.d}</b> ${d.m}</time><a href="#actu/${n.idx}">${esc(n.title)}</a></li>`;
    }).join("")}</ul>`;
  }

  function textPage(title, paras, url) {
    const body = paras.length
      ? paras.map((p) => (p.tag === "p" || p.tag === "li" ? `<p>${esc(p.text)}</p>` : `<h2 class="sub-h">${esc(p.text)}</h2>`)).join("")
      : `<p class="muted">Cette page contient surtout des visuels : consultez-la sur le site officiel.</p>`;
    return `<section class="band"><div class="wrap narrow article">${pageHead(title)}<div class="prose">${body}</div>${officialLink(url)}</div></section>`;
  }

  function officialLink(url, label) {
    return ""; // liens vers le site officiel retirés de la maquette
  }

  function pageHead(title) {
    return `<header class="page-head"><h1>${esc(title)}</h1></header>`;
  }

  /* ---------- Pages ---------- */
  const PAGES = {
    accueil() {
      const next = MATCHES.find((m) => m.status === "open");
      return `
        <section class="hero">
          <div class="hero-in">
            <img class="hero-logo" src="assets/logo.png" alt="Béziers Angels">
            <h1>Béziers <span>Angels</span></h1>
            <p class="hero-lead">Volley-ball · ${CLUB.venue}</p>
            <div class="hero-actions">
              <a href="#billetterie" class="btn btn-accent">Acheter mes places</a>
              <a href="#equipe-calendrier" class="btn btn-glass">Calendrier</a>
              <a href="#admin" class="btn btn-glass">Espace admin</a>
            </div>
          </div>
          <aside class="next" aria-label="Prochain match">
            <p class="next-comp">${esc(next.competition)}</p>
            <p class="next-vs">Béziers Angels <span>vs</span> ${esc(next.opponent)}</p>
            <p class="next-when">${matchLabel(next)}</p>
            <div class="countdown" id="countdown"></div>
          </aside>
        </section>
        <section class="band">
          <div class="wrap two">
            <div><h2>Actualités</h2>${newsList(NEWS_ITEMS.slice(0, 5))}<p class="link-row"><a href="#actus">Toutes les actualités</a></p></div>
            <div><h2>Prochains matchs</h2>${matchList(MATCHES.slice(0, 3))}<p class="link-row"><a href="#equipe-calendrier">Tout le calendrier</a></p></div>
          </div>
        </section>
        <section class="band band-alt">
          <div class="wrap">
            <h2>Nos partenaires</h2>
            ${partnersGrid()}
          </div>
        </section>`;
    },

    actus() {
      return `<section class="band"><div class="wrap">${pageHead("Actus")}${newsList(NEWS_ITEMS)}${officialLink(OFFICIAL + "/actus", "Toutes les actus sur le site officiel")}</div></section>`;
    },

    "club-supporters"() { return textPage("Club des supporters", CONTENT.pages["club-supporters"] || [], "https://www.beziers-angels.com/articles/6DC732A5-FAE9-4B42-BB70-7AB1941290A7"); },
    "club-historique"() { return textPage("Historique", [], "https://www.beziers-angels.com/articles/9A70B956-91E6-46B6-AFBE-0851288E690E"); },
    "club-organigramme"() { return textPage("Organigramme", [], "https://www.beziers-angels.com/articles/F98D4B80-26D8-4BD1-B43D-EB42485AA332"); },

    "equipe-effectif"() {
      return `<section class="band"><div class="wrap">${pageHead("Effectif")}
        <ul class="roster">${ROSTER.map((p) => `<li><span class="num">${p.n}</span><span>${esc(p.name)}</span></li>`).join("")}</ul>
        ${officialLink(OFFICIAL + "/teams/37620ABB-0926-475B-9614-25A2E31C3B82", "Effectif sur le site officiel")}
      </div></section>`;
    },
    "equipe-staff"() { return generic("Staff", "Le staff de l'équipe pro.", OFFICIAL + "/staffs/37620ABB-0926-475B-9614-25A2E31C3B82"); },
    "equipe-classement"() { return generic("Classement", "Le classement du championnat.", "https://www.beziers-angels.com/articles/A863BC6C-C72E-401B-8EBD-290E2DF3470F"); },
    "equipe-calendrier"() {
      return `<section class="band"><div class="wrap">${pageHead("Calendrier")}
        <h2 class="sub-h">Matchs à domicile</h2>${matchList(MATCHES)}
        ${officialLink("https://www.beziers-angels.com/articles/E1C10E8D-17A0-4BD9-A677-4A0E5B397D5B", "Calendrier complet sur le site officiel")}
      </div></section>`;
    },

    amateur(slug) {
      const t = AMATEUR.find((x) => x.slug === slug);
      if (!t) return PAGES.accueil();
      return generic(t.label, "Équipe du secteur amateur.", t.url);
    },

    billetterie() { return shopTemplate(); },

    boutique() { return generic("Boutique", "Articles aux couleurs du club.", OFFICIAL + "/boutique"); },
    "business-club"() { return generic("Business club", "Offres pour les entreprises partenaires.", OFFICIAL); },
    "devenir-partenaire"() { return textPage("Devenir partenaire", CONTENT.pages["devenir-partenaire"] || [], "https://www.beziers-angels.com/articles/3BEEA2D6-52B0-49BE-BD8C-647DCFF46AD0"); },
    "nos-partenaires"() {
      return `<section class="band"><div class="wrap">${pageHead("Nos partenaires")}${partnersGrid()}</div></section>`;
    },
    galerie() { return generic("Galerie photos", "Les photos du club.", OFFICIAL); },

    contact() {
      return `<section class="band"><div class="wrap two">
        <div>${pageHead("Contact")}
          <dl class="facts">
            <dt>Adresse</dt><dd>Palais des Sports Béziers Méditerranée<br>30 Rue Suzanne Noël, 34500 Béziers</dd>
            <dt>Secrétariat</dt><dd>Du lundi au vendredi, 10h00 – 17h00</dd>
            <dt>Téléphone</dt><dd><a href="tel:+33467280128">04.67.28.01.28</a></dd>
            <dt>Email</dt><dd><a href="mailto:contact@beziers-angels.com">contact@beziers-angels.com</a></dd>
          </dl>
        </div>
        <form class="contact-form" id="contact-form" novalidate>
          <h2 class="sub-h">Nous contacter</h2>
          <label class="field"><span>Nom</span><input name="nom" required autocomplete="name"></label>
          <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="email"></label>
          <label class="field"><span>Message</span><textarea name="message" rows="5" required></textarea></label>
          <button class="btn btn-accent" type="submit">Envoyer</button>
          <p class="muted small">Démonstration : le message n'est pas envoyé.</p>
        </form>
      </div></section>`;
    },

    presse() { return textPage("Presse", CONTENT.pages.presse || [], "https://www.beziers-angels.com/articles/426B9C99-C79C-4C15-8763-EF3F82D807D4"); },
    actu(idx) {
      const n = NEWS_ITEMS[Number(idx)];
      if (!n) return PAGES.actus();
      const d = dayLabel(n.date);
      return `<section class="band"><div class="wrap narrow article">
        <p class="muted small">${d.d} ${d.m} 2026</p>
        ${pageHead(n.title)}
        <div class="prose">${n.paras.map((p) => `<p>${esc(p.text)}</p>`).join("") || `<p class="muted">Texte à consulter sur le site officiel.</p>`}</div>
        <p class="link-row"><a href="#actus">← Retour aux actus</a></p></div></section>`;
    },
    compte() {
      return `<section class="band"><div class="wrap narrow">${pageHead("Mon compte")}<div id="account-view-page"></div></div></section>`;
    },
    panier() {
      return `<section class="band"><div class="wrap narrow">${pageHead("Panier")}
        <p>Votre panier est dans la billetterie.</p>
        <a class="btn btn-accent" href="#billetterie">Aller à la billetterie</a></div></section>`;
    },
    mentions() { return textPage("Mentions légales", [], OFFICIAL + "/mentions-legales"); },
    cgv() { return textPage("Conditions générales de vente", CONTENT.pages.cgv || [], OFFICIAL + "/conditions-generales-de-vente"); }
  };

  function generic(title, text, url) {
    return `<section class="band"><div class="wrap narrow">${pageHead(title)}
      <p class="lede">${esc(text)}</p>
      ${officialLink(url)}</div></section>`;
  }

  function partnersGrid() {
    return `<ul class="partners">${PARTNERS.map((p) => `<li class="partner"><img src="${p.file}" alt="${esc(p.name)}" loading="lazy"></li>`).join("")}</ul>`;
  }

  /* ---------- Billetterie : gabarit ---------- */
  function shopTemplate() {
    return `
      <section class="shop">
        <div class="wrap">
          <div class="shop-head">
            <h1>Billetterie</h1>
            <ol class="stepper" aria-label="Étapes">
              <li class="is-active" data-step="1"><b>1</b> Match et places</li>
              <li data-step="2"><b>2</b> Mes informations</li>
              <li data-step="3"><b>3</b> Confirmation</li>
            </ol>
          </div>
          <div class="shop-grid">
            <div class="shop-main">
              <div class="step" data-panel="1">
                <div class="match-locked" id="match-locked"></div>
                <div class="chips" id="match-chips" role="group" aria-label="Choisir le match"></div>
                <div class="plan-head">
                  <p class="plan-hint" id="plan-hint" aria-live="polite">Touchez un bloc pour zoomer dessus, puis choisissez vos sièges.</p>
                  <div class="block-bar">
                    <button type="button" class="btn btn-ghost btn-small" id="block-back" hidden>← Tous les blocs</button>
                    <label class="block-pick"><span class="sr-only">Choisir un bloc</span>
                      <select id="block-select"></select>
                    </label>
                  </div>
                  <div class="zoom" role="group" aria-label="Zoom du plan">
                    <button type="button" data-zoom="-0.2" aria-label="Dézoomer">−</button>
                    <span id="zoom-val">100 %</span>
                    <button type="button" data-zoom="0.2" aria-label="Zoomer">+</button>
                    <button type="button" data-zoom="reset" class="zoom-reset">Réinitialiser</button>
                  </div>
                  <div class="plan-views">
                    <button type="button" class="btn btn-ghost btn-small" id="plan-view">Voir depuis ma place</button>
                    <button type="button" class="btn btn-ghost btn-small" id="plan-overview" hidden>Vue d'ensemble</button>
                  </div>
                </div>
                <div class="plan-viewport" id="plan-viewport">
                  <div class="plan-scale" id="plan-scale"><div class="plan-3d" id="plan"></div></div>
                  <div class="plan-tip" id="plan-tip" hidden role="status" aria-live="polite"></div>
                </div>
                <ul class="legend" id="zone-legend"></ul>
              </div>

              <div class="step" data-panel="2" hidden>
                <h2 class="sub-h">Mes informations</h2>
                <form id="buyer-form" novalidate>
                  <div class="form-grid">
                    <label class="field"><span>Prénom</span><input name="prenom" required autocomplete="given-name"></label>
                    <label class="field"><span>Nom</span><input name="nom" required autocomplete="family-name"></label>
                    <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="email"></label>
                    <label class="field"><span>Téléphone</span><input name="tel" type="tel" autocomplete="tel"></label>
                  </div>
                  <div id="pmr-block" class="pmr-block" hidden>
                    <h3>Places PMR · justificatif obligatoire</h3>
                    <p class="muted small">Réservé aux personnes à mobilité réduite et à leur accompagnant. Le club vérifie le justificatif sous 48 h ouvrées avant d'émettre les billets.</p>
                    <div class="form-grid">
                      <label class="field"><span>Type de justificatif</span>
                        <select name="pmr_type">
                          <option value="">Choisir</option>
                          <option value="cmi-stat">Carte mobilité inclusion, mention « stationnement »</option>
                          <option value="cmi-inv">Carte mobilité inclusion, mention « invalidité »</option>
                          <option value="attestation-medicale">Attestation médicale de mobilité réduite</option>
                          <option value="fauteuil">Justificatif d'usage d'un fauteuil roulant</option>
                        </select>
                      </label>
                      <label class="field"><span>Accompagnants (un par place max.)</span>
                        <select name="pmr_companions"><option value="0">0</option><option value="1">1</option><option value="2">2</option><option value="3">3</option><option value="4">4</option></select>
                      </label>
                      <label class="field full"><span>Fichier (PDF, JPG ou PNG, 5 Mo max)</span>
                        <input name="pmr_file" type="file" accept=".pdf,.jpg,.jpeg,.png">
                      </label>
                    </div>
                    <label class="check"><input type="checkbox" name="pmr_attest"> Je certifie que le justificatif est authentique et que la personne est bien présente au match.</label>
                  </div>
                  <label class="check"><input type="checkbox" name="cgv"> J'accepte les conditions générales de vente et le règlement du Palais des Sports.</label>
                  <div class="step-nav">
                    <button type="button" class="btn btn-ghost" data-go="1">Retour au plan</button>
                    <button type="button" class="btn btn-accent" data-go="3">Voir le récapitulatif</button>
                  </div>
                </form>
              </div>

              <div class="step" data-panel="3" hidden>
                <h2 class="sub-h">Récapitulatif</h2>
                <div id="recap" class="recap"></div>
                <div class="notice"><b>Démonstration.</b> Aucun paiement n'est encaissé et rien n'est envoyé au club. Le paiement et le stockage des justificatifs doivent être branchés sur un serveur ou un prestataire de billetterie avant la mise en ligne.</div>
                <div class="step-nav">
                  <button class="btn btn-ghost" data-go="2">Modifier</button>
                  <button class="btn btn-accent" id="confirm-btn">Confirmer ma réservation</button>
                </div>
                <div id="done" class="done" hidden><h3>Réservation enregistrée</h3><p id="done-text"></p></div>
              </div>
            </div>

            <aside class="cart" aria-label="Mes places">
              <div class="cart-head"><h2>Mes places</h2><span id="seat-count" class="pill-count">0 / 10</span></div>
              <p class="muted small" id="cart-match"></p>
              <ul class="seat-list" id="seat-list"></ul>
              <ul id="cart-lines" class="cart-lines"></ul>
              <div class="cart-total"><span>Total</span><strong id="cart-total">0 €</strong></div>
              <p class="muted small">Tarifs indicatifs, à confirmer avec le club.</p>
            </aside>
          </div>
        </div>
      </section>`;
  }

  /* ---------- Routeur ---------- */
  const ALIASES = { "": "accueil" };

  function currentRoute() {
    const raw = location.hash.replace(/^#/, "");
    const [name, arg] = raw.split("/");
    return { name: ALIASES[name] !== undefined ? ALIASES[name] : (name || "accueil"), arg };
  }

  function render() {
    const { name, arg } = currentRoute();
    const app = $("#app");
    let html;
    if (window.NEWPAGES && NEWPAGES.pages[name]) html = NEWPAGES.pages[name](arg);
    else if (name === "amateur") html = PAGES.amateur(arg);
    else if (name === "actu") html = PAGES.actu(arg);
    else if (PAGES[name]) html = PAGES[name]();
    else html = PAGES.accueil();
    app.innerHTML = html;
    if (window.NEWPAGES) NEWPAGES.afterRender(name);
    document.body.classList.toggle("is-shop", name === "billetterie");
    const lockedMatch = name === "billetterie" && arg && MATCHES.some((m) => m.id === arg) ? arg : "";
    if (lockedMatch) { state.matchId = lockedMatch; state.step = 1; }
    document.body.classList.toggle("match-locked", !!lockedMatch);
    if (name === "billetterie") initShop();
    if (lockedMatch) document.querySelector(".plan-head")?.scrollIntoView({ block: "start" });
    if (name === "accueil") startCountdown();
    if (name === "compte") renderAccountPage();
    if (name === "contact") bindContact();
    if (name === "equipe-calendrier" || name === "accueil") { /* rien de plus */ }
    $$("#nav .is-current, #util .is-current").forEach((a) => a.classList.remove("is-current"));
    $$(`#nav a[href="#${name}"], #util a[href="#${name}"], #nav a[href="#amateur/${arg}"]`).forEach((a) => a.classList.add("is-current"));
    document.title = (name === "accueil" ? "Béziers Angels" : document.title.split(" — ")[0] + " — Béziers Angels");
    window.scrollTo({ top: 0, behavior: "auto" });
    closeMenu();
  }

  /* ---------- En-tête ---------- */
  function renderNav() {
    const nav = $("#nav");
    nav.innerHTML = NAV.map((item, i) => {
      if (!item.children) {
        return `<a href="${item.href}" class="${item.strong ? "nav-strong" : ""}">${esc(item.label)}</a>`;
      }
      return `<div class="dd" data-dd="${i}">
        <button type="button" class="dd-btn" aria-expanded="false" aria-controls="dd-${i}">${esc(item.label)}<span class="chev" aria-hidden="true"></span></button>
        <ul class="dd-menu" id="dd-${i}">${item.children.map((c) => `<li><a href="${c.href}">${esc(c.label)}</a></li>`).join("")}</ul>
      </div>`;
    }).join("") + UTIL.map((u) => `<a class="only-mobile" href="${u.href}">${esc(u.label)}</a>`).join("");
    $("#util").innerHTML = UTIL.map((u) => `<a href="${u.href}">${esc(u.label)}</a>`).join("");
  }

  function closeMenu() {
    $("#nav").classList.remove("is-open");
    $("#menu-btn").setAttribute("aria-expanded", "false");
    $$(".dd").forEach((d) => { d.classList.remove("is-open"); d.querySelector(".dd-btn").setAttribute("aria-expanded", "false"); });
  }

  function startCountdown() {
    const next = MATCHES.find((m) => m.status === "open");
    const tick = () => {
      const el = $("#countdown");
      if (!el) return;
      const t = new Date(next.date + "T" + next.time + ":00").getTime() - Date.now();
      if (t <= 0) { el.textContent = "Match en cours ou passé"; return; }
      const d = Math.floor(t / 864e5), h = Math.floor((t % 864e5) / 36e5), mi = Math.floor((t % 36e5) / 6e4), s = Math.floor((t % 6e4) / 1e3);
      el.innerHTML = [[d, "j"], [h, "h"], [mi, "min"], [s, "s"]].map(([v, u]) => `<span><b>${String(v).padStart(2, "0")}</b>${u}</span>`).join("");
    };
    tick();
    clearInterval(startCountdown.timer);
    startCountdown.timer = setInterval(tick, 1000);
  }

  /* ---------- Billetterie : plan 3D ---------- */
  /* Plan 3D (Three.js, js/plan3d.js). Monté une fois par ouverture de la billetterie. */
  let plan = null;
  function mountPlan() {
    const el = $("#plan");
    if (!el) return;
    if (!window.Plan3D) {
      const tip = $("#plan-tip");
      tip.hidden = false;
      tip.textContent = "Plan 3D indisponible hors connexion. Les places restent disponibles par zone.";
      return;
    }
    plan = Plan3D.mount(el, {
      blocks: SEAT_BLOCKS,
      zones: ZONES,
      onPick: (id) => toggleSeat(id),
      onFocus: (b) => showFocus(b),
      onHover: (id, x, y, blockId) => {
        const tip = $("#plan-tip");
        if (!id && blockId) {
          const b = SEAT_BLOCKS.find((x) => x.id === blockId);
          tip.hidden = false;
          tip.textContent = `${b.label} · ${b.seats} places · ${fmt(ZONES[b.zone].price)} · cliquez pour zoomer`;
          return;
        }
        if (!id) { tip.hidden = true; return; }
        const s = seatInfo(id);
        tip.hidden = false;
        tip.textContent = `${s.label} · rang ${s.row}, siège ${s.num} · ${fmt(s.price)}${blockedIds().has(id) ? " · réservée à un abonné" : ""}`;
      }
    });
    refreshSeats();
    const viewBtn = $("#plan-view"), overBtn = $("#plan-overview");
    viewBtn.onclick = () => {
      const ids = [...state.seats.keys()];
      if (!ids.length) return toast("Choisissez d'abord une place sur le plan.");
      if (!plan.viewFrom(ids[ids.length - 1])) return toast("Place introuvable sur le plan.");
      viewBtn.hidden = true; overBtn.hidden = false;
    };
    overBtn.onclick = () => {
      plan.back();
      viewBtn.hidden = false; overBtn.hidden = true;
    };
    const sel = $("#block-select");
    sel.innerHTML = `<option value="">Aller au bloc…</option>` + SEAT_BLOCKS.map((b) =>
      `<option value="${b.id}">${esc(b.label)} · ${b.seats} places · ${fmt(ZONES[b.zone].price)}</option>`).join("");
    sel.onchange = () => { if (sel.value) focusBlock(sel.value); else plan.overview(); };
    $("#block-back").onclick = () => { plan.overview(); setZoom(1); };
    showFocus(null);
  }

  /* Mode bloc : le plan zoome sur un bloc, la consigne et la liste suivent. */
  function showFocus(blockId) {
    const b = blockId && SEAT_BLOCKS.find((x) => x.id === blockId);
    const hint = $("#plan-hint"), back = $("#block-back"), sel = $("#block-select");
    if (!hint) return;
    back.hidden = !b;
    sel.value = b ? b.id : "";
    hint.textContent = b
      ? `${b.label} · touchez les sièges pour les choisir. Les places PMR sont en bleu, dans la dernière rangée.`
      : "Touchez un bloc pour zoomer dessus, puis choisissez vos sièges.";
    zoom = 1;
    $("#zoom-val").textContent = "100 %";
    $("#plan-tip").hidden = true;
  }
  window.addEventListener("plan3d-ready", () => { if (document.body.classList.contains("is-shop")) mountPlan(); });

  function seatInfo(key) {
    const id = typeof key === "string" ? key : key.dataset.seat;
    const s = SEAT_BY_ID.get(id);
    const block = SEAT_BLOCKS.find((b) => b.id === s.block);
    const zone = ZONES[block.zone];
    return { id, block: s.block, zone: block.zone, label: zone.label, row: s.row, num: s.num, price: zone.price, pmr: !!zone.pmr };
  }

  const pmrCount = () => [...state.seats.values()].filter((s) => s.pmr).length;

  /* Places bloquées à l'année pour un abonné (gérées dans l'espace club, stockées par la maquette) */
  function blockedIds() {
    try { return new Set(JSON.parse(localStorage.getItem("ba_blocked") || "[]").flatMap((b) => b.seats || [])); }
    catch (e) { return new Set(); }
  }

  function toggleSeat(el, force) {
    const id = typeof el === "string" ? el : el.dataset.seat;
    const selecting = force !== undefined ? force : !state.seats.has(id);
    if (selecting) {
      if (blockedIds().has(id)) return toast("Cette place est réservée à un abonné pour la saison.");
      const seat = seatInfo(id);
      if (state.seats.size >= MAX_SEATS) return toast(`Maximum ${MAX_SEATS} places par commande.`);
      if (seat.pmr && pmrCount() >= MAX_PMR) return toast(`Maximum ${MAX_PMR} places PMR par commande.`);
      state.seats.set(id, seat);
    } else {
      state.seats.delete(id);
    }
    refreshSeats();
    renderSummary();
  }

  function refreshSeats() {
    if (!plan) return;
    plan.setSelected([...state.seats.keys()]);
    plan.setTints(new Map([...blockedIds()].map((id) => [id, "blocked"])));
  }

  /* Cherche n places voisines libres, en partant des rangées centrales de chaque bloc. */
  function findBest(zoneKey, n) {
    const blocked = blockedIds();
    for (const b of SEAT_BLOCKS.filter((x) => x.zone === zoneKey)) {
      const inBlock = SEAT_LIST.filter((s) => s.block === b.id);
      const rowNums = [...new Set(inBlock.map((s) => s.row))].sort((a, c) => a - c);
      const mid = Math.floor(rowNums.length / 2);
      const order = [...rowNums].sort((a, c) => Math.abs(rowNums.indexOf(a) - mid) - Math.abs(rowNums.indexOf(c) - mid));
      for (const r of order) {
        const row = inBlock.filter((s) => s.row === r).sort((a, c) => a.num - c.num);
        for (let i = 0; i + n <= row.length; i++) {
          const group = row.slice(i, i + n);
          if (group[n - 1].num - group[0].num !== n - 1) continue;   // trou dans la rangée (allée, place absente)
          if (group.some((s) => state.seats.has(s.id) || blocked.has(s.id))) continue;
          if (state.seats.size + n > MAX_SEATS) return toast(`Maximum ${MAX_SEATS} places par commande.`);
          group.forEach((s) => state.seats.set(s.id, seatInfo(s.id)));
          refreshSeats(); renderSummary(); focusBlock(b.id);
          return;
        }
      }
    }
    toast("Aucune place libre côte à côte dans cette zone.");
  }

  function focusBlock(id) {
    if (plan) plan.focusBlock(id);
  }

  let zoom = 1;
  function setZoom(z) {
    zoom = Math.min(2.4, Math.max(1, Math.round(z * 10) / 10));
    if (plan && zoom === 1 && !plan.isViewing() && !plan.getFocus()) plan.overview();   // 100 % : toute la salle, recentrée
    else if (plan) plan.zoomTo(zoom);
    $("#zoom-val").textContent = Math.round(zoom * 100) + " %";
  }

  function renderMatchChips() {
    $("#match-chips").innerHTML = MATCHES.map((m) => `
      <button type="button" class="chip ${m.id === state.matchId ? "is-on" : ""}" data-pick-match="${m.id}" ${m.status === "soldout" ? "disabled" : ""} aria-pressed="${m.id === state.matchId}">
        <b>${dayLabel(m.date).d} ${dayLabel(m.date).m}</b> vs ${esc(m.opponent)}${m.status === "soldout" ? " · complet" : ""}
      </button>`).join("");
    const m = MATCHES.find((x) => x.id === state.matchId);
    $("#match-locked").innerHTML = `<div><span class="muted small">Match choisi</span><b>Béziers Angels vs ${esc(m.opponent)}</b><span class="muted small">${matchLabel(m)} · ${CLUB.venue}</span></div><a class="btn btn-ghost btn-small" href="#billetterie">Changer de match</a>`;
    $("#cart-match").textContent = `Béziers Angels vs ${m.opponent} · ${matchLabel(m)}`;
  }

  function renderZoneLegend() {
    $("#zone-legend").innerHTML = Object.entries(ZONES).map(([k, z]) => `
      <li>
        <button type="button" class="legend-btn" data-zone-pick="${k}">
          <span class="swatch" style="background:${z.color}"></span>
          <span class="legend-text"><b>${z.label}</b><small>${z.desc}</small></span>
          <span class="legend-price">${fmt(z.price)}</span>
        </button>
        <button type="button" class="legend-find" data-zone-find="${k}" aria-label="Trouver 2 places dans ${z.label}">Trouver 2 places</button>
      </li>`).join("");
  }

  function renderSummary() {
    const list = [...state.seats.values()].sort((a, b) => a.id.localeCompare(b.id));
    $("#seat-list").innerHTML = list.length
      ? list.map((s) => `<li><span><b>${s.label}</b><small>Rang ${s.row} · Siège ${s.num}</small></span>
          <span class="seat-price">${fmt(s.price)}</span>
          <button type="button" class="remove" data-remove="${s.id}" aria-label="Retirer ${s.label} rang ${s.row} siège ${s.num}">×</button></li>`).join("")
      : `<li class="empty">Touchez un siège sur le plan pour le choisir.</li>`;
    $("#seat-count").textContent = `${list.length} / ${MAX_SEATS}`;
    renderCart();
  }

  function cartLines() {
    const groups = {};
    [...state.seats.values()].forEach((s) => {
      groups[s.zone] = groups[s.zone] || { label: s.label, qty: 0, unit: s.price, pmr: s.pmr };
      groups[s.zone].qty += 1;
    });
    const lines = Object.values(groups).map((g) => ({ label: g.pmr ? "Place PMR" : g.label, qty: g.qty, total: g.qty * g.unit }));
    const pmrN = pmrCount();
    if (pmrN) {
      const f = $("#buyer-form");
      const comp = Math.min(Number(f ? f.pmr_companions.value : 0), pmrN);
      if (comp) lines.push({ label: "Accompagnant PMR", qty: comp, total: comp * PMR_COMPANION_PRICE });
    }
    return lines;
  }

  function renderCart() {
    const lines = cartLines();
    const total = lines.reduce((s, l) => s + l.total, 0);
    const count = state.seats.size;
    if ($("#cart-lines")) $("#cart-lines").innerHTML = lines.length
      ? lines.map((l) => `<li><span>${l.qty} × ${l.label}</span><span>${fmt(l.total)}</span></li>`).join("")
      : `<li class="muted">Aucun billet pour l'instant.</li>`;
    if ($("#cart-total")) $("#cart-total").textContent = fmt(total);
    $("#bar-count").textContent = count ? `${count} place${count > 1 ? "s" : ""}` : "Aucune place";
    $("#bar-total").textContent = fmt(total);
    $("#bar-next").disabled = count === 0;
  }

  function showStep(n) {
    state.step = n;
    $$(".step").forEach((p) => (p.hidden = Number(p.dataset.panel) !== n));
    $$(".stepper li").forEach((li) => {
      const s = Number(li.dataset.step);
      li.classList.toggle("is-active", s === n);
      li.classList.toggle("is-done", s < n);
    });
    if (n === 2) syncPmrBlock();
    if (n === 3) renderRecap();
    $("#bar-next").textContent = n === 1 ? "Mes informations" : n === 2 ? "Récapitulatif" : "Confirmer";
    renderCart();
  }

  function goStep(n) {
    if (n >= 2 && state.seats.size === 0) return toast("Choisissez au moins une place sur le plan.");
    if (n === 3 && !validateBuyer(true)) return;
    showStep(n);
    $("#shop-top")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function syncPmrBlock() {
    const has = pmrCount() > 0;
    $("#pmr-block").hidden = !has;
    const f = $("#buyer-form");
    ["pmr_type", "pmr_file", "pmr_attest"].forEach((n) => (f[n].required = has));
  }

  function validateBuyer(showMsg) {
    const f = $("#buyer-form");
    const err = (() => {
      if (!f.prenom.value.trim() || !f.nom.value.trim()) return "Renseignez votre prénom et votre nom.";
      if (!/^\S+@\S+\.\S+$/.test(f.email.value)) return "Adresse email invalide.";
      if (!f.cgv.checked) return "Acceptez les conditions générales de vente.";
      if (pmrCount() > 0) {
        if (!f.pmr_type.value) return "Choisissez le type de justificatif PMR.";
        const file = f.pmr_file.files[0];
        if (!file) return "Ajoutez le justificatif PMR.";
        if (file.size > 5 * 1024 * 1024) return "Le justificatif dépasse 5 Mo.";
        if (!f.pmr_attest.checked) return "Cochez l'attestation sur le justificatif PMR.";
      }
      return null;
    })();
    if (err && showMsg) toast(err);
    return !err;
  }

  function renderRecap() {
    const f = $("#buyer-form");
    const m = MATCHES.find((x) => x.id === state.matchId);
    const lines = cartLines();
    const total = lines.reduce((s, l) => s + l.total, 0);
    const seatsTxt = [...state.seats.values()].map((s) => `${s.label} · rang ${s.row}, siège ${s.num}`).join("<br>");
    $("#recap").innerHTML = `
      <p><b>Béziers Angels vs ${m.opponent}</b><br><span class="muted">${matchLabel(m)} · ${CLUB.venue}</span></p>
      <p class="muted small">${seatsTxt}</p>
      <ul class="cart-lines">${lines.map((l) => `<li><span>${l.qty} × ${l.label}</span><span>${fmt(l.total)}</span></li>`).join("")}</ul>
      <div class="cart-total"><span>Total</span><strong>${fmt(total)}</strong></div>
      <p class="muted small">Acheteur : ${esc(f.prenom.value)} ${esc(f.nom.value)} · ${esc(f.email.value)}</p>
      ${pmrCount() ? `<p class="muted small">Justificatif : ${esc(f.pmr_file.files[0]?.name || "non ajouté")} · en attente de vérification par le club.</p>` : ""}`;
  }

  function confirmReservation() {
    if (!validateBuyer(true)) return;
    const f = $("#buyer-form");
    const record = {
      createdAt: new Date().toISOString(),
      match: state.matchId,
      seats: [...state.seats.keys()],
      pmr: pmrCount() ? { seats: pmrCount(), companions: Number(f.pmr_companions.value || 0), type: f.pmr_type.value, file: f.pmr_file.files[0].name, status: "pending" } : null,
      buyer: { prenom: f.prenom.value, nom: f.nom.value, email: f.email.value, tel: f.tel.value }
    };
    // Démo : sauvegarde locale seulement.
    const all = JSON.parse(localStorage.getItem("ba_reservations") || "[]");
    all.push(record);
    localStorage.setItem("ba_reservations", JSON.stringify(all));
    $("#confirm-btn").disabled = true;
    $("#done").hidden = false;
    $("#done-text").textContent = pmrCount()
      ? "Votre demande de place PMR est enregistrée. Le club vérifie votre justificatif sous 48 h ouvrées, puis envoie vos billets par email."
      : "Vos billets seront envoyés par email à l'adresse indiquée.";
  }

  function initShop() {
    mountPlan();
    renderMatchChips();
    renderZoneLegend();
    setZoom(1);
    refreshSeats();
    renderSummary();
    showStep(state.step);
    $("#buyer-form").addEventListener("input", renderCart);
    $("#buyer-form").addEventListener("change", () => { syncPmrBlock(); renderCart(); });
  }

  /* ---------- Compte (démo, sans mot de passe) ---------- */
  function renderAccount(target) {
    const u = JSON.parse(localStorage.getItem("ba_user") || "null");
    target.innerHTML = u
      ? `<p>Connecté(e) en tant que <b>${esc(u.prenom)} ${esc(u.nom)}</b> · ${esc(u.email)}</p>
         <button type="button" class="btn btn-ghost btn-small" data-logout>Se déconnecter</button>`
      : `<form id="account-form" class="form-grid">
           <label class="field"><span>Prénom</span><input name="prenom" required autocomplete="given-name"></label>
           <label class="field"><span>Nom</span><input name="nom" required autocomplete="family-name"></label>
           <label class="field full"><span>Email</span><input name="email" type="email" required autocomplete="email"></label>
           <div class="full"><button class="btn btn-accent" type="submit">Créer mon espace</button>
           <p class="muted small">Démonstration : l'espace est enregistré sur cet appareil, sans mot de passe. Un vrai compte demande un serveur et un mot de passe.</p></div>
         </form>`;
  }
  function renderAccountPage() { renderAccount($("#account-view-page")); }
  function bindContact() {
    $("#contact-form").addEventListener("submit", (e) => {
      e.preventDefault();
      if (!e.target.checkValidity()) return toast("Remplissez les champs demandés.");
      toast("Démonstration : message non envoyé.");
      e.target.reset();
    });
  }

  let toastTimer;
  function toast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("is-show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove("is-show"), 2800);
  }

  /* ---------- Événements globaux ---------- */
  function bind() {
    const menu = $("#menu-btn");
    menu.addEventListener("click", () => {
      const open = $("#nav").classList.toggle("is-open");
      menu.setAttribute("aria-expanded", open);
    });
    window.matchMedia("(min-width: 900px)").addEventListener("change", (e) => { if (e.matches) closeMenu(); });
    $("#nav").addEventListener("click", (e) => {
      const b = e.target.closest(".dd-btn");
      if (!b) return;
      const dd = b.parentElement;
      const open = !dd.classList.contains("is-open");
      $$(".dd").forEach((d) => { d.classList.remove("is-open"); d.querySelector(".dd-btn").setAttribute("aria-expanded", "false"); });
      dd.classList.toggle("is-open", open);
      b.setAttribute("aria-expanded", open);
    });

    document.addEventListener("click", (e) => {
      const t = (sel) => e.target.closest(sel);
      let el;
      if ((el = t("[data-match]"))) { state.matchId = el.dataset.match; state.step = 1; }
      if ((el = t("[data-pick-match]"))) { state.matchId = el.dataset.pickMatch; renderMatchChips(); }
      if ((el = t("[data-remove]"))) toggleSeat(el.dataset.remove, false);
      if ((el = t("[data-zone-pick]"))) focusBlock(SEAT_BLOCKS.find((b) => b.zone === el.dataset.zonePick).id);
      if ((el = t("[data-zone-find]"))) findBest(el.dataset.zoneFind, 2);
      if ((el = t("[data-zoom]"))) setZoom(el.dataset.zoom === "reset" ? 1 : zoom + Number(el.dataset.zoom));
      if ((el = t("[data-go]"))) goStep(Number(el.dataset.go));
      if ((el = t("#bar-next"))) { if (state.step === 3) confirmReservation(); else goStep(state.step + 1); }
      if (t("#confirm-btn")) confirmReservation();
      if (t("[data-logout]")) { localStorage.removeItem("ba_user"); renderAccount(t("[data-logout]").closest("#account-view-page, #account-view")); toast("Vous êtes déconnecté."); }
      if (t("#account-btn") || t("[data-open-account]")) $("#account-dialog").showModal();
      if (t("[data-close-dialog]")) $("#account-dialog").close();
    });

    document.addEventListener("submit", (e) => {
      if (e.target.id === "account-form") {
        e.preventDefault();
        const f = e.target;
        localStorage.setItem("ba_user", JSON.stringify({ prenom: f.prenom.value.trim(), nom: f.nom.value.trim(), email: f.email.value.trim() }));
        const host = f.closest("#account-view-page") || $("#account-view");
        renderAccount(host);
        toast("Espace créé sur cet appareil.");
      }
      if (e.target.id === "newsletter") {
        e.preventDefault();
        toast("Démonstration : inscription non enregistrée.");
        e.target.reset();
      }
    });

    window.addEventListener("hashchange", render);
  }

  /* ---------- Init ---------- */
  function init() {
    renderNav();
    renderAccount($("#account-view"));
    bind();
    renderMobileBar();
    render();
  }

  function renderMobileBar() {
    $("#bar-next").addEventListener("click", () => {});
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
