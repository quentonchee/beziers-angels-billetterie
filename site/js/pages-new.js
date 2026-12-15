/* Pages complétées de la maquette : effectif, boutique (catalogue, fiche, panier), galerie photos.
   Prototype front-end : aucun paiement, aucune commande envoyée. */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => n.toFixed(2).replace(".", ",").replace(",00", "") + " €";
  const CART_KEY = "ba-shop-cart";
  const OFFICIAL = "https://www.beziers-angels.com";

  /* ---------- Panier (stocké dans le navigateur) ---------- */
  function getCart() {
    try { return JSON.parse(localStorage.getItem(CART_KEY)) || []; } catch (e) { return []; }
  }
  function setCart(c) {
    localStorage.setItem(CART_KEY, JSON.stringify(c));
    updateBadge();
  }
  function cartCount() { return getCart().reduce((a, l) => a + l.qty, 0); }
  function updateBadge() {
    const n = cartCount();
    $$('#util a[href="#panier"], #nav a[href="#panier"]').forEach((a) => {
      a.textContent = n ? `Panier (${n})` : "Panier";
    });
  }
  const productById = (id) => SHOP_PRODUCTS.find((p) => p.id === id);
  const lineKey = (l) => `${l.id}|${l.size}|${l.colour}`;

  /* ---------- Effectif ---------- */
  let rosterFilter = "Toutes";
  const POSITIONS = ["Toutes", "Passeuse", "Pointue", "Centrale", "Réceptionneuse-attaquante", "Libéro"];

  function teamPhoto() {
    const a = (window.GALLERY || []).find((x) => x.title.startsWith("PRÉSENTATION"));
    return a && a.files.length ? a.files[0] : null;
  }

  function initials(name) {
    return name.split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  }

  function playerPhoto(n) { return (window.PEOPLE_PHOTOS && PEOPLE_PHOTOS.players[n]) || ""; }
  function staffPhoto(name) { return (window.PEOPLE_PHOTOS && PEOPLE_PHOTOS.staff[name.toLowerCase()]) || ""; }

  function renderRoster() {
    const list = ROSTER.filter((p) => rosterFilter === "Toutes" || p.position === rosterFilter);
    const photo = teamPhoto();
    return `<section class="band"><div class="wrap">
      <header class="page-head"><h1>Effectif</h1><p class="lede">Saison 2026-2027, Saforelle Volstar.</p></header>
      ${photo ? `<figure class="team-photo"><img src="${photo}" alt="Photo de présentation de l'équipe 2026-2027" loading="lazy"></figure>` : ""}
      <div class="chips" role="group" aria-label="Filtrer par poste">
        ${POSITIONS.map((p) => `<button type="button" class="chip${p === rosterFilter ? " is-on" : ""}" data-roster-pos="${esc(p)}" aria-pressed="${p === rosterFilter}">${esc(p)}</button>`).join("")}
      </div>
      <ul class="player-grid">
        ${list.map((p) => `
          <li class="player">
            <div class="player-visual">${playerPhoto(p.n) ? `<img src="${playerPhoto(p.n)}" alt="${esc(p.name)}" loading="lazy">` : `<span>${esc(initials(p.name))}</span>`}</div>
            <div class="player-body">
              <span class="player-num">${p.n}</span>
              <h2 class="player-name">${esc(p.name)}</h2>
              <p class="player-meta">${esc(p.position)}</p>
              <dl class="player-facts">
                <div><dt>Taille</dt><dd>${p.height} cm</dd></div>
                <div><dt>Nationalité</dt><dd>${esc(p.nationality)}</dd></div>
              </dl>
            </div>
          </li>`).join("")}
      </ul>
    </div></section>`;
  }

  /* ---------- Boutique ---------- */
  const shop = { cat: "Toutes", size: "", colour: "", sort: "pop" };

  function visibleProducts() {
    let list = SHOP_PRODUCTS.filter((p) =>
      (shop.cat === "Toutes" || p.cat === shop.cat) &&
      (!shop.size || p.sizes.includes(shop.size)) &&
      (!shop.colour || p.colours.includes(shop.colour)));
    if (shop.sort === "asc") list = [...list].sort((a, b) => a.price - b.price);
    else if (shop.sort === "desc") list = [...list].sort((a, b) => b.price - a.price);
    else list = [...list].sort((a, b) => b.popularity - a.popularity);
    return list;
  }

  function chipGroup(label, key, values, current) {
    return `<fieldset class="filter"><legend>${label}</legend><div class="chips">
      ${values.map((v) => `<button type="button" class="chip${v === current ? " is-on" : ""}" data-shop-${key}="${esc(v)}" aria-pressed="${v === current}">${esc(v)}</button>`).join("")}
    </div></fieldset>`;
  }

  function productVisual(p, cls) {
    return `<div class="product-visual${cls ? " " + cls : ""}"><img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy"></div>`;
  }

  function productCard(p) {
    return `<li class="product">
      <a href="#boutique/${p.id}" class="product-link">
        ${productVisual(p, "")}
        <div class="product-body">
          <p class="product-cat">${esc(p.cat)}</p>
          <h2 class="product-name">${esc(p.name)}</h2>
          <p class="product-price">${fmt(p.price)} <small>indicatif</small></p>
        </div>
      </a>
    </li>`;
  }

  function renderShopCatalogue() {
    const list = visibleProducts();
    return `<section class="band"><div class="wrap">
      <header class="page-head"><h1>Boutique</h1></header>
      <p class="notice">Maquette : noms, visuels et prix sont indicatifs. Le catalogue réel est à reprendre avec le club.</p>
      <div class="shop-layout">
        <aside class="shop-filters" aria-label="Filtres">
          ${chipGroup("Catégorie", "cat", ["Toutes", ...SHOP_FILTERS.categories], shop.cat)}
          ${chipGroup("Taille", "size", SHOP_FILTERS.sizes, shop.size)}
          ${chipGroup("Coloris", "colour", SHOP_FILTERS.colours, shop.colour)}
          <label class="sort">Trier par
            <select id="shop-sort">
              <option value="pop"${shop.sort === "pop" ? " selected" : ""}>Popularité</option>
              <option value="asc"${shop.sort === "asc" ? " selected" : ""}>Prix croissant</option>
              <option value="desc"${shop.sort === "desc" ? " selected" : ""}>Prix décroissant</option>
            </select>
          </label>
          <button type="button" class="btn btn-ghost btn-small" data-shop-reset>Effacer les filtres</button>
        </aside>
        <div class="shop-results">
          <p class="muted small" aria-live="polite">${list.length} article${list.length > 1 ? "s" : ""}</p>
          ${list.length ? `<ul class="product-grid">${list.map(productCard).join("")}</ul>`
            : `<p class="empty">Aucun article ne correspond à ces filtres.</p>`}
        </div>
      </div>
    </div></section>`;
  }

  let detail = { size: "", colour: "", qty: 1, msg: "" };

  function renderProductDetail(p) {
    if (detail.product !== p.id) detail = { product: p.id, size: "", colour: "", qty: 1, msg: "" };
    const multiSize = p.sizes.length > 1;
    const multiColour = p.colours.length > 1;
    return `<section class="band"><div class="wrap">
      <nav class="crumbs" aria-label="Fil d'Ariane"><a href="#boutique">Boutique</a> <span aria-hidden="true">/</span> ${esc(p.name)}</nav>
      <div class="product-detail">
        ${productVisual(p, "big")}
        <div class="product-info">
          <p class="product-cat">${esc(p.cat)}</p>
          <h1>${esc(p.name)}</h1>
          <p class="product-price">${fmt(p.price)} <small>prix indicatif</small></p>
          <p>${esc(p.desc)}</p>
          <form id="add-form" data-product="${p.id}">
            ${multiSize ? `<fieldset class="filter"><legend>Taille <span class="req">(obligatoire)</span></legend><div class="chips">
              ${p.sizes.map((s) => `<button type="button" class="chip${detail.size === s ? " is-on" : ""}" data-detail-size="${esc(s)}" aria-pressed="${detail.size === s}">${esc(s)}</button>`).join("")}
            </div></fieldset>` : `<input type="hidden" name="size" value="${esc(p.sizes[0])}">`}
            ${multiColour ? `<fieldset class="filter"><legend>Coloris <span class="req">(obligatoire)</span></legend><div class="chips">
              ${p.colours.map((c) => `<button type="button" class="chip${detail.colour === c ? " is-on" : ""}" data-detail-colour="${esc(c)}" aria-pressed="${detail.colour === c}">${esc(c)}</button>`).join("")}
            </div></fieldset>` : `<input type="hidden" name="colour" value="${esc(p.colours[0])}">`}
            <div class="qty-row">
              <span id="qty-label">Quantité</span>
              <div class="stepper" role="group" aria-labelledby="qty-label">
                <button type="button" data-qty="-1" aria-label="Retirer un article">−</button>
                <output id="qty-val">${detail.qty}</output>
                <button type="button" data-qty="1" aria-label="Ajouter un article">+</button>
              </div>
            </div>
            <button type="submit" class="btn btn-accent btn-block">Ajouter au panier</button>
            <p class="form-msg" role="status" aria-live="polite">${detail.msg}</p>
          </form>
          <p class="link-row"><a href="#panier">Voir mon panier (${cartCount()})</a></p>
        </div>
      </div>
    </div></section>`;
  }

  function renderBoutique(arg) {
    if (arg) {
      const p = productById(arg);
      if (p) return renderProductDetail(p);
    }
    return renderShopCatalogue();
  }

  /* ---------- Panier ---------- */
  function renderPanier() {
    const cart = getCart();
    const lines = cart.map((l) => ({ ...l, product: productById(l.id) })).filter((l) => l.product);
    const total = lines.reduce((a, l) => a + l.product.price * l.qty, 0);
    return `<section class="band"><div class="wrap">
      <header class="page-head"><h1>Panier</h1></header>
      ${lines.length ? `
      <ul class="cart-lines">
        ${lines.map((l) => `
          <li class="cart-line" data-line="${esc(lineKey(l))}">
            ${productVisual(l.product, "small")}
            <div class="cart-info">
              <h2>${esc(l.product.name)}</h2>
              <p class="muted small">Taille ${esc(l.size)}${l.colour !== "Unique" ? " · " + esc(l.colour) : ""} · ${fmt(l.product.price)} l'unité</p>
            </div>
            <div class="cart-actions">
              <div class="stepper small" role="group" aria-label="Quantité de ${esc(l.product.name)}">
                <button type="button" data-cart-qty="-1" aria-label="Diminuer la quantité">−</button>
                <output>${l.qty}</output>
                <button type="button" data-cart-qty="1" aria-label="Augmenter la quantité">+</button>
              </div>
              <strong class="cart-price">${fmt(l.product.price * l.qty)}</strong>
              <button type="button" class="link-btn cart-remove" data-cart-remove>Retirer</button>
            </div>
          </li>`).join("")}
      </ul>
      <div class="basket-total">
        <p><span>Total indicatif</span><strong>${fmt(total)}</strong></p>
        <button type="button" class="btn btn-accent btn-block" data-checkout>Passer commande</button>
        <p class="form-msg" role="status" aria-live="polite"></p>
        <p class="muted small">Maquette : aucune commande n'est envoyée et aucun paiement n'est effectué.</p>
      </div>`
      : `<p class="empty">Votre panier est vide.</p>
         <p class="link-row"><a class="btn btn-accent" href="#boutique">Voir la boutique</a></p>`}
    </div></section>`;
  }

  /* ---------- Galerie ---------- */
  let openAlbum = null; // slug d'album ouvert

  function renderGalerie(arg) {
    const albums = (window.GALLERY || []).filter((a) => a.kind === "albums");
    if (arg) {
      const a = albums.find((x) => x.slug === arg);
      if (a) return renderAlbum(a);
    }
    return `<section class="band"><div class="wrap">
      <header class="page-head"><h1>Galerie photos</h1><p class="lede">${albums.length} albums, par match et par saison.</p></header>
      <ul class="album-grid">
        ${albums.map((a) => `
          <li><a class="album-card" href="#galerie/${a.slug}">
            <img src="${a.files[0]}" alt="" loading="lazy">
            <span class="album-title">${esc(a.title)}</span>
            <span class="album-count">${a.files.length} photo${a.files.length > 1 ? "s" : ""}</span>
          </a></li>`).join("")}
      </ul>
    </div></section>`;
  }

  function renderAlbum(a) {
    return `<section class="band"><div class="wrap">
      <nav class="crumbs" aria-label="Fil d'Ariane"><a href="#galerie">Galerie</a> <span aria-hidden="true">/</span> ${esc(a.title)}</nav>
      <header class="page-head"><h1>${esc(a.title)}</h1><p class="lede">${a.files.length} photos</p></header>
      <ul class="photo-grid">
        ${a.files.map((f, i) => `<li><button type="button" class="photo-btn" data-lightbox="${a.slug}" data-index="${i}" aria-label="Agrandir la photo ${i + 1}">
          <img src="${f}" alt="${esc(a.title)}, photo ${i + 1}" loading="lazy"></button></li>`).join("")}
      </ul>
    </div></section>`;
  }

  /* ---------- Lightbox ---------- */
  let lb = null; // { files, index, title, opener }
  function lightboxEl() {
    let el = $("#lightbox");
    if (!el) {
      el = document.createElement("div");
      el.id = "lightbox";
      el.className = "lightbox";
      el.hidden = true;
      el.setAttribute("role", "dialog");
      el.setAttribute("aria-modal", "true");
      el.setAttribute("aria-label", "Photo agrandie");
      el.innerHTML = `
        <button type="button" class="lb-close" data-lb="close" aria-label="Fermer">×</button>
        <button type="button" class="lb-prev" data-lb="prev" aria-label="Photo précédente">‹</button>
        <figure><img alt=""><figcaption></figcaption></figure>
        <button type="button" class="lb-next" data-lb="next" aria-label="Photo suivante">›</button>`;
      document.body.appendChild(el);
    }
    return el;
  }
  function lbShow() {
    const el = lightboxEl();
    const img = $("img", el);
    img.src = lb.files[lb.index];
    img.alt = `${lb.title}, photo ${lb.index + 1}`;
    $("figcaption", el).textContent = `${lb.index + 1} / ${lb.files.length}`;
  }
  function lbOpen(slug, index, opener) {
    const a = (window.GALLERY || []).find((x) => x.slug === slug);
    if (!a) return;
    lb = { files: a.files, index, title: a.title, opener };
    lbShow();
    lightboxEl().hidden = false;
    document.body.classList.add("lb-open");
    $('[data-lb="close"]', lightboxEl()).focus();
  }
  function lbClose() {
    if (!lb) return;
    lightboxEl().hidden = true;
    document.body.classList.remove("lb-open");
    if (lb.opener && lb.opener.focus) lb.opener.focus();
    lb = null;
  }
  function lbStep(d) {
    if (!lb) return;
    lb.index = (lb.index + d + lb.files.length) % lb.files.length;
    lbShow();
  }

  /* ---------- Staff, calendrier, classement, équipes amateur, business club ---------- */
  const STAFF = [
    { name: "Fabien Simondet", role: "Entraîneur principal" },
    { name: "Antoine Havard", role: "Préparateur physique" },
    { name: "Lucas Leedham", role: "Statisticien" },
    { name: "Ludovic Denais", role: "Médecin et coordinateur médical" },
    { name: "Guillaume Peyre", role: "Kinésithérapeute" },
    { name: "Hervé Silbert", role: "Rôle non précisé sur le site officiel" },
    { name: "Justine Sevilla", role: "Rôle non précisé sur le site officiel" },
    { name: "Sébastien Dumas", role: "Rôle non précisé sur le site officiel" },
  ];

  function renderStaff() {
    return `<section class="band"><div class="wrap">
      <header class="page-head"><h1>Staff</h1><p class="lede">Le staff de l'équipe pro, saison 2026-2027.</p></header>
      <ul class="staff-grid">
        ${STAFF.map((p) => `<li class="staff-card">
          <div class="staff-photo">${staffPhoto(p.name) ? `<img src="${staffPhoto(p.name)}" alt="${esc(p.name)}" loading="lazy">` : `<span>${esc(initials(p.name))}</span>`}</div>
          <div class="staff-body"><h2>${esc(p.name)}</h2><p class="muted small">${esc(p.role)}</p></div>
        </li>`).join("")}
      </ul>
    </div></section>`;
  }

  function renderCalendrier() {
    const home = (window.MATCHES || []);
    return `<section class="band"><div class="wrap">
      <header class="page-head"><h1>Calendrier</h1><p class="lede">Matchs à domicile, Palais des Sports Béziers Méditerranée.</p></header>
      <ul class="match-list">
        ${home.map((m) => {
          const d = new Date(m.date + "T12:00:00");
          const jours = ["dimanche", "lundi", "mardi", "mercredi", "jeudi", "vendredi", "samedi"];
          const mois = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
          return `<li class="match-row">
            <time datetime="${m.date}"><b>${d.getDate()}</b> ${mois[d.getMonth()].slice(0, 3)}</time>
            <div><strong>Béziers Angels, contre ${esc(m.opponent)}</strong>
              <p class="muted small">${esc(m.competition)} · ${jours[d.getDay()]} · ${m.time.replace(":", "h")}</p></div>
            ${m.status === "soldout" ? `<span class="pill">Complet</span>` : `<a class="btn btn-accent btn-small" href="#billetterie/${m.id}">Billets</a>`}
          </li>`;
        }).join("")}
      </ul>
      <p class="muted small">Les matchs à l'extérieur seront ajoutés dès qu'ils sont publiés par le club.</p>
    </div></section>`;
  }

  function renderClassement() {
    return `<section class="band"><div class="wrap">
      <header class="page-head"><h1>Classement</h1><p class="lede">Saforelle Volstar, saison 2026-2027.</p></header>
      <div class="classement">
        <iframe src="https://scorenco.com/widget/637e483b7b214d09d9ce608d/" title="Classement Saforelle Volstar, saison 2026-2027" loading="lazy" referrerpolicy="no-referrer-when-downgrade"></iframe>
      </div>
      <p class="muted small">Classement fourni par l'outil externe utilisé sur le site officiel du club.</p>
    </div></section>`;
  }

  const AMATEUR_TEXT = {
    "nationale-2": {
      intro: "Le centre de formation du Béziers Volley accueille de jeunes joueuses de 18 à 23 ans qui veulent faire carrière dans le volley professionnel.",
      points: [
        "Formation complète, en moyenne sur deux saisons (de un à quatre ans selon les parcours).",
        "Double projet sportif et scolaire : aménagement des entraînements, préparation physique, cours et soutien scolaire, suivi médical.",
        "Objectif : permettre aux joueuses d'intégrer les Angels et d'évoluer au plus haut niveau français.",
        "Cette saison, le centre compte sept jeunes joueuses et évolue en Nationale 2.",
      ],
      staff: "Entraîneur : Romuald Bainvel. Directrice : Nany Lavagne.",
    },
  };

  function renderAmateur(slug) {
    const t = (window.AMATEUR || []).find((x) => x.slug === slug);
    if (!t) return renderShopCatalogue();
    const text = AMATEUR_TEXT[slug];
    return `<section class="band"><div class="wrap narrow">
      <nav class="crumbs" aria-label="Fil d'Ariane"><a href="#accueil">Accueil</a> <span aria-hidden="true">/</span> Secteur amateur <span aria-hidden="true">/</span> ${esc(t.label)}</nav>
      <header class="page-head"><h1>${esc(t.label)}</h1></header>
      ${text ? `<p class="lede">${esc(text.intro)}</p>
        <ul class="bullets">${text.points.map((p) => `<li>${esc(p)}</li>`).join("")}</ul>
        <p>${esc(text.staff)}</p>`
        : `<p class="muted">Aucune information n'est publiée pour cette équipe sur le site officiel pour l'instant.</p>`}
    </div></section>`;
  }

  function renderBusiness() {
    return `<section class="band"><div class="wrap narrow">
      <header class="page-head"><h1>Angels Business Club</h1><p class="lede">Un réseau d'entreprises autour du volley féminin de haut niveau.</p></header>
      <h2>Ce que comprend l'adhésion</h2>
      <ul class="bullets">
        <li>Accès VIP avec cocktail avant chaque match.</li>
        <li>Tribune réservée pour suivre les rencontres.</li>
        <li>Réception après match avec les joueuses et les membres du club.</li>
        <li>Visibilité de l'entreprise auprès des supporters, avec des offres d'événements et de promotion pendant la saison.</li>
      </ul>
      <h2>Rejoindre le club</h2>
      <p>Pour devenir membre, contactez le responsable partenariat du club. Les coordonnées figurent sur la page Contact.</p>
      <p class="link-row"><a class="btn btn-accent" href="#contact">Nous contacter</a></p>
    </div></section>`;
  }

  /* ---------- Rendu et événements ---------- */
  const PAGES = {
    "equipe-effectif": () => renderRoster(),
    "equipe-staff": () => renderStaff(),
    "equipe-calendrier": () => renderCalendrier(),
    "equipe-classement": () => renderClassement(),
    amateur: (arg) => renderAmateur(arg),
    "business-club": () => renderBusiness(),
    boutique: (arg) => renderBoutique(arg),
    panier: () => renderPanier(),
    galerie: (arg) => renderGalerie(arg),
  };

  function rerender() {
    // Redessine la page courante sans changer d'adresse ni remonter la page
    const raw = location.hash.replace(/^#/, "");
    const [name, arg] = raw.split("/");
    const y = window.scrollY;
    $("#app").innerHTML = PAGES[name](arg);
    window.scrollTo({ top: y });
  }

  document.addEventListener("click", (e) => {
    const t = e.target.closest("button, a");
    if (!t) return;
    const d = t.dataset;
    if (d.rosterPos !== undefined) { rosterFilter = d.rosterPos; rerender(); return; }
    if (d.shopCat !== undefined) { shop.cat = d.shopCat; rerender(); return; }
    if (d.shopSize !== undefined) { shop.size = shop.size === d.shopSize ? "" : d.shopSize; rerender(); return; }
    if (d.shopColour !== undefined) { shop.colour = shop.colour === d.shopColour ? "" : d.shopColour; rerender(); return; }
    if (d.shopReset !== undefined) { Object.assign(shop, { cat: "Toutes", size: "", colour: "", sort: "pop" }); rerender(); return; }
    if (d.detailSize !== undefined) { detail.size = d.detailSize; detail.msg = ""; rerender(); return; }
    if (d.detailColour !== undefined) { detail.colour = d.detailColour; detail.msg = ""; rerender(); return; }
    if (d.qty !== undefined) { detail.qty = Math.min(20, Math.max(1, detail.qty + Number(d.qty))); rerender(); return; }
    if (d.cartQty !== undefined || d.cartRemove !== undefined || d.checkout !== undefined) {
      const li = t.closest("[data-line]");
      let cart = getCart();
      if (d.checkout !== undefined) {
        const msg = $(".basket-total .form-msg");
        if (msg) msg.textContent = "Maquette : commande non envoyée (démonstration).";
        return;
      }
      if (li) {
        const idx = cart.findIndex((l) => lineKey(l) === li.dataset.line);
        if (idx >= 0) {
          if (d.cartRemove !== undefined) cart.splice(idx, 1);
          else cart[idx].qty = Math.min(20, Math.max(1, cart[idx].qty + Number(d.cartQty)));
          setCart(cart);
          rerender();
        }
      }
      return;
    }
    if (d.lightbox !== undefined) { lbOpen(d.lightbox, Number(d.index), t); return; }
    if (d.lb !== undefined) {
      if (d.lb === "close") lbClose();
      if (d.lb === "prev") lbStep(-1);
      if (d.lb === "next") lbStep(1);
      return;
    }
    const el = lightboxEl();
    if (!el.hidden && e.target === el) lbClose();
  });

  document.addEventListener("change", (e) => {
    if (e.target.id === "shop-sort") { shop.sort = e.target.value; rerender(); }
  });

  document.addEventListener("submit", (e) => {
    const form = e.target.closest("#add-form");
    if (!form) return;
    e.preventDefault();
    const p = productById(form.dataset.product);
    if (!p) return;
    const size = detail.size || (p.sizes.length === 1 ? p.sizes[0] : "");
    const colour = detail.colour || (p.colours.length === 1 ? p.colours[0] : "");
    if (!size || !colour) {
      detail.msg = "Choisissez une taille et un coloris.";
      rerender();
      return;
    }
    const cart = getCart();
    const key = `${p.id}|${size}|${colour}`;
    const found = cart.find((l) => lineKey(l) === key);
    if (found) found.qty = Math.min(20, found.qty + detail.qty);
    else cart.push({ id: p.id, size, colour, qty: detail.qty });
    setCart(cart);
    detail = { product: p.id, size: "", colour: "", qty: 1, msg: "" };
    rerender();
    const msg = $("#add-form .form-msg");
    if (msg) msg.textContent = `${p.name} ajouté au panier.`;
  });

  document.addEventListener("keydown", (e) => {
    if (!lb) return;
    if (e.key === "Escape") lbClose();
    if (e.key === "ArrowLeft") lbStep(-1);
    if (e.key === "ArrowRight") lbStep(1);
  });

  window.NEWPAGES = {
    pages: PAGES,
    afterRender(name) {
      if (name !== "boutique") detail = { size: "", colour: "", qty: 1, msg: "" };
      updateBadge();
    },
  };
  updateBadge();
})();
