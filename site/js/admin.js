/* Espace club : gestion de la billetterie (maquette).
   Route #admin, sections #admin/abonnements, #admin/vip, #admin/matchs, #admin/pmr.
   Données fictives. Rien n'est enregistré : un rechargement remet les données de départ. */
(function () {
  "use strict";
  if (!window.NEWPAGES) return;

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eur = (n) => n.toLocaleString("fr-FR") + " €";
  const SEAT_BY_ID = new Map(SEAT_LIST.map((s) => [s.id, s]));
  const BLOCK_ZONE = Object.fromEntries(SEAT_BLOCKS.map((b) => [b.id, b.zone]));
  const CAPACITY = SEAT_LIST.length; // places du plan du Palais des Sports

  const SECTIONS = [
    ["tableau", "Tableau de bord"],
    ["abonnements", "Abonnements annuels"],
    ["vip", "Abonnements VIP"],
    ["matchs", "Matchs et ventes"],
    ["pmr", "Demandes PMR"],
    ["commandes", "Commandes en ligne"],
    ["boutique", "Boutique et stocks"]
  ];

  /* Formules : tarifs et quotas fictifs, à remplacer par la grille du club */
  const FORMULES = {
    "annuel-gradins":   { label: "Annuel · Gradins gris",       price: 99,  vip: false, desc: "Gradins gris, tous les matchs à domicile." },
    "annuel-courtside": { label: "Annuel · Courtside",          price: 189, vip: false, desc: "Au bord du terrain, tous les matchs à domicile." },
    "vip-tribune":      { label: "VIP · Tribune VIP",           price: 390, vip: true,  quota: 40, desc: "Tribune VIP réservée et cocktail avant match." },
    "vip-business":     { label: "VIP · Angels Business Club",  price: 890, vip: true,  quota: 16, desc: "Adhésion au club, tribune VIP, cocktail et accueil." }
  };
  const FORMULE_KEYS = Object.keys(FORMULES);
  const STATUTS = { actif: "Actif", attente: "Paiement en attente", expire: "Expiré" };
  const PILL_SUB = { actif: "is-ok", attente: "is-wait", expire: "is-bad" };
  const PMR_STATUTS = { "a-verifier": "À vérifier", valide: "Validée", refuse: "Refusée" };
  const PILL_PMR = { "a-verifier": "is-wait", valide: "is-ok", refuse: "is-bad" };

  /* Abonnés fictifs */
  const SUBS = [];
  const STATUT_CYCLE = ["actif", "actif", "attente", "actif", "expire", "actif", "actif", "attente", "actif", "actif", "attente", "actif"];
  for (let i = 0; i < 12; i++) {
    const n = String(i + 1).padStart(2, "0");
    SUBS.push({ id: "AB-" + (1001 + i), name: "Abonné démo " + n, email: "abonne" + n + "@exemple.fr", formule: FORMULE_KEYS[(i * 3) % 4], statut: STATUT_CYCLE[i] });
  }
  let seq = 1100;

  /* Billets vendus fictifs par match, et demandes PMR fictives */
  const VENTES = { "cdf-2026-12-08": 412, "vnancy-2026-12-08": 230, "stdie-2026-12-19": 118, "nantes-2026-12-29": Infinity };
  const PMR = [
    { id: "PMR-201", name: "Demandeur démo A", match: "stdie-2026-12-19", places: 2, statut: "a-verifier" },
    { id: "PMR-202", name: "Demandeur démo B", match: "vnancy-2026-12-08", places: 1, statut: "a-verifier" },
    { id: "PMR-203", name: "Demandeur démo C", match: "cdf-2026-12-08", places: 2, statut: "valide" }
  ];
  const vente = {};
  MATCHES.forEach((m) => { vente[m.id] = m.status === "open"; });

  let filter = "tous";
  let msg = "";
  let lastSec = "";

  /* ---------- Abonnements : places bloquées à l'année ---------- */
  const BLK_KEY = "ba_blocked"; // lu aussi par la billetterie : ces places ne se vendent plus
  function readBlocked() { try { return JSON.parse(localStorage.getItem(BLK_KEY) || "[]"); } catch (e) { return []; } }
  function writeBlocked(list) { localStorage.setItem(BLK_KEY, JSON.stringify(list)); }
  /* Une place bloquée reste valable tant que l'abonnement existe et n'est pas expiré */
  function syncBlocked() {
    const list = readBlocked();
    const kept = list.filter((b) => SUBS.some((s) => s.id === b.subId && s.statut !== "expire"));
    if (kept.length !== list.length) writeBlocked(kept);
  }
  /* Cherche n places voisines libres dans un bloc, en partant des rangées centrales */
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
  function blockPanel() {
    const actifs = SUBS.filter((s) => s.statut === "actif");
    const entries = readBlocked();
    const subOpts = actifs.map((s) => `<option value="${s.id}">${esc(s.name)} · ${esc(FORMULES[s.formule].label)}</option>`).join("");
    const blockOpts = SEAT_BLOCKS.map((b) => `<option value="${b.id}">${esc(b.label)} · ${b.seats} places · ${esc(ZONES[b.zone].label)}</option>`).join("");
    const rows = entries.length ? entries.map((b) => {
      const first = SEAT_BY_ID.get(b.seats[0]), last = SEAT_BY_ID.get(b.seats[b.seats.length - 1]);
      return `<tr>
        <td>${esc(b.name)}<br><span class="muted small">${esc(FORMULES[b.formule] ? FORMULES[b.formule].label : "")}</span></td>
        <td>${esc((SEAT_BLOCKS.find((x) => x.id === b.block) || { label: b.block }).label)}</td>
        <td>${b.seats.length} place(s) · rang ${first.row}, sièges ${first.num} à ${last.num}</td>
        <td>${b.saison}<br><span class="muted small">jusqu'au ${b.jusquau}</span></td>
        <td><div class="admin-actions"><button type="button" class="admin-btn is-danger" data-admin="liberer:${b.id}">Libérer</button></div></td></tr>`;
    }).join("") : `<tr><td colspan="5" class="muted">Aucune place bloquée.</td></tr>`;
    return `<h2 class="admin-h">Places bloquées à l'année</h2>
      <p class="muted">Un abonné réserve des places pour la saison 2026-2027. Ces places ne se vendent plus à la billetterie, pour aucun match.</p>
      ${actifs.length ? `<form id="admin-block" class="admin-form" novalidate>
        <label>Abonné<select name="sub">${subOpts}</select></label>
        <label>Bloc<select name="block">${blockOpts}</select></label>
        <label>Nombre de places<input name="n" type="number" min="1" max="20" value="2"></label>
        <button class="btn btn-accent btn-small" type="submit">Bloquer</button>
      </form>` : `<p class="muted">Aucun abonné actif.</p>`}
      ${tableWrap(["Abonné", "Bloc", "Places", "Saison", "Action"], rows)}`;
  }

  /* ---------- Outils ---------- */
  const $app = () => document.getElementById("app");
  const currentSec = () => (location.hash.replace(/^#/, "").split("/")[1]) || "tableau";
  /* Sièges réservés d'un match : ventes fictives + réservations faites dans la billetterie de la maquette */
  const hash = (str) => [...str].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 1000003, 7);
  function demoSold(m) {
    const n = Math.min(CAPACITY, VENTES[m.id] || 0);
    if (!n) return [];
    return SEAT_LIST.map((s) => [hash(s.id + "|" + m.id), s.id]).sort((a, b) => a[0] - b[0]).slice(0, n).map((x) => x[1]);
  }
  // Commandes passées sur le site (ba_orders, écrites par la billetterie et le panier)
  const ONLINE_KEY = "ba_orders";
  function readOrders() { try { return JSON.parse(localStorage.getItem(ONLINE_KEY) || "[]"); } catch (e) { return []; } }
  function writeOrders(list) { localStorage.setItem(ONLINE_KEY, JSON.stringify(list)); }
  function localSold(m) {
    return readOrders().flatMap((o) => (o.tickets || []).filter((t) => t.matchId === m.id).map((t) => t.id));
  }
  const blockedSet = () => new Set(readBlocked().flatMap((b) => b.seats));
  const soldSet = (m) => { const bl = blockedSet(); return new Set([...demoSold(m), ...localSold(m)].filter((id) => !bl.has(id))); };
  const vendues = (m) => soldSet(m).size;
  const statutMatch = (m) => (vendues(m) >= CAPACITY ? "complet" : vente[m.id] ? "ouverte" : "fermee");
  const dateTxt = (m) => new Date(m.date + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) + " · " + m.time.replace(":", "h");
  const matchTxt = (m) => `${esc(m.competition)} · Béziers Angels vs ${esc(m.opponent)}`;
  const pct = (a, b) => Math.round((a / b) * 100);
  const bar = (a, b) => `<div class="admin-bar" role="img" aria-label="${a} sur ${b} places"><span style="width:${pct(a, b)}%"></span></div>`;
  const pillMatch = (m) => {
    const st = statutMatch(m);
    const [cls, label] = { complet: ["is-bad", "Complet"], ouverte: ["is-ok", "Vente ouverte"], fermee: ["is-wait", "Vente fermée"] }[st];
    return `<span class="admin-pill ${cls}">${label}</span>`;
  };
  const kpi = (label, value, sub) => `<div class="admin-kpi"><span>${label}</span><b>${value}</b><small>${sub}</small></div>`;
  const tableWrap = (heads, rows) => `<div class="admin-table-wrap"><table class="admin-table"><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;

  function subRows(list) {
    if (!list.length) return `<tr><td colspan="5" class="muted">Aucun abonné dans ce filtre.</td></tr>`;
    return list.map((s) => `<tr>
        <td>${s.id}</td>
        <td>${esc(s.name)}<br><span class="muted small">${esc(s.email)}</span></td>
        <td>${esc(FORMULES[s.formule].label)}</td>
        <td><span class="admin-pill ${PILL_SUB[s.statut]}">${STATUTS[s.statut]}</span></td>
        <td><div class="admin-actions">${s.statut !== "actif" ? `<button type="button" class="admin-btn" data-admin="paye:${s.id}">${s.statut === "attente" ? "Marquer payé" : "Réactiver"}</button>` : ""}<button type="button" class="admin-btn is-danger" data-admin="retirer:${s.id}">Retirer</button></div></td>
      </tr>`).join("");
  }

  function addForm() {
    const formules = FORMULE_KEYS.map((k) => `<option value="${k}">${esc(FORMULES[k].label)}</option>`).join("");
    const statuts = Object.keys(STATUTS).map((k) => `<option value="${k}"${k === "attente" ? " selected" : ""}>${STATUTS[k]}</option>`).join("");
    return `<form id="admin-add" class="admin-form" novalidate>
        <label>Nom<input name="name" placeholder="Prénom Nom"></label>
        <label>Email<input name="email" type="email" placeholder="adresse@exemple.fr"></label>
        <label>Formule<select name="formule">${formules}</select></label>
        <label>Statut<select name="statut">${statuts}</select></label>
        <button class="btn btn-accent btn-small" type="submit">Ajouter</button>
      </form>`;
  }

  /* ---------- Sections ---------- */
  function viewTableau() {
    const annuels = SUBS.filter((s) => s.statut === "actif" && !FORMULES[s.formule].vip).length;
    const vips = SUBS.filter((s) => s.statut === "actif" && FORMULES[s.formule].vip).length;
    const attente = SUBS.filter((s) => s.statut === "attente").length;
    const pmr = PMR.filter((p) => p.statut === "a-verifier").length;
    const rows = MATCHES.map((m) => `<tr><td>${dateTxt(m)}</td><td>${matchTxt(m)}</td><td>${vendues(m)} / ${CAPACITY}</td><td>${bar(vendues(m), CAPACITY)}</td><td>${pillMatch(m)}</td></tr>`).join("");
    return `<div class="admin-kpis">
        ${kpi("Abonnés annuels actifs", annuels, "hors VIP")}
        ${kpi("Membres VIP actifs", vips, "tribune et Business Club")}
        ${kpi("Paiements en attente", attente, "à relancer")}
        ${kpi("Demandes PMR", pmr, "justificatifs à vérifier")}
      </div>
      <h2 class="admin-h">Remplissage des matchs</h2>
      ${tableWrap(["Date", "Match", "Billets vendus", "Remplissage", "Vente"], rows)}`;
  }

  function viewAbonnements() {
    const list = SUBS.filter((s) => !FORMULES[s.formule].vip && (filter === "tous" || s.statut === filter));
    const filtres = [["tous", "Tous"], ["actif", "Actifs"], ["attente", "En attente"], ["expire", "Expirés"]];
    const formules = FORMULE_KEYS.filter((k) => !FORMULES[k].vip)
      .map((k) => `<tr><td>${esc(FORMULES[k].label)}</td><td>${eur(FORMULES[k].price)}</td><td>${esc(FORMULES[k].desc)}</td></tr>`).join("");
    return `<h2 class="admin-h">Formules annuelles</h2>
      ${tableWrap(["Formule", "Tarif", "Description"], formules)}
      <h2 class="admin-h">Abonnés</h2>
      <div class="admin-filters" role="group" aria-label="Filtrer par statut">${filtres.map(([k, l]) => `<button type="button" class="admin-chip${filter === k ? " is-on" : ""}" data-admin="filtre:${k}" aria-pressed="${filter === k}">${l}</button>`).join("")}</div>
      ${tableWrap(["Référence", "Nom", "Formule", "Statut", "Actions"], subRows(list))}
      ${blockPanel()}
      <h2 class="admin-h">Ajouter un abonnement</h2>
      ${addForm()}`;
  }

  function viewVip() {
    const vipKeys = FORMULE_KEYS.filter((k) => FORMULES[k].vip);
    const cartes = vipKeys.map((k) => {
      const f = FORMULES[k];
      const membres = SUBS.filter((s) => s.formule === k && s.statut === "actif").length;
      return `<article class="admin-card"><h3>${esc(f.label)}</h3><p class="admin-price">${eur(f.price)} <span class="muted small">/ saison</span></p><p>${esc(f.desc)}</p><p class="small muted">Quota : ${f.quota} places par match · ${membres} membre(s) actif(s)</p></article>`;
    }).join("");
    const quota = vipKeys.reduce((t, k) => t + FORMULES[k].quota, 0);
    const vipActifs = SUBS.filter((s) => FORMULES[s.formule].vip && s.statut === "actif").length;
    const matchs = MATCHES.map((m) => `<tr><td>${dateTxt(m)}</td><td>${matchTxt(m)}</td><td>${vipActifs} / ${quota}</td><td>${bar(vipActifs, quota)}</td></tr>`).join("");
    const membres = SUBS.filter((s) => FORMULES[s.formule].vip);
    return `<h2 class="admin-h">Formules VIP</h2>
      <div class="admin-cards">${cartes}</div>
      <h2 class="admin-h">Places VIP par match</h2>
      ${tableWrap(["Date", "Match", "Places prises", "Remplissage"], matchs)}
      <h2 class="admin-h">Membres VIP</h2>
      ${tableWrap(["Référence", "Nom", "Formule", "Statut", "Actions"], subRows(membres))}
      ${blockPanel()}
      <h2 class="admin-h">Ajouter un membre VIP</h2>
      ${addForm()}`;
  }

  function matchForm() {
    return `<form id="admin-match" class="admin-form" novalidate>
        <label>Compétition<select name="competition"><option>Championnat</option><option>Coupe de France</option><option>Autre</option></select></label>
        <label>Adversaire<input name="opponent" placeholder="Nom de l'équipe"></label>
        <label>Date<input name="date" type="date"></label>
        <label>Heure<input name="time" type="time" value="19:30"></label>
        <button class="btn btn-accent btn-small" type="submit">Ajouter le match</button>
      </form>`;
  }

  function viewMatchs() {
    const mid = location.hash.replace(/^#/, "").split("/")[2];
    const detail = mid && MATCHES.find((x) => x.id === mid);
    if (detail) return viewMatchPlan(detail);
    const rows = MATCHES.map((m) => {
      const st = statutMatch(m);
      const v = vendues(m);
      const vente_ = st === "complet" ? "" : `<button type="button" class="admin-btn" data-admin="vente:${m.id}">${vente[m.id] ? "Fermer la vente" : "Ouvrir la vente"}</button>`;
      const del = v === 0 ? `<button type="button" class="admin-btn is-danger" data-admin="match-del:${m.id}">Supprimer</button>` : "";
      return `<tr><td>${dateTxt(m)}</td><td>${matchTxt(m)}</td><td>${v} / ${CAPACITY}<div>${bar(v, CAPACITY)}</div></td><td>${pillMatch(m)}</td>
        <td><div class="admin-actions"><a class="admin-btn" href="#admin/matchs/${m.id}">Plan</a>${vente_}${del}</div></td></tr>`;
    }).join("");
    return `<h2 class="admin-h">Ajouter un match à domicile</h2>
      ${matchForm()}
      <h2 class="admin-h">Matchs à domicile</h2>
      ${tableWrap(["Date", "Match", "Places réservées", "Vente", "Actions"], rows)}
      <p class="muted small">Un match ajouté ici apparaît aussi sur l'accueil et la billetterie, tant que la page reste ouverte. Ouvrir ou fermer la vente ne change que cette maquette.</p>`;
  }

  function viewMatchPlan(m) {
    const set = soldSet(m);
    const bl = blockedSet();
    const zones = Object.entries(ZONES).map(([k, z]) => {
      const ids = SEAT_LIST.filter((s) => BLOCK_ZONE[s.block] === k);
      const n = ids.filter((s) => set.has(s.id)).length;
      const b = ids.filter((s) => bl.has(s.id)).length;
      return `<tr><td>${esc(z.label)}</td><td>${ids.length}</td><td>${n}</td><td>${b}</td><td>${ids.length - n - b}</td><td>${bar(n + b, ids.length)}</td></tr>`;
    }).join("");
    setTimeout(() => mountAdminPlan(m), 0);
    return `<a class="admin-back" href="#admin/matchs">← Retour aux matchs</a>
      <h2 class="admin-h">Plan · Béziers Angels vs ${esc(m.opponent)}</h2>
      <p class="muted small">${esc(m.competition)} · ${dateTxt(m)} · ${set.size} / ${CAPACITY} places réservées</p>
      <div class="admin-legend">
        <span><i class="admin-sw is-sold"></i>Réservé (${set.size})</span>
        <span><i class="admin-sw is-blocked"></i>Abonnement (${bl.size})</span>
        <span><i class="admin-sw"></i>Libre (${CAPACITY - set.size - bl.size})</span>
      </div>
      <div id="admin-plan" class="admin-plan"></div>
      <p id="admin-plan-tip" class="admin-plan-tip muted small" role="status">Passez le curseur sur un bloc ou un siège pour le détail. Glissez pour tourner, molette pour zoomer.</p>
      <h2 class="admin-h">Réservations par zone</h2>
      ${tableWrap(["Zone", "Places", "Réservées", "Abonnements", "Libres", "Remplissage"], zones)}`;
  }

  /* Plan 3D en lecture seule : les sièges réservés sont en rouge */
  function mountAdminPlan(m) {
    const el = document.getElementById("admin-plan");
    const tip = document.getElementById("admin-plan-tip");
    if (!el) return;
    if (!window.Plan3D) { el.innerHTML = `<p class="admin-plan-off">Plan 3D indisponible hors connexion.</p>`; return; }
    const set = soldSet(m);
    const bl = blockedSet();
    const tints = new Map([...bl].map((id) => [id, "blocked"]).concat([...set].map((id) => [id, "sold"])));
    const api = Plan3D.mount(el, {
      blocks: SEAT_BLOCKS,
      zones: ZONES,
      onPick: () => {},
      onFocus: () => {},
      onHover: (id, x, y, blockId) => {
        if (id) {
          const s = SEAT_BY_ID.get(id);
          const bl = SEAT_BLOCKS.find((b) => b.id === s.block);
          tip.textContent = `${bl ? bl.label : "Bloc " + s.block} · rang ${s.row}, siège ${s.num} · ${set.has(id) ? "réservé" : bl.has(id) ? "bloqué à l'année (abonnement)" : "libre"}`;
          return;
        }
        if (blockId) {
          const b = SEAT_BLOCKS.find((bb) => bb.id === blockId);
          const n = SEAT_LIST.filter((s) => s.block === blockId && set.has(s.id)).length;
          tip.textContent = `${b.label} · ${n} place(s) réservée(s) sur ${b.seats}`;
        }
      }
    });
    api.setTints(tints);
  }

  function viewPmr() {
    const rows = PMR.map((p) => {
      const m = MATCHES.find((x) => x.id === p.match);
      const actions = p.statut === "a-verifier"
        ? `<button type="button" class="admin-btn" data-admin="pmr:${p.id}:valide">Valider</button><button type="button" class="admin-btn is-danger" data-admin="pmr:${p.id}:refuse">Refuser</button>`
        : "";
      return `<tr><td>${p.id}</td><td>${esc(p.name)}</td><td>${m ? matchTxt(m) : ""}</td><td>${p.places}</td><td><span class="admin-pill ${PILL_PMR[p.statut]}">${PMR_STATUTS[p.statut]}</span></td><td><div class="admin-actions">${actions}</div></td></tr>`;
    }).join("");
    return `<h2 class="admin-h">Demandes de places PMR</h2>
      <p class="muted">Le club vérifie le justificatif, puis envoie les billets par email sous 48 h ouvrées.</p>
      ${tableWrap(["Référence", "Demandeur", "Match", "Places", "Statut", "Actions"], rows)}`;
  }

  /* ---------- Boutique : articles, stocks et commandes (fictifs) ---------- */
  const PRODS = SHOP_PRODUCTS.map((p) => ({ ...p, actif: true }));
  const prod = (pid) => PRODS.find((p) => p.id === pid);
  const STOCK = {}; // "article|coloris|taille" -> pièces en stock
  const VENDUS = {};
  PRODS.forEach((p, pi) => p.colours.forEach((c, ci) => p.sizes.forEach((t, ti) => {
    const k = p.id + "|" + c + "|" + t;
    STOCK[k] = (pi * 7 + ci * 5 + ti * 3) % 11;
    VENDUS[k] = (pi * 3 + ti * 2 + ci) % 9;
  })));
  const CMD_STATUTS = { "a-preparer": "À préparer", expediee: "Expédiée", retiree: "Retirée au club" };
  const PILL_CMD = { "a-preparer": "is-wait", expediee: "is-ok", retiree: "is-ok" };
  const ORDERS = [];
  for (let i = 0; i < 8; i++) {
    const p = PRODS[(i * 5) % PRODS.length];
    ORDERS.push({
      id: "CMD-" + (2601 + i), date: "2026-12-0" + (i + 1), client: "Client démo " + String(i + 1).padStart(2, "0"),
      items: [{ pid: p.id, colour: p.colours[0], size: p.sizes[i % p.sizes.length], qty: 1 + (i % 2) }],
      statut: ["a-preparer", "expediee", "a-preparer", "retiree"][i % 4]
    });
  }
  const variants = (p) => p.colours.flatMap((c) => p.sizes.map((t) => ({ c, t, k: p.id + "|" + c + "|" + t })));
  const lvl = (q) => (q === 0 ? "rupture" : q <= 3 ? "faible" : "ok");
  const LVL_PILL = { rupture: "is-bad", faible: "is-wait", ok: "is-ok" };
  const orderTotal = (o) => o.items.reduce((t, it) => t + prod(it.pid).price * it.qty, 0);
  const orderLines = (o) => o.items.map((it) => `${esc(prod(it.pid).name)} · ${esc(it.colour)} · ${it.size} × ${it.qty}`).join("<br>");
  const actifPill = (p) => `<span class="admin-pill ${p.actif ? "is-ok" : "is-bad"}">${p.actif ? "En ligne" : "Masqué"}</span>`;
  const prodThumb = (p) => `<img class="admin-thumb" src="${p.img}" alt="" loading="lazy">`;
  const totalStock = (p) => variants(p).reduce((t, v) => t + STOCK[v.k], 0);
  const totalVendus = (p) => variants(p).reduce((t, v) => t + VENDUS[v.k], 0);

  function viewBoutiqueAccueil() {
    const qs = PRODS.flatMap(variants).map((v) => STOCK[v.k]);
    const unites = qs.reduce((t, q) => t + q, 0);
    const ruptures = qs.filter((q) => q === 0).length;
    const faibles = qs.filter((q) => q > 0 && q <= 3).length;
    const aPreparer = ORDERS.filter((o) => o.statut === "a-preparer").length;
    const alertes = PRODS.flatMap((p) => variants(p).filter((v) => STOCK[v.k] <= 3).map((v) => ({ p, ...v })))
      .sort((a, b) => STOCK[a.k] - STOCK[b.k]);
    const alertRows = alertes.length
      ? alertes.map((a) => { const q = STOCK[a.k]; return `<tr>
          <td><div class="admin-namecell">${prodThumb(a.p)}<span>${esc(a.p.name)}</span></div></td>
          <td>${esc(a.c)}</td><td>${a.t}</td>
          <td><span class="admin-pill ${LVL_PILL[lvl(q)]}">${q}</span></td>
          <td><div class="admin-actions"><button type="button" class="admin-btn" data-admin="stock:${a.k}|10">+10 pièces</button></div></td></tr>`; }).join("")
      : `<tr><td colspan="5" class="muted">Aucune alerte de stock.</td></tr>`;
    const prodRows = PRODS.map((p) => `<tr>
        <td><div class="admin-namecell">${prodThumb(p)}<span>${esc(p.name)}</span></div></td>
        <td>${p.cat}</td><td>${eur(p.price)}</td><td>${actifPill(p)}</td>
        <td>${totalStock(p)}</td><td>${totalVendus(p)}</td>
        <td><div class="admin-actions"><a class="admin-btn" href="#admin/boutique/${p.id}">Gérer</a><button type="button" class="admin-btn" data-admin="produit:${p.id}">${p.actif ? "Masquer" : "Remettre en ligne"}</button></div></td></tr>`).join("");
    const cmdRows = ORDERS.map((o) => `<tr>
        <td>${o.id}<br><span class="muted small">${o.date}</span></td>
        <td>${esc(o.client)}</td><td>${orderLines(o)}</td><td>${eur(orderTotal(o))}</td>
        <td><span class="admin-pill ${PILL_CMD[o.statut]}">${CMD_STATUTS[o.statut]}</span></td>
        <td><div class="admin-actions">${o.statut === "a-preparer"
          ? `<button type="button" class="admin-btn" data-admin="cmd:${o.id}:expediee">Expédier</button><button type="button" class="admin-btn" data-admin="cmd:${o.id}:retiree">Retirée au club</button>`
          : ""}</div></td></tr>`).join("");
    return `<div class="admin-kpis">
        ${kpi("Articles en ligne", PRODS.filter((p) => p.actif).length, "sur " + PRODS.length)}
        ${kpi("Pièces en stock", unites, "toutes tailles et coloris")}
        ${kpi("Ruptures", ruptures, "tailles épuisées")}
        ${kpi("Stock faible", faibles, "3 pièces ou moins")}
        ${kpi("À préparer", aPreparer, "commandes en attente")}
      </div>
      <h2 class="admin-h">Alertes de stock</h2>
      ${tableWrap(["Article", "Coloris", "Taille", "Stock", "Réassort"], alertRows)}
      <h2 class="admin-h">Articles</h2>
      ${tableWrap(["Article", "Catégorie", "Prix", "Statut", "Stock", "Vendus", "Actions"], prodRows)}
      <h2 class="admin-h">Commandes</h2>
      ${tableWrap(["Commande", "Client", "Articles", "Total", "Statut", "Actions"], cmdRows)}
      <p class="muted small">Commandes et stocks fictifs. Les changements ne touchent pas la boutique publique et ne sont pas enregistrés.</p>`;
  }

  function viewProduit(p) {
    const groupes = p.colours.map((c) => {
      const cells = p.sizes.map((t) => {
        const k = p.id + "|" + c + "|" + t;
        const q = STOCK[k];
        return `<td><div class="admin-qty">
            <button type="button" class="admin-btn admin-step" data-admin="stock:${k}|-1" aria-label="Retirer une pièce, ${esc(c)} ${t}">−</button>
            <b class="admin-qty-n is-${lvl(q)}">${q}</b>
            <button type="button" class="admin-btn admin-step" data-admin="stock:${k}|1" aria-label="Ajouter une pièce, ${esc(c)} ${t}">+</button>
          </div><div class="muted small">${VENDUS[k]} vendue(s)</div></td>`;
      }).join("");
      return `<tr><th scope="row">${esc(c)}<div><button type="button" class="admin-btn" data-admin="stock:${p.id}|${esc(c)}|*|10">+10 partout</button></div></th>${cells}</tr>`;
    }).join("");
    const form = `<form id="admin-prod" class="admin-form" novalidate>
        <input type="hidden" name="pid" value="${p.id}">
        <label>Nom<input name="name" value="${esc(p.name)}"></label>
        <label>Prix (€)<input name="price" type="number" min="0" step="1" value="${p.price}"></label>
        <label>Statut<select name="statut"><option value="actif"${p.actif ? " selected" : ""}>En ligne</option><option value="masque"${p.actif ? "" : " selected"}>Masqué</option></select></label>
        <label class="admin-wide">Description<textarea name="desc" rows="3">${esc(p.desc)}</textarea></label>
        <button class="btn btn-accent btn-small" type="submit">Enregistrer</button>
      </form>`;
    return `<a class="admin-back" href="#admin/boutique">← Retour à la boutique</a>
      <div class="admin-prod-head">${prodThumb(p)}<div><h2 class="admin-h">${esc(p.name)}</h2><p class="muted small">${p.cat} · ${eur(p.price)} · ${actifPill(p)}</p></div></div>
      <h2 class="admin-h">Informations</h2>
      ${form}
      <h2 class="admin-h">Stock par taille et coloris</h2>
      <p class="muted small">Total : ${totalStock(p)} pièces, ${totalVendus(p)} vendues. Le stock passe en jaune à 3 pièces ou moins, en rouge à 0.</p>
      ${tableWrap(["Coloris", ...p.sizes], groupes)}`;
  }

  function viewBoutique() {
    const pid = location.hash.replace(/^#/, "").split("/")[2];
    const p = pid && prod(pid);
    return p ? viewProduit(p) : viewBoutiqueAccueil();
  }

  /* Actions boutique (clics) : renvoie false si l'action n'est pas celle de la boutique */
  function shopAction(act, id, extra) {
    if (act === "produit") {
      const p = prod(id);
      if (p) { p.actif = !p.actif; msg = `${p.name} : ${p.actif ? "remis en ligne" : "masqué"} (démo).`; }
      return true;
    }
    if (act === "stock") {
      const [pid, c, t, d] = id.split("|");
      const p = prod(pid);
      if (!p) return true;
      const delta = Number(d);
      (t === "*" ? p.sizes : [t]).forEach((s) => {
        const k = pid + "|" + c + "|" + s;
        STOCK[k] = Math.max(0, STOCK[k] + delta);
      });
      return true;
    }
    if (act === "cmd") {
      const o = ORDERS.find((x) => x.id === id);
      if (o) { o.statut = extra; msg = `${o.id} : ${CMD_STATUTS[extra].toLowerCase()} (démo).`; }
      return true;
    }
    return false;
  }

  /* Commandes passées sur le site : billets (places vendues), articles, PMR à vérifier */
  const PMR_LABEL = { "a-verifier": "À vérifier", valide: "Validée", refuse: "Refusée" };
  function viewCommandes() {
    const orders = readOrders().slice().reverse();
    const billets = orders.reduce((a, o) => a + (o.tickets || []).length, 0);
    const montant = orders.reduce((a, o) => a + (o.total || 0), 0);
    const aVerifier = orders.filter((o) => o.pmr && o.pmr.status === "a-verifier").length;
    const rows = orders.map((o) => {
      const places = (o.tickets || []).map((t) => `${esc((MATCHES.find((x) => x.id === t.matchId) || {}).opponent || "")} · ${esc(t.label)} rang ${t.row} siège ${t.num}`);
      const boutique = (o.items || []).reduce((a, i) => a + i.qty, 0);
      const pmr = o.pmr
        ? `<span class="admin-pill ${PILL_PMR[o.pmr.status]}">${PMR_LABEL[o.pmr.status]}</span>${o.pmr.status === "a-verifier" ? `<div class="admin-actions"><button type="button" class="admin-btn" data-admin="cmd-pmr:${o.ref}:valide">Valider</button><button type="button" class="admin-btn is-danger" data-admin="cmd-pmr:${o.ref}:refuse">Refuser</button></div>` : ""}`
        : "—";
      return `<tr><td>${esc(o.ref)}</td><td>${new Date(o.date).toLocaleDateString("fr-FR")}</td><td>${esc(o.buyer.prenom)} ${esc(o.buyer.nom)}<br><span class="muted small">${esc(o.buyer.email)}</span></td><td>${places.length ? places.join("<br>") : "—"}</td><td>${boutique ? boutique + " article(s)" : "—"}</td><td>${esc(o.paiement)}</td><td>${pmr}</td><td><b>${eur(o.total)}</b></td></tr>`;
    }).join("");
    return `<h2 class="admin-h">Commandes en ligne</h2>
      <p class="muted">Commandes passées depuis la billetterie et la boutique de cet appareil (démonstration). Les places commandées sont retirées de la vente.</p>
      <div class="admin-kpis">
        ${kpi("Commandes", orders.length, "passées sur le site")}
        ${kpi("Billets", billets, "places vendues en ligne")}
        ${kpi("Montant", eur(montant), "encaissé (fictif)")}
        ${kpi("PMR à vérifier", aVerifier, "justificatifs en attente")}
      </div>
      ${orders.length ? tableWrap(["Référence", "Date", "Acheteur", "Places", "Boutique", "Paiement", "PMR", "Total"], rows) : `<p class="empty">Aucune commande pour l'instant. Passez une commande depuis la billetterie pour la voir ici.</p>`}`;
  }

  const VIEWS = { tableau: viewTableau, abonnements: viewAbonnements, vip: viewVip, matchs: viewMatchs, pmr: viewPmr, commandes: viewCommandes, boutique: viewBoutique };

  function shell(sec, body) {
    return `<section class="band admin"><div class="wrap">
      <header class="page-head"><h1>Espace club</h1><p class="muted">Gestion de la billetterie</p></header>
      <div class="notice"><b>Maquette.</b> Données fictives. Cet espace n'est pas protégé : la version réelle demandera une connexion réservée au club. Rien n'est enregistré.</div>
      <nav class="admin-nav" aria-label="Sections de l'espace club">${SECTIONS.map(([k, l]) => `<a href="#admin/${k}"${k === sec ? ' aria-current="page"' : ""}>${l}</a>`).join("")}</nav>
      ${msg ? `<p class="admin-msg" role="status">${esc(msg)}</p>` : ""}
      ${body}
    </div></section>`;
  }

  function view(arg) {
    const sec = VIEWS[arg] ? arg : "tableau";
    syncBlocked();
    if (sec !== lastSec) { msg = ""; lastSec = sec; }
    // Quitter le plan d'un match : on libère le rendu 3D
    if (!location.hash.includes("/matchs/") && window.Plan3D && Plan3D.current()) Plan3D.current().dispose();
    return shell(sec, VIEWS[sec]());
  }

  function paint() {
    const y = window.scrollY;
    $app().innerHTML = view(currentSec());
    window.scrollTo({ top: y });
  }

  /* ---------- Événements ---------- */
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-admin]");
    if (!t) return;
    const [act, id, extra] = t.dataset.admin.split(":");
    if (act === "filtre") filter = id;
    else if (act === "paye") { const s = SUBS.find((x) => x.id === id); if (s) s.statut = "actif"; }
    else if (act === "retirer") {
      const i = SUBS.findIndex((x) => x.id === id);
      if (i >= 0) { SUBS.splice(i, 1); msg = `Abonnement ${id} retiré (démo).`; }
    }
    else if (act === "vente") vente[id] = !vente[id];
    else if (act === "pmr") { const p = PMR.find((x) => x.id === id); if (p) { p.statut = extra; msg = `Demande ${id} : ${PMR_STATUTS[extra].toLowerCase()} (démo).`; } }
    else if (act === "cmd-pmr") {
      const list = readOrders();
      const o = list.find((x) => x.ref === id);
      if (o && o.pmr) { o.pmr.status = extra; writeOrders(list); msg = `Justificatif PMR de ${id} : ${PMR_LABEL[extra].toLowerCase()} (démo).`; }
    }
    else if (act === "liberer") {
      const list = readBlocked();
      const b = list.find((x) => x.id === id);
      if (b) { writeBlocked(list.filter((x) => x.id !== id)); msg = `Places de ${b.name} libérées (démo).`; }
    }
    else if (act === "match-del") {
      const i = MATCHES.findIndex((x) => x.id === id);
      if (i >= 0 && vendues(MATCHES[i]) === 0) {
        msg = `Match contre ${MATCHES[i].opponent} supprimé (démo).`;
        MATCHES.splice(i, 1);
        delete vente[id];
        delete VENTES[id];
      }
    }
    else if (!shopAction(act, id, extra)) return;
    paint();
  });

  document.addEventListener("submit", (e) => {
    const f = e.target.closest("#admin-add");
    if (!f) return;
    e.preventDefault();
    const d = new FormData(f);
    const name = String(d.get("name") || "").trim();
    if (!name) { msg = "Indiquez le nom de l'abonné."; paint(); return; }
    const id = "AB-" + seq++;
    SUBS.push({ id, name, email: String(d.get("email") || "").trim(), formule: String(d.get("formule")), statut: String(d.get("statut")) });
    msg = `Abonnement ${id} ajouté (démo).`;
    paint();
  });

  document.addEventListener("submit", (e) => {
    const f = e.target.closest("#admin-prod");
    if (!f) return;
    e.preventDefault();
    const d = new FormData(f);
    const p = prod(String(d.get("pid")));
    if (!p) return;
    p.name = String(d.get("name") || "").trim() || p.name;
    p.price = Math.max(0, Math.round(Number(d.get("price")) || 0));
    p.actif = d.get("statut") === "actif";
    p.desc = String(d.get("desc") || "").trim();
    msg = `${p.name} : informations enregistrées (démo).`;
    paint();
  });

  document.addEventListener("submit", (e) => {
    const f = e.target.closest("#admin-match");
    if (!f) return;
    e.preventDefault();
    const d = new FormData(f);
    const opponent = String(d.get("opponent") || "").trim();
    const date = String(d.get("date") || "");
    const time = String(d.get("time") || "19:30");
    const competition = String(d.get("competition") || "Championnat");
    if (!opponent || !date) { msg = "Indiquez l'adversaire et la date du match."; paint(); return; }
    const slug = (x) => x.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
    const id = slug(competition) + "-" + date + "-" + slug(opponent);
    if (MATCHES.some((m) => m.id === id)) { msg = "Ce match existe déjà."; paint(); return; }
    MATCHES.push({ id, competition, date, time, opponent, status: "open" });
    MATCHES.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    vente[id] = true;
    VENTES[id] = 0;
    msg = `Match contre ${opponent} ajouté (démo).`;
    paint();
  });

  document.addEventListener("submit", (e) => {
    const f = e.target.closest("#admin-block");
    if (!f) return;
    e.preventDefault();
    const d = new FormData(f);
    const sub = SUBS.find((x) => x.id === String(d.get("sub")) && x.statut === "actif");
    const block = String(d.get("block") || "");
    const n = Math.max(1, Math.min(20, Math.round(Number(d.get("n")) || 1)));
    if (!sub || !SEAT_BLOCKS.some((b) => b.id === block)) { msg = "Choisissez un abonné actif et un bloc."; paint(); return; }
    const seats = pickContiguous(block, n);
    if (!seats) { msg = `Pas ${n} place(s) côte à côte libres dans le bloc ${block}.`; paint(); return; }
    const list = readBlocked();
    list.push({ id: "BLK-" + Date.now().toString(36), subId: sub.id, name: sub.name, formule: sub.formule, block, seats, saison: "2026-2027", jusquau: "2027-08-31" });
    writeBlocked(list);
    msg = `${n} place(s) bloquée(s) pour ${sub.name} dans le bloc ${block} (démo).`;
    paint();
  });

  window.NEWPAGES.pages.admin = (arg) => view(arg);
})();
