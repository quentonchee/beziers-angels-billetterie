/* Parcours d'achat de la maquette : panier (billets et boutique), commande, confirmation, compte.
   Tout est stocké dans le navigateur (localStorage). Aucun paiement réel, aucune donnée envoyée.
   Clés : ba-shop-cart (panier), ba_orders (commandes), ba_user (compte connecté). */
(function () {
  "use strict";

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const fmt = (n) => n.toFixed(2).replace(".", ",").replace(",00", "") + " €";
  const CART_KEY = "ba-shop-cart";
  const ORDERS_KEY = "ba_orders";
  const USER_KEY = "ba_user";
  const MAX_SEATS = 10;
  const PAY = [
    { id: "cb", label: "Carte bancaire", desc: "Paiement sécurisé (démonstration)" },
    { id: "apple", label: "Apple Pay", desc: "Validation sur votre appareil (démonstration)" },
    { id: "sur-place", label: "Paiement au club", desc: "Billet réservé, règlement au guichet avant le match" }
  ];
  const PMR_TYPES = [
    ["cmi-stat", "Carte mobilité inclusion, mention « stationnement »"],
    ["cmi-inv", "Carte mobilité inclusion, mention « invalidité »"],
    ["attestation-medicale", "Attestation médicale de mobilité réduite"],
    ["fauteuil", "Justificatif d'usage d'un fauteuil roulant"]
  ];
  const PMR_STATUTS = { "a-verifier": "À vérifier", valide: "Validé", refuse: "Refusé" };

  /* ---------- Stockage ---------- */
  function read(key, fallback) {
    try { const v = JSON.parse(localStorage.getItem(key)); return v ?? fallback; } catch (e) { return fallback; }
  }
  const getCart = () => read(CART_KEY, []);
  const getOrders = () => read(ORDERS_KEY, []);
  const getUser = () => read(USER_KEY, null);
  const productById = (id) => SHOP_PRODUCTS.find((p) => p.id === id);
  const matchById = (id) => MATCHES.find((m) => m.id === id);
  const clubVenue = () => (window.CLUB && CLUB.venue) || "Palais des Sports Béziers Méditerranée";

  function badge() {
    const n = getCart().reduce((a, l) => a + l.qty, 0);
    $$('#util a[href="#panier"], #nav a[href="#panier"]').forEach((a) => { a.textContent = n ? `Panier (${n})` : "Panier"; });
  }
  function setCart(cart) { localStorage.setItem(CART_KEY, JSON.stringify(cart)); badge(); }
  function setOrders(list) { localStorage.setItem(ORDERS_KEY, JSON.stringify(list)); }
  // Relance le rendu de la page courante (le routeur écoute hashchange)
  const refresh = () => window.dispatchEvent(new Event("hashchange"));

  function matchTitle(m) { return `Béziers Angels vs ${m.opponent}`; }
  function dateTxt(m) {
    const d = new Date(m.date + "T12:00:00");
    return d.toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long" }) + " · " + m.time.replace(":", "h");
  }

  /* ---------- Billets dans le panier ---------- */
  function ticketsInCart() { return getCart().filter((l) => l.kind === "ticket").reduce((a, l) => a + l.seats.length, 0); }

  // Ajoute des places (issues du plan de la billetterie) au panier. Une ligne par match.
  function addTickets(matchId, seats) {
    if (ticketsInCart() + seats.length > MAX_SEATS) return { ok: false, msg: `Maximum ${MAX_SEATS} places par commande.` };
    const cart = getCart();
    let line = cart.find((l) => l.kind === "ticket" && l.matchId === matchId);
    if (!line) { line = { kind: "ticket", matchId, seats: [], qty: 0 }; cart.push(line); }
    line.seats.push(...seats.map((s) => ({ id: s.id, label: s.label, zone: s.zone, row: s.row, num: s.num, price: s.price, pmr: !!s.pmr })));
    line.qty = line.seats.length;
    setCart(cart);
    return { ok: true };
  }

  // Places déjà vendues (commandes passées) et places dans un panier, pour un match donné
  function soldSeatIds(matchId) {
    return new Set(getOrders().flatMap((o) => (o.tickets || []).filter((t) => t.matchId === matchId).map((t) => t.id)));
  }
  function heldSeatIds(matchId) {
    const line = getCart().find((l) => l.kind === "ticket" && l.matchId === matchId);
    return new Set(line ? line.seats.map((s) => s.id) : []);
  }
  const unavailable = (matchId) => new Set([...soldSeatIds(matchId), ...heldSeatIds(matchId)]);

  /* ---------- Étapes ---------- */
  function steps(current) {
    const list = [["panier", "Panier"], ["commande", "Informations et paiement"], ["confirmation", "Confirmation"]];
    const idx = list.findIndex(([k]) => k === current);
    return `<ol class="stepper" aria-label="Étapes de la commande">
      ${list.map(([k, l], i) => `<li class="${i === idx ? "is-active" : i < idx ? "is-done" : ""}"><b>${i + 1}</b> ${l}</li>`).join("")}
    </ol>`;
  }

  function emptyBlock(text) {
    return `<p class="empty">${text}</p>
      <p class="link-row"><a class="btn btn-accent" href="#billetterie">Acheter des places</a> <a class="btn btn-ghost" href="#boutique">Voir la boutique</a></p>`;
  }

  /* ---------- Panier ---------- */
  function ticketLineHtml(l, i) {
    const m = matchById(l.matchId);
    const total = l.seats.reduce((a, s) => a + s.price, 0);
    return `<li class="cart-line ticket-line" data-line="${i}">
      <div class="cart-info">
        <h2>Billets · ${esc(matchTitle(m))}</h2>
        <p class="muted small">${esc(m.competition)} · ${esc(dateTxt(m))} · ${esc(clubVenue())}</p>
        <ul class="seat-chips">${l.seats.map((s) => `<li>${esc(s.label)} · rang ${s.row} · siège ${s.num}${s.pmr ? " · PMR" : ""} <b>${fmt(s.price)}</b></li>`).join("")}</ul>
      </div>
      <div class="cart-actions">
        <span class="muted small">${l.seats.length} place${l.seats.length > 1 ? "s" : ""}</span>
        <strong class="cart-price">${fmt(total)}</strong>
        <a class="link-btn" href="#billetterie/${esc(l.matchId)}">Modifier les places</a>
        <button type="button" class="link-btn cart-remove" data-line-remove="${i}">Retirer</button>
      </div>
    </li>`;
  }

  function shopLineHtml(l, i) {
    const p = productById(l.id);
    return `<li class="cart-line" data-line="${i}">
      <div class="product-visual small"><img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy"></div>
      <div class="cart-info">
        <h2>${esc(p.name)}</h2>
        <p class="muted small">Taille ${esc(l.size)}${l.colour !== "Unique" ? " · " + esc(l.colour) : ""} · ${fmt(p.price)} l'unité</p>
      </div>
      <div class="cart-actions">
        <div class="stepper small" role="group" aria-label="Quantité de ${esc(p.name)}">
          <button type="button" data-line-qty="${i}" data-delta="-1" aria-label="Diminuer la quantité">−</button>
          <output>${l.qty}</output>
          <button type="button" data-line-qty="${i}" data-delta="1" aria-label="Augmenter la quantité">+</button>
        </div>
        <strong class="cart-price">${fmt(p.price * l.qty)}</strong>
        <button type="button" class="link-btn cart-remove" data-line-remove="${i}">Retirer</button>
      </div>
    </li>`;
  }

  function cartTotal(cart) {
    return cart.reduce((a, l) => a + (l.kind === "ticket" ? l.seats.reduce((s, x) => s + x.price, 0) : productById(l.id).price * l.qty), 0);
  }

  function renderPanier() {
    const cart = getCart();
    const head = `<header class="page-head"><h1>Panier</h1></header>`;
    if (!cart.length) return `<section class="band"><div class="wrap">${head}${emptyBlock("Votre panier est vide.")}</div></section>`;
    const total = cartTotal(cart);
    const nTickets = ticketsInCart();
    const nShop = cart.filter((l) => l.kind !== "ticket").reduce((a, l) => a + l.qty, 0);
    return `<section class="band"><div class="wrap">
      ${head}
      ${steps("panier")}
      <ul class="cart-lines">${cart.map((l, i) => (l.kind === "ticket" ? ticketLineHtml(l, i) : shopLineHtml(l, i))).join("")}</ul>
      <div class="basket-total">
        <p class="muted small">${nTickets ? `${nTickets} place${nTickets > 1 ? "s" : ""} de match` : ""}${nTickets && nShop ? " · " : ""}${nShop ? `${nShop} article${nShop > 1 ? "s" : ""} de boutique` : ""}</p>
        <p><span>Total</span><strong>${fmt(total)}</strong></p>
        <a class="btn btn-accent btn-block" href="#commande">Passer commande</a>
        <p class="link-row"><a href="#billetterie">Ajouter d'autres places</a> · <a href="#boutique">Continuer mes achats</a></p>
        <p class="muted small">Maquette : aucune commande n'est envoyée et aucun paiement n'est effectué.</p>
      </div>
    </div></section>`;
  }

  /* ---------- Commande (informations et paiement) ---------- */
  let flash = ""; // message affiché une fois après un rendu (ex. place vendue entre-temps)
  function renderCommande() {
    const cart = getCart();
    const notice = flash ? `<div class="notice"><b>Attention.</b> ${esc(flash)}</div>` : "";
    flash = "";
    if (!cart.length) return `<section class="band"><div class="wrap"><header class="page-head"><h1>Commande</h1></header>${emptyBlock("Votre panier est vide : rien à commander.")}</div></section>`;
    const u = getUser() || {};
    const hasPmr = cart.some((l) => l.kind === "ticket" && l.seats.some((s) => s.pmr));
    const total = cartTotal(cart);
    const recapLines = cart.map((l) => l.kind === "ticket"
      ? { label: `Billets · ${matchTitle(matchById(l.matchId))}`, qty: l.seats.length, total: l.seats.reduce((a, s) => a + s.price, 0) }
      : { label: productById(l.id).name + ` (${l.size}${l.colour !== "Unique" ? ", " + l.colour : ""})`, qty: l.qty, total: productById(l.id).price * l.qty });
    return `<section class="band"><div class="wrap">
      <header class="page-head"><h1>Commande</h1></header>
      ${steps("commande")}
      ${notice}
      <div class="checkout">
        <form id="checkout-form" class="checkout-form" novalidate>
          <h2 class="sub-h">1. Mes informations</h2>
          <div class="form-grid">
            <label class="field"><span>Prénom</span><input name="prenom" required autocomplete="given-name" value="${esc(u.prenom || "")}"></label>
            <label class="field"><span>Nom</span><input name="nom" required autocomplete="family-name" value="${esc(u.nom || "")}"></label>
            <label class="field"><span>Email</span><input name="email" type="email" required autocomplete="email" value="${esc(u.email || "")}"></label>
            <label class="field"><span>Téléphone</span><input name="tel" type="tel" autocomplete="tel" value="${esc(u.tel || "")}"></label>
          </div>
          ${hasPmr ? `<div class="pmr-block">
            <h3>Places PMR · justificatif obligatoire</h3>
            <p class="muted small">Le club vérifie le justificatif sous 48 h ouvrées avant d'émettre les billets.</p>
            <div class="form-grid">
              <label class="field"><span>Type de justificatif</span>
                <select name="pmr_type" required><option value="">Choisir</option>${PMR_TYPES.map(([v, l]) => `<option value="${v}">${esc(l)}</option>`).join("")}</select>
              </label>
              <label class="field"><span>Fichier (PDF, JPG ou PNG)</span><input name="pmr_file" type="file" accept=".pdf,.jpg,.jpeg,.png"></label>
            </div>
            <label class="check"><input type="checkbox" name="pmr_attest"> Je certifie que le justificatif est authentique et que la personne est bien présente au match.</label>
          </div>` : ""}
          <h2 class="sub-h">2. Mode de paiement</h2>
          <div class="pay-opts" role="radiogroup" aria-label="Mode de paiement">
            ${PAY.map((p, i) => `<label class="pay-opt"><input type="radio" name="paiement" value="${p.id}"${i === 0 ? " checked" : ""}><span><b>${esc(p.label)}</b><small>${esc(p.desc)}</small></span></label>`).join("")}
          </div>
          <div class="notice"><b>Démonstration.</b> Aucune carte bancaire n'est demandée et aucun paiement n'est encaissé.</div>
          <label class="check"><input type="checkbox" name="cgv"> J'accepte les conditions générales de vente et le règlement du Palais des Sports.</label>
          <p class="form-msg" role="status" aria-live="polite"></p>
          <div class="step-nav">
            <a class="btn btn-ghost" href="#panier">Retour au panier</a>
            <button class="btn btn-accent" type="submit">Payer ${fmt(total)}</button>
          </div>
        </form>
        <aside class="basket-total checkout-recap" aria-label="Récapitulatif">
          <h2 class="sub-h">Récapitulatif</h2>
          <ul class="cart-lines">${recapLines.map((r) => `<li><span>${r.qty} × ${esc(r.label)}</span><span>${fmt(r.total)}</span></li>`).join("")}</ul>
          <div class="cart-total"><span>Total</span><strong>${fmt(total)}</strong></div>
        </aside>
      </div>
    </div></section>`;
  }

  function validCheckout(f) {
    const err = (msg, el) => ({ msg, el });
    if (!f.prenom.value.trim() || !f.nom.value.trim()) return err("Indiquez votre prénom et votre nom.", f.prenom.value.trim() ? f.nom : f.prenom);
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.value.trim())) return err("Indiquez une adresse email valide.", f.email);
    if (f.pmr_type && !f.pmr_type.value) return err("Choisissez le type de justificatif PMR.", f.pmr_type);
    if (f.pmr_attest && !f.pmr_attest.checked) return err("Certifiez le justificatif PMR pour continuer.", f.pmr_attest);
    if (!f.cgv.checked) return err("Acceptez les conditions générales de vente.", f.cgv);
    return null;
  }

  function placeOrder(form) {
    const f = form;
    const cart = getCart();
    // Vérifie que les places n'ont pas été vendues entre-temps
    const conflicts = [];
    cart.filter((l) => l.kind === "ticket").forEach((l) => {
      const sold = soldSeatIds(l.matchId);
      l.seats.forEach((s) => { if (sold.has(s.id)) conflicts.push(s.label + " · rang " + s.row + " · siège " + s.num); });
    });
    if (conflicts.length) {
      const cleaned = cart
        .map((l) => (l.kind === "ticket" ? { ...l, seats: l.seats.filter((s) => !soldSeatIds(l.matchId).has(s.id)) } : l))
        .map((l) => (l.kind === "ticket" ? { ...l, qty: l.seats.length } : l))
        .filter((l) => l.kind !== "ticket" || l.seats.length);
      setCart(cleaned);
      return { conflict: conflicts };
    }
    const orders = getOrders();
    const n = orders.length ? Math.max(...orders.map((o) => Number(o.ref.slice(4)))) + 1 : 2701;
    const ref = "CMD-" + n;
    const buyer = { prenom: f.prenom.value.trim(), nom: f.nom.value.trim(), email: f.email.value.trim(), tel: f.tel.value.trim() };
    const tickets = [];
    cart.filter((l) => l.kind === "ticket").forEach((l) => l.seats.forEach((s) => {
      tickets.push({ code: "BA-" + ref.slice(4) + "-" + String(tickets.length + 1).padStart(2, "0"), matchId: l.matchId, id: s.id, label: s.label, zone: s.zone, row: s.row, num: s.num, price: s.price, pmr: s.pmr });
    }));
    const items = cart.filter((l) => l.kind !== "ticket").map((l) => {
      const p = productById(l.id);
      return { name: p.name, size: l.size, colour: l.colour, qty: l.qty, price: p.price };
    });
    const hasPmr = tickets.some((t) => t.pmr);
    const payId = (f.paiement.value || "cb");
    const order = {
      ref, date: new Date().toISOString(), buyer, tickets, items,
      total: cartTotal(cart),
      paiement: (PAY.find((p) => p.id === payId) || PAY[0]).label,
      pmr: hasPmr ? { type: f.pmr_type.value, file: (f.pmr_file.files[0] && f.pmr_file.files[0].name) || "non ajouté", status: "a-verifier" } : null,
      statut: "payee"
    };
    orders.push(order);
    setOrders(orders);
    localStorage.setItem(USER_KEY, JSON.stringify({ prenom: buyer.prenom, nom: buyer.nom, email: buyer.email, tel: buyer.tel }));
    setCart([]);
    return { ref };
  }

  /* ---------- Confirmation ---------- */
  function renderConfirmee(ref) {
    const o = getOrders().find((x) => x.ref === ref);
    if (!o) return `<section class="band"><div class="wrap"><header class="page-head"><h1>Commande introuvable</h1></header>${emptyBlock("Cette commande n'existe pas sur cet appareil.")}</div></section>`;
    const pmrNote = o.pmr ? `<div class="notice"><b>Places PMR.</b> Le club vérifie votre justificatif (${esc(o.pmr.file)}) sous 48 h ouvrées. Vos billets PMR sont émis après validation.</div>` : "";
    return `<section class="band"><div class="wrap">
      <header class="page-head"><h1>Commande confirmée</h1><p class="lede">Référence <b>${esc(o.ref)}</b> · ${new Date(o.date).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" })}</p></header>
      ${steps("confirmation")}
      <div class="done"><h3>Merci ${esc(o.buyer.prenom)}.</h3><p>Vos billets seront envoyés par email à <b>${esc(o.buyer.email)}</b>. Ils sont aussi disponibles dans votre espace.</p></div>
      ${pmrNote}
      ${o.tickets.length ? `<h2 class="sub-h">Vos billets</h2>
        <ul class="ticket-list">${o.tickets.map((t) => ticketCard(t)).join("")}</ul>` : ""}
      ${o.items.length ? `<h2 class="sub-h">Articles de la boutique</h2>
        <ul class="cart-lines">${o.items.map((it) => `<li><span>${it.qty} × ${esc(it.name)} · ${esc(it.size)}${it.colour !== "Unique" ? " · " + esc(it.colour) : ""}</span><span>${fmt(it.price * it.qty)}</span></li>`).join("")}</ul>` : ""}
      <div class="basket-total"><p><span>Total payé</span><strong>${fmt(o.total)}</strong></p><p class="muted small">Mode de paiement : ${esc(o.paiement)} (démonstration)</p></div>
      <p class="link-row"><a class="btn btn-accent" href="#compte/billets">Voir mes billets</a> <a class="btn btn-ghost" href="#boutique">Continuer mes achats</a></p>
    </div></section>`;
  }

  function ticketCard(t) {
    const m = matchById(t.matchId);
    return `<li class="ticket-card">
      <div class="ticket-main"><b>${esc(matchTitle(m))}</b><span class="muted small">${esc(m.competition)} · ${esc(dateTxt(m))}</span></div>
      <div class="ticket-seat"><span>${esc(t.label)}</span><span>Rang ${t.row} · Siège ${t.num}</span></div>
      <div class="ticket-code" aria-label="Code du billet">${esc(t.code)}</div>
      ${t.pmr ? `<span class="admin-pill is-wait">Place PMR · justificatif à vérifier</span>` : ""}
    </li>`;
  }

  /* ---------- Compte ---------- */
  function renderCompte(arg) {
    const u = getUser();
    const head = `<header class="page-head"><h1>Mon compte</h1></header>`;
    if (!u) {
      return `<section class="band"><div class="wrap">${head}
        <p class="lede">Retrouvez vos billets et vos commandes. Démonstration : l'espace est enregistré sur cet appareil, sans mot de passe.</p>
        <div class="two-cols">
          <form id="login-form" class="acc-card" novalidate>
            <h2 class="sub-h">J'ai déjà commandé</h2>
            <label class="field"><span>Email utilisé pour la commande</span><input name="email" type="email" required autocomplete="email"></label>
            <p class="form-msg" role="status" aria-live="polite"></p>
            <button class="btn btn-accent" type="submit">Retrouver mon espace</button>
          </form>
          <form id="signup-form" class="acc-card" novalidate>
            <h2 class="sub-h">Créer mon espace</h2>
            <div class="form-grid">
              <label class="field"><span>Prénom</span><input name="prenom" required autocomplete="given-name"></label>
              <label class="field"><span>Nom</span><input name="nom" required autocomplete="family-name"></label>
              <label class="field full"><span>Email</span><input name="email" type="email" required autocomplete="email"></label>
            </div>
            <p class="form-msg" role="status" aria-live="polite"></p>
            <button class="btn btn-accent" type="submit">Créer mon espace</button>
          </form>
        </div>
      </div></section>`;
    }
    const sub = ["billets", "commandes", "infos"].includes(arg) ? arg : "billets";
    const mine = getOrders().filter((o) => o.buyer.email.toLowerCase() === u.email.toLowerCase());
    const tickets = mine.flatMap((o) => o.tickets);
    let body = "";
    if (sub === "billets") {
      body = tickets.length
        ? `<ul class="ticket-list">${tickets.map((t) => ticketCard(t)).join("")}</ul>`
        : emptyBlock("Aucun billet pour l'instant.");
    } else if (sub === "commandes") {
      body = mine.length
        ? `<ul class="order-list">${mine.map((o) => `<li class="order-row">
            <div><b>${esc(o.ref)}</b><span class="muted small">${new Date(o.date).toLocaleDateString("fr-FR")} · ${o.tickets.length} billet${o.tickets.length > 1 ? "s" : ""}${o.items.length ? " · " + o.items.reduce((a, i) => a + i.qty, 0) + " article(s)" : ""}</span></div>
            <div class="order-side"><span class="admin-pill is-ok">Payée</span>${o.pmr ? `<span class="admin-pill is-wait">PMR : ${PMR_STATUTS[o.pmr.status]}</span>` : ""}<strong>${fmt(o.total)}</strong><a class="link-btn" href="#commande-confirmee/${esc(o.ref)}">Détail</a></div>
          </li>`).join("")}</ul>`
        : emptyBlock("Vous n'avez pas encore de commande.");
    } else {
      body = `<form id="infos-form" class="acc-card" novalidate>
        <div class="form-grid">
          <label class="field"><span>Prénom</span><input name="prenom" required value="${esc(u.prenom)}" autocomplete="given-name"></label>
          <label class="field"><span>Nom</span><input name="nom" required value="${esc(u.nom)}" autocomplete="family-name"></label>
          <label class="field"><span>Email</span><input name="email" type="email" required value="${esc(u.email)}" autocomplete="email"></label>
          <label class="field"><span>Téléphone</span><input name="tel" type="tel" value="${esc(u.tel || "")}" autocomplete="tel"></label>
        </div>
        <label class="check"><input type="checkbox" name="newsletter"${u.newsletter ? " checked" : ""}> Recevoir les infos du club par email.</label>
        <p class="form-msg" role="status" aria-live="polite"></p>
        <button class="btn btn-accent" type="submit">Enregistrer</button>
      </form>`;
    }
    return `<section class="band"><div class="wrap">
      ${head}
      <div class="acc-head">
        <div><span class="muted small">Connecté(e)</span><h2>${esc(u.prenom)} ${esc(u.nom)}</h2><span class="muted small">${esc(u.email)}</span></div>
        <button type="button" class="btn btn-ghost btn-small" data-logout>Se déconnecter</button>
      </div>
      <nav class="acc-tabs" aria-label="Espace compte">
        <a href="#compte/billets"${sub === "billets" ? ' aria-current="page"' : ""}>Mes billets (${tickets.length})</a>
        <a href="#compte/commandes"${sub === "commandes" ? ' aria-current="page"' : ""}>Mes commandes (${mine.length})</a>
        <a href="#compte/infos"${sub === "infos" ? ' aria-current="page"' : ""}>Mes informations</a>
      </nav>
      ${body}
    </div></section>`;
  }

  /* ---------- Pages ---------- */
  window.NEWPAGES = window.NEWPAGES || { pages: {}, afterRender() {} };
  Object.assign(NEWPAGES.pages, {
    panier: () => renderPanier(),
    commande: () => renderCommande(),
    "commande-confirmee": (arg) => renderConfirmee(arg),
    compte: (arg) => renderCompte(arg)
  });

  /* ---------- Actions ---------- */
  document.addEventListener("click", (e) => {
    const t = (sel) => e.target.closest(sel);
    let el;
    if ((el = t("[data-line-remove]"))) {
      const cart = getCart();
      cart.splice(Number(el.dataset.lineRemove), 1);
      setCart(cart);
      refresh();
    }
    if ((el = t("[data-line-qty]"))) {
      const cart = getCart();
      const l = cart[Number(el.dataset.lineQty)];
      if (l && l.kind !== "ticket") {
        l.qty = Math.min(20, Math.max(1, l.qty + Number(el.dataset.delta)));
        setCart(cart);
        refresh();
      }
    }
  });

  document.addEventListener("submit", (e) => {
    const f = e.target;
    if (f.id === "checkout-form") {
      e.preventDefault();
      const bad = validCheckout(f);
      const msg = f.querySelector(".form-msg");
      if (bad) { msg.textContent = bad.msg; bad.el && bad.el.focus(); return; }
      const res = placeOrder(f);
      if (res.conflict) { flash = "Ces places viennent d'être vendues et ont été retirées du panier : " + res.conflict.join(", ") + "."; refresh(); return; }
      location.hash = "#commande-confirmee/" + res.ref;
    }
    if (f.id === "login-form") {
      e.preventDefault();
      const email = f.email.value.trim().toLowerCase();
      const o = getOrders().find((x) => x.buyer.email.toLowerCase() === email);
      if (!o) { f.querySelector(".form-msg").textContent = "Aucune commande avec cet email sur cet appareil."; return; }
      localStorage.setItem(USER_KEY, JSON.stringify({ ...o.buyer }));
      refresh();
    }
    if (f.id === "signup-form") {
      e.preventDefault();
      const v = { prenom: f.prenom.value.trim(), nom: f.nom.value.trim(), email: f.email.value.trim() };
      if (!v.prenom || !v.nom || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email)) { f.querySelector(".form-msg").textContent = "Renseignez le prénom, le nom et un email valide."; return; }
      localStorage.setItem(USER_KEY, JSON.stringify(v));
      refresh();
    }
    if (f.id === "infos-form") {
      e.preventDefault();
      const u = getUser() || {};
      const next = { ...u, prenom: f.prenom.value.trim(), nom: f.nom.value.trim(), email: f.email.value.trim(), tel: f.tel.value.trim(), newsletter: f.newsletter.checked };
      localStorage.setItem(USER_KEY, JSON.stringify(next));
      f.querySelector(".form-msg").textContent = "Informations enregistrées.";
      refresh();
    }
  });

  badge();
  window.BA = { addTickets, soldSeatIds, heldSeatIds, unavailable, getOrders, getUser, badge, refresh, MAX_SEATS, ticketsInCart };
})();
