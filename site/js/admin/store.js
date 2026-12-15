/* Espace club : données et règles métier (maquette).
   Aucun rendu ici. Les vues lisent l'état par les sélecteurs ; les actions le modifient et renvoient un message.
   Données fictives : un rechargement remet les données de départ, sauf les commandes et blocages du site (localStorage). */
(function () {
  "use strict";

  const SEAT_BY_ID = new Map(SEAT_LIST.map((s) => [s.id, s]));
  const BLOCK_ZONE = Object.fromEntries(SEAT_BLOCKS.map((b) => [b.id, b.zone]));
  const CAPACITY = SEAT_LIST.length; // places du plan du Palais des Sports

  /* Formules : tarifs et quotas fictifs, à remplacer par la grille du club */
  const FORMULES = {
    "annuel-gradins":   { label: "Annuel · Gradins gris",       price: 99,  vip: false, desc: "Gradins gris, tous les matchs à domicile." },
    "annuel-courtside": { label: "Annuel · Courtside",          price: 189, vip: false, desc: "Au bord du terrain, tous les matchs à domicile." },
    "vip-tribune":      { label: "VIP · Tribune VIP",           price: 390, vip: true,  quota: 40, desc: "Tribune VIP réservée et cocktail avant match." },
    "vip-business":     { label: "VIP · Angels Business Club",  price: 890, vip: true,  quota: 16, desc: "Adhésion au club, tribune VIP, cocktail et accueil." }
  };
  const FORMULE_KEYS = Object.keys(FORMULES);
  const STATUTS = { actif: "Actif", attente: "Paiement en attente", expire: "Expiré" };
  const PMR_STATUTS = { "a-verifier": "À vérifier", valide: "Validée", refuse: "Refusée" };
  const CMD_STATUTS = { "a-preparer": "À préparer", expediee: "Expédiée", retiree: "Retirée au club" };

  /* Abonnés fictifs */
  const STATUT_CYCLE = ["actif", "actif", "attente", "actif", "expire", "actif", "actif", "attente", "actif", "actif", "attente", "actif"];
  const subs = [];
  for (let i = 0; i < 12; i++) {
    const n = String(i + 1).padStart(2, "0");
    subs.push({ id: "AB-" + (1001 + i), name: "Abonné démo " + n, email: "abonne" + n + "@exemple.fr", formule: FORMULE_KEYS[(i * 3) % 4], statut: STATUT_CYCLE[i] });
  }

  /* Billets vendus fictifs par match, demandes PMR fictives, ventes ouvertes */
  const ventes = { "cdf-2026-12-08": 412, "vnancy-2026-12-08": 230, "stdie-2026-12-19": 118, "nantes-2026-12-29": Infinity };
  const pmr = [
    { id: "PMR-201", name: "Demandeur démo A", match: "stdie-2026-12-19", places: 2, statut: "a-verifier" },
    { id: "PMR-202", name: "Demandeur démo B", match: "vnancy-2026-12-08", places: 1, statut: "a-verifier" },
    { id: "PMR-203", name: "Demandeur démo C", match: "cdf-2026-12-08", places: 2, statut: "valide" }
  ];
  const vente = {};
  MATCHES.forEach((m) => { vente[m.id] = m.status === "open"; });

  /* Boutique fictive : produits, stock par variante (article|coloris|taille), commandes */
  const produits = SHOP_PRODUCTS.map((p) => ({ ...p, actif: true }));
  const stock = {};
  const vendus = {};
  produits.forEach((p, pi) => p.colours.forEach((c, ci) => p.sizes.forEach((t, ti) => {
    const k = p.id + "|" + c + "|" + t;
    stock[k] = (pi * 7 + ci * 5 + ti * 3) % 11;
    vendus[k] = (pi * 3 + ti * 2 + ci) % 9;
  })));
  const commandesBoutique = [];
  for (let i = 0; i < 8; i++) {
    const p = produits[(i * 5) % produits.length];
    commandesBoutique.push({
      id: "CMD-" + (2601 + i), date: "2026-12-0" + (i + 1), client: "Client démo " + String(i + 1).padStart(2, "0"),
      items: [{ pid: p.id, colour: p.colours[0], size: p.sizes[i % p.sizes.length], qty: 1 + (i % 2) }],
      statut: ["a-preparer", "expediee", "a-preparer", "retiree"][i % 4]
    });
  }

  /* Stockage partagé avec la billetterie : blocages d'abonnés et commandes en ligne */
  const BLK_KEY = "ba_blocked";
  const ONLINE_KEY = "ba_orders";
  let seq = 1100;

  function readJSON(key) { try { return JSON.parse(localStorage.getItem(key) || "[]"); } catch (e) { return []; } }
  const readBlocked = () => readJSON(BLK_KEY);
  const writeBlocked = (list) => localStorage.setItem(BLK_KEY, JSON.stringify(list));
  const readOrders = () => readJSON(ONLINE_KEY);
  const writeOrders = (list) => localStorage.setItem(ONLINE_KEY, JSON.stringify(list));

  /* Une place bloquée reste valable tant que l'abonnement existe et n'est pas expiré */
  function syncBlocked() {
    const list = readBlocked();
    const kept = list.filter((b) => subs.some((s) => s.id === b.subId && s.statut !== "expire"));
    if (kept.length !== list.length) writeBlocked(kept);
  }

  /* ---------- Sélecteurs ---------- */
  const hash = (str) => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 1000003, 7);
  const blockedSet = () => new Set(readBlocked().flatMap((b) => b.seats));

  /* Places réservées d'un match : ventes fictives + commandes passées sur le site */
  function demoSold(m) {
    const n = Math.min(CAPACITY, ventes[m.id] || 0);
    if (!n) return [];
    return SEAT_LIST.map((s) => [hash(s.id + "|" + m.id), s.id]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
  }
  function localSold(m) {
    return readOrders().flatMap((o) => (o.tickets || []).filter((t) => t.matchId === m.id).map((t) => t.id));
  }
  function soldSet(m) {
    const bl = blockedSet();
    return new Set([...demoSold(m), ...localSold(m)].filter((id) => !bl.has(id)));
  }
  const vendues = (m) => soldSet(m).size;
  const statutMatch = (m) => (vendues(m) >= CAPACITY ? "complet" : vente[m.id] ? "ouverte" : "fermee");

  const abonnesActifs = () => subs.filter((s) => s.statut === "actif");
  const annuelsSubs = (list) => list.filter((s) => !FORMULES[s.formule].vip);
  const vipSubs = (list) => list.filter((s) => FORMULES[s.formule].vip);

  const variants = (p) => p.colours.flatMap((c) => p.sizes.map((t) => ({ c, t, k: p.id + "|" + c + "|" + t })));
  const prod = (pid) => produits.find((p) => p.id === pid);
  const totalStock = (p) => variants(p).reduce((t, v) => t + stock[v.k], 0);
  const totalVendus = (p) => variants(p).reduce((t, v) => t + vendus[v.k], 0);
  const orderTotal = (o) => o.items.reduce((t, it) => t + prod(it.pid).price * it.qty, 0);
  const lvl = (q) => (q === 0 ? "rupture" : q <= 3 ? "faible" : "ok");

  /* Alertes : variantes à 3 pièces ou moins, les plus basses d'abord */
  function alertes() {
    return produits.flatMap((p) => variants(p).filter((v) => stock[v.k] <= 3).map((v) => ({ p, ...v })))
      .sort((a, b) => stock[a.k] - stock[b.k]);
  }

  /* Recherche de n places voisines libres dans un bloc, en partant des rangées centrales */
  function pickContiguous(blockId, n) {
    const taken = blockedSet();
    const seats = SEAT_LIST.filter((s) => s.block === blockId && !taken.has(s.id));
    const rows = [...new Set(seats.map((s) => s.row))].sort((a, b) => a - b);
    const midRow = rows[Math.floor(rows.length / 2)];
    const order = [...rows].sort((a, b) => Math.abs(a - midRow) - Math.abs(b - midRow));
    for (const r of order) {
      const row = seats.filter((s) => s.row === r).sort((a, b) => a.num - b.num);
      for (let i = 0; i + n <= row.length; i++) {
        const group = row.slice(i, i + n);
        if (group[n - 1].num - group[0].num === n - 1) return group.map((s) => s.id);
      }
    }
    return null;
  }

  /* ---------- Actions : modifient l'état, renvoient un message (ou null) ---------- */
  const act = {
    paye(id) { const s = subs.find((x) => x.id === id); if (s) s.statut = "actif"; return null; },
    retirer(id) {
      const i = subs.findIndex((x) => x.id === id);
      if (i < 0) return null;
      subs.splice(i, 1);
      return `Abonnement ${id} retiré (démo).`;
    },
    ajouterAbonne({ name, email, formule, statut }) {
      if (!name) return "Indiquez le nom de l'abonné.";
      const id = "AB-" + seq++;
      subs.push({ id, name, email, formule, statut });
      return `Abonnement ${id} ajouté (démo).`;
    },
    bloquer({ subId, block, n }) {
      const sub = subs.find((x) => x.id === subId && x.statut === "actif");
      const count = Math.max(1, Math.min(20, Math.round(Number(n) || 1)));
      if (!sub || !SEAT_BLOCKS.some((b) => b.id === block)) return "Choisissez un abonné actif et un bloc.";
      const seats = pickContiguous(block, count);
      if (!seats) return `Pas ${count} place(s) côte à côte libres dans le bloc ${block}.`;
      const list = readBlocked();
      list.push({ id: "BLK-" + Date.now().toString(36), subId: sub.id, name: sub.name, formule: sub.formule, block, seats, saison: "2026-2027", jusquau: "2027-08-31" });
      writeBlocked(list);
      return `${count} place(s) bloquée(s) pour ${sub.name} dans le bloc ${block} (démo).`;
    },
    liberer(id) {
      const list = readBlocked();
      const b = list.find((x) => x.id === id);
      if (!b) return null;
      writeBlocked(list.filter((x) => x.id !== id));
      return `Places de ${b.name} libérées (démo).`;
    },
    basculerVente(id) { vente[id] = !vente[id]; return null; },
    supprimerMatch(id) {
      const i = MATCHES.findIndex((x) => x.id === id);
      if (i < 0 || vendues(MATCHES[i]) !== 0) return null;
      const label = MATCHES[i].opponent;
      MATCHES.splice(i, 1);
      delete vente[id];
      delete ventes[id];
      return `Match contre ${label} supprimé (démo).`;
    },
    ajouterMatch({ competition, opponent, date, time }) {
      if (!opponent || !date) return "Indiquez l'adversaire et la date du match.";
      const slug = (x) => x.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
      const id = slug(competition) + "-" + date + "-" + slug(opponent);
      if (MATCHES.some((m) => m.id === id)) return "Ce match existe déjà.";
      MATCHES.push({ id, competition, date, time: time || "19:30", opponent, status: "open" });
      MATCHES.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
      vente[id] = true;
      ventes[id] = 0;
      return `Match contre ${opponent} ajouté (démo).`;
    },
    pmr(id, statut) {
      const p = pmr.find((x) => x.id === id);
      if (!p) return null;
      p.statut = statut;
      return `Demande ${id} : ${PMR_STATUTS[statut].toLowerCase()} (démo).`;
    },
    pmrEnLigne(ref, statut) {
      const list = readOrders();
      const o = list.find((x) => x.ref === ref);
      if (!o || !o.pmr) return null;
      o.pmr.status = statut;
      writeOrders(list);
      return `Justificatif PMR de ${ref} : ${PMR_STATUTS[statut].toLowerCase()} (démo).`;
    },
    produit(pid) {
      const p = prod(pid);
      if (!p) return null;
      p.actif = !p.actif;
      return `${p.name} : ${p.actif ? "remis en ligne" : "masqué"} (démo).`;
    },
    /* Modifie le stock d'une variante, ou de toutes les tailles d'un coloris si taille = "*" */
    stock(pid, colour, size, delta) {
      const p = prod(pid);
      if (!p) return null;
      (size === "*" ? p.sizes : [size]).forEach((s) => {
        const k = pid + "|" + colour + "|" + s;
        stock[k] = Math.max(0, stock[k] + delta);
      });
      return null;
    },
    majProduit(pid, { name, price, actif, desc }) {
      const p = prod(pid);
      if (!p) return null;
      p.name = name || p.name;
      p.price = Math.max(0, Math.round(Number(price) || 0));
      p.actif = actif;
      p.desc = desc;
      return `${p.name} : informations enregistrées (démo).`;
    },
    commande(ref, statut) {
      const o = commandesBoutique.find((x) => x.id === ref);
      if (!o) return null;
      o.statut = statut;
      return `${o.id} : ${CMD_STATUTS[statut].toLowerCase()} (démo).`;
    }
  };

  window.BAAdmin = window.BAAdmin || {};
  window.BAAdmin.store = {
    C: { FORMULES, FORMULE_KEYS, STATUTS, PMR_STATUTS, CMD_STATUTS, CAPACITY, SEAT_BY_ID, BLOCK_ZONE },
    state: { subs, pmr, produits, stock, vendus, commandesBoutique, vente, ventes },
    sel: {
      blockedSet, readBlocked, readOrders, soldSet, vendues, statutMatch, abonnesActifs, annuelsSubs, vipSubs,
      variants, prod, totalStock, totalVendus, orderTotal, lvl, alertes, syncBlocked, demoSold
    },
    act,
    syncBlocked
  };
})();
