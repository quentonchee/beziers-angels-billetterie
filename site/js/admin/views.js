/* Espace club : vues. Chaque section rend du HTML à partir du store ; aucune ne modifie l'état directement.
   Les actions passent par data-act (boutons) et data-form (formulaires), traités par js/admin/router.js. */
(function () {
  "use strict";
  const { store, ui } = window.BAAdmin;
  const { C, state, sel } = store;
  const { esc, eur, btn, link, actions, pill, pillSub, pillMatch, pillActif, PILL, bar, kpi, kpis, h2, table, empty, dateTxt, matchTxt, thumb, filters } = ui;

  /* Sections de l'espace club. group : regroupement dans le menu. */
  const SECTIONS = [
    { key: "tableau", label: "Tableau de bord", group: "Vue d'ensemble" },
    { key: "matchs", label: "Matchs et ventes", group: "Billetterie" },
    { key: "abonnements", label: "Abonnements annuels", group: "Billetterie" },
    { key: "vip", label: "Abonnements VIP", group: "Billetterie" },
    { key: "pmr", label: "Demandes PMR", group: "Billetterie" },
    { key: "commandes", label: "Commandes en ligne", group: "Billetterie" },
    { key: "boutique", label: "Boutique et stocks", group: "Boutique" }
  ];

  const filtresAbonnes = [["tous", "Tous"], ["actif", "Actifs"], ["attente", "En attente"], ["expire", "Expirés"]];
  let subFilter = "tous";
  const setSubFilter = (f) => { subFilter = f; };
  const getSubFilter = () => subFilter;

  /* ---------- Briques partagées ---------- */

  function subRows(list) {
    if (!list.length) return empty(5, "Aucun abonné dans ce filtre.");
    return list.map((s) => `<tr>
        <td>${s.id}</td>
        <td>${esc(s.name)}<br><span class="muted small">${esc(s.email)}</span></td>
        <td>${esc(C.FORMULES[s.formule].label)}</td>
        <td>${pillSub(s.statut, C.STATUTS)}</td>
        <td>${actions(
          s.statut !== "actif" ? btn("paye", s.statut === "attente" ? "Marquer payé" : "Réactiver", { id: s.id }) : "",
          btn("retirer", "Retirer", { id: s.id, danger: true })
        )}</td>
      </tr>`).join("");
  }

  function subForm(defaultStatut) {
    const formules = C.FORMULE_KEYS.map((k) => `<option value="${k}">${esc(C.FORMULES[k].label)}</option>`).join("");
    const statuts = Object.keys(C.STATUTS).map((k) => `<option value="${k}"${k === defaultStatut ? " selected" : ""}>${C.STATUTS[k]}</option>`).join("");
    return `<form class="admin-form" data-form="ajouterAbonne" novalidate>
        <label>Nom<input name="name" placeholder="Prénom Nom"></label>
        <label>Email<input name="email" type="email" placeholder="adresse@exemple.fr"></label>
        <label>Formule<select name="formule">${formules}</select></label>
        <label>Statut<select name="statut">${statuts}</select></label>
        <button class="btn btn-accent btn-small" type="submit">Ajouter</button>
      </form>`;
  }

  /* Places bloquées à l'année : partagées par les sections abonnements et VIP */
  function blockPanel() {
    const actifs = sel.abonnesActifs();
    const entries = sel.readBlocked();
    const subOpts = actifs.map((s) => `<option value="${s.id}">${esc(s.name)} · ${esc(C.FORMULES[s.formule].label)}</option>`).join("");
    const blockOpts = SEAT_BLOCKS.map((b) => `<option value="${b.id}">${esc(b.label)} · ${b.seats} places · ${esc(ZONES[b.zone].label)}</option>`).join("");
    const rows = entries.length ? entries.map((b) => {
      const first = C.SEAT_BY_ID.get(b.seats[0]), last = C.SEAT_BY_ID.get(b.seats[b.seats.length - 1]);
      return `<tr>
        <td>${esc(b.name)}<br><span class="muted small">${esc(C.FORMULES[b.formule] ? C.FORMULES[b.formule].label : "")}</span></td>
        <td>${esc((SEAT_BLOCKS.find((x) => x.id === b.block) || { label: b.block }).label)}</td>
        <td>${b.seats.length} place(s) · rang ${first.row}, sièges ${first.num} à ${last.num}</td>
        <td>${b.saison}<br><span class="muted small">jusqu'au ${b.jusquau}</span></td>
        <td>${actions(btn("liberer", "Libérer", { id: b.id, danger: true }))}</td></tr>`;
    }).join("") : empty(5, "Aucune place bloquée.");
    return `${h2("Places bloquées à l'année")}
      <p class="muted">Un abonné réserve des places pour la saison 2026-2027. Ces places ne se vendent plus à la billetterie, pour aucun match.</p>
      ${actifs.length ? `<form class="admin-form" data-form="bloquer" novalidate>
        <label>Abonné<select name="subId">${subOpts}</select></label>
        <label>Bloc<select name="block">${blockOpts}</select></label>
        <label>Nombre de places<input name="n" type="number" min="1" max="20" value="2"></label>
        <button class="btn btn-accent btn-small" type="submit">Bloquer</button>
      </form>` : `<p class="muted">Aucun abonné actif.</p>`}
      ${table(["Abonné", "Bloc", "Places", "Saison", "Action"], rows)}`;
  }

  /* ---------- Vues ---------- */

  function vueTableau() {
    const annuels = sel.annuelsSubs(sel.abonnesActifs()).length;
    const vips = sel.vipSubs(sel.abonnesActifs()).length;
    const attente = state.subs.filter((s) => s.statut === "attente").length;
    const pmrAttente = state.pmr.filter((p) => p.statut === "a-verifier").length;
    const rows = MATCHES.map((m) => `<tr><td>${dateTxt(m)}</td><td>${matchTxt(m)}</td><td>${sel.vendues(m)} / ${C.CAPACITY}</td><td>${bar(sel.vendues(m), C.CAPACITY)}</td><td>${pillMatch(sel.statutMatch(m))}</td></tr>`).join("");
    return `${kpis(
        kpi("Abonnés annuels actifs", annuels, "hors VIP"),
        kpi("Membres VIP actifs", vips, "tribune et Business Club"),
        kpi("Paiements en attente", attente, "à relancer"),
        kpi("Demandes PMR", pmrAttente, "justificatifs à vérifier")
      )}
      ${h2("Remplissage des matchs")}
      ${table(["Date", "Match", "Billets vendus", "Remplissage", "Vente"], rows)}`;
  }

  function vueAbonnements() {
    const list = sel.annuelsSubs(state.subs).filter((s) => getSubFilter() === "tous" || s.statut === getSubFilter());
    const formules = C.FORMULE_KEYS.filter((k) => !C.FORMULES[k].vip)
      .map((k) => `<tr><td>${esc(C.FORMULES[k].label)}</td><td>${eur(C.FORMULES[k].price)}</td><td>${esc(C.FORMULES[k].desc)}</td></tr>`).join("");
    return `${h2("Formules annuelles")}
      ${table(["Formule", "Tarif", "Description"], formules)}
      ${h2("Abonnés")}
      ${filters(getSubFilter(), filtresAbonnes, "filtre-abonnes")}
      ${table(["Référence", "Nom", "Formule", "Statut", "Actions"], subRows(list))}
      ${blockPanel()}
      ${h2("Ajouter un abonnement")}
      ${subForm("attente")}`;
  }

  function vueVip() {
    const vipKeys = C.FORMULE_KEYS.filter((k) => C.FORMULES[k].vip);
    const cartes = vipKeys.map((k) => {
      const f = C.FORMULES[k];
      const membres = state.subs.filter((s) => s.formule === k && s.statut === "actif").length;
      return `<article class="admin-card"><h3>${esc(f.label)}</h3><p class="admin-price">${eur(f.price)} <span class="muted small">/ saison</span></p><p>${esc(f.desc)}</p><p class="small muted">Quota : ${f.quota} places par match · ${membres} membre(s) actif(s)</p></article>`;
    }).join("");
    const quota = vipKeys.reduce((t, k) => t + C.FORMULES[k].quota, 0);
    const vipActifs = sel.vipSubs(sel.abonnesActifs()).length;
    const rows = MATCHES.map((m) => `<tr><td>${dateTxt(m)}</td><td>${matchTxt(m)}</td><td>${vipActifs} / ${quota}</td><td>${bar(vipActifs, quota)}</td></tr>`).join("");
    return `${h2("Formules VIP")}
      <div class="admin-cards">${cartes}</div>
      ${h2("Places VIP par match")}
      ${table(["Date", "Match", "Places prises", "Remplissage"], rows)}
      ${h2("Membres VIP")}
      ${table(["Référence", "Nom", "Formule", "Statut", "Actions"], subRows(sel.vipSubs(state.subs)))}
      ${blockPanel()}
      ${h2("Ajouter un membre VIP")}
      ${subForm("actif")}`;
  }

  function vueMatchs(route) {
    if (route.id) {
      const m = MATCHES.find((x) => x.id === route.id);
      if (m) return vueMatchPlan(m);
    }
    const rows = MATCHES.map((m) => {
      const st = sel.statutMatch(m);
      const v = sel.vendues(m);
      const venteBtn = st === "complet" ? "" : btn("vente", state.vente[m.id] ? "Fermer la vente" : "Ouvrir la vente", { id: m.id });
      const del = v === 0 ? btn("match-supprimer", "Supprimer", { id: m.id, danger: true }) : "";
      return `<tr><td>${dateTxt(m)}</td><td>${matchTxt(m)}</td><td>${v} / ${C.CAPACITY}<div>${bar(v, C.CAPACITY)}</div></td><td>${pillMatch(st)}</td>
        <td>${actions(link("#admin/matchs/" + m.id, "Plan"), venteBtn, del)}</td></tr>`;
    }).join("");
    return `${h2("Ajouter un match à domicile")}
      <form class="admin-form" data-form="ajouterMatch" novalidate>
        <label>Compétition<select name="competition"><option>Championnat</option><option>Coupe de France</option><option>Autre</option></select></label>
        <label>Adversaire<input name="opponent" placeholder="Nom de l'équipe"></label>
        <label>Date<input name="date" type="date"></label>
        <label>Heure<input name="time" type="time" value="19:30"></label>
        <button class="btn btn-accent btn-small" type="submit">Ajouter le match</button>
      </form>
      ${h2("Matchs à domicile")}
      ${table(["Date", "Match", "Places réservées", "Vente", "Actions"], rows)}
      <p class="muted small">Un match ajouté ici apparaît aussi sur l'accueil et la billetterie, tant que la page reste ouverte. Ouvrir ou fermer la vente ne change que cette maquette.</p>`;
  }

  function vueMatchPlan(m) {
    const set = sel.soldSet(m);
    const bl = sel.blockedSet();
    const zones = Object.entries(ZONES).map(([k, z]) => {
      const ids = SEAT_LIST.filter((s) => C.BLOCK_ZONE[s.block] === k);
      const n = ids.filter((s) => set.has(s.id)).length;
      const b = ids.filter((s) => bl.has(s.id)).length;
      return `<tr><td>${esc(z.label)}</td><td>${ids.length}</td><td>${n}</td><td>${b}</td><td>${ids.length - n - b}</td><td>${bar(n + b, ids.length)}</td></tr>`;
    }).join("");
    return `<a class="admin-back" href="#admin/matchs">← Retour aux matchs</a>
      ${h2("Plan · Béziers Angels vs " + esc(m.opponent))}
      <p class="muted small">${esc(m.competition)} · ${dateTxt(m)} · ${set.size} / ${C.CAPACITY} places réservées</p>
      <div class="admin-legend">
        <span><i class="admin-sw is-sold"></i>Réservé (${set.size})</span>
        <span><i class="admin-sw is-blocked"></i>Abonnement (${bl.size})</span>
        <span><i class="admin-sw"></i>Libre (${C.CAPACITY - set.size - bl.size})</span>
      </div>
      <div id="admin-plan" class="admin-plan" data-match="${esc(m.id)}"></div>
      <p id="admin-plan-tip" class="admin-plan-tip muted small" role="status">Passez le curseur sur un bloc ou un siège pour le détail. Glissez pour tourner, molette pour zoomer.</p>
      ${h2("Réservations par zone")}
      ${table(["Zone", "Places", "Réservées", "Abonnements", "Libres", "Remplissage"], zones)}`;
  }

  function vuePmr() {
    const rows = state.pmr.map((p) => {
      const m = MATCHES.find((x) => x.id === p.match);
      const acts = p.statut === "a-verifier"
        ? [btn("pmr", "Valider", { id: p.id, arg: "valide" }), btn("pmr", "Refuser", { id: p.id, arg: "refuse", danger: true })]
        : [];
      return `<tr><td>${p.id}</td><td>${esc(p.name)}</td><td>${m ? matchTxt(m) : ""}</td><td>${p.places}</td><td>${pill(PILL.pmr[p.statut], C.PMR_STATUTS[p.statut])}</td><td>${actions(...acts)}</td></tr>`;
    }).join("");
    return `${h2("Demandes de places PMR")}
      <p class="muted">Le club vérifie le justificatif, puis envoie les billets par email sous 48 h ouvrées.</p>
      ${table(["Référence", "Demandeur", "Match", "Places", "Statut", "Actions"], rows)}`;
  }

  function vueCommandes() {
    const orders = sel.readOrders().slice().reverse();
    const billets = orders.reduce((a, o) => a + (o.tickets || []).length, 0);
    const montant = orders.reduce((a, o) => a + (o.total || 0), 0);
    const aVerifier = orders.filter((o) => o.pmr && o.pmr.status === "a-verifier").length;
    const rows = orders.map((o) => {
      const places = (o.tickets || []).map((t) => `${esc((MATCHES.find((x) => x.id === t.matchId) || {}).opponent || "")} · ${esc(t.label)} rang ${t.row} siège ${t.num}`);
      const boutique = (o.items || []).reduce((a, i) => a + i.qty, 0);
      const pmr = o.pmr
        ? pill(PILL.pmr[o.pmr.status], C.PMR_STATUTS[o.pmr.status]) + (o.pmr.status === "a-verifier"
          ? actions(btn("pmr-en-ligne", "Valider", { id: o.ref, arg: "valide" }), btn("pmr-en-ligne", "Refuser", { id: o.ref, arg: "refuse", danger: true }))
          : "")
        : "—";
      return `<tr><td>${esc(o.ref)}</td><td>${new Date(o.date).toLocaleDateString("fr-FR")}</td><td>${esc(o.buyer.prenom)} ${esc(o.buyer.nom)}<br><span class="muted small">${esc(o.buyer.email)}</span></td><td>${places.length ? places.join("<br>") : "—"}</td><td>${boutique ? boutique + " article(s)" : "—"}</td><td>${esc(o.paiement)}</td><td>${pmr}</td><td><b>${eur(o.total)}</b></td></tr>`;
    }).join("");
    return `${h2("Commandes en ligne")}
      <p class="muted">Commandes passées depuis la billetterie et la boutique de cet appareil (démonstration). Les places commandées sont retirées de la vente.</p>
      ${kpis(
        kpi("Commandes", orders.length, "passées sur le site"),
        kpi("Billets", billets, "places vendues en ligne"),
        kpi("Montant", eur(montant), "encaissé (fictif)"),
        kpi("PMR à vérifier", aVerifier, "justificatifs en attente")
      )}
      ${orders.length ? table(["Référence", "Date", "Acheteur", "Places", "Boutique", "Paiement", "PMR", "Total"], rows) : `<p class="empty">Aucune commande pour l'instant. Passez une commande depuis la billetterie pour la voir ici.</p>`}`;
  }

  /* Boutique : tableau de bord des stocks */
  function vueBoutiqueAccueil() {
    const qs = state.produits.flatMap(sel.variants).map((v) => state.stock[v.k]);
    const unites = qs.reduce((t, q) => t + q, 0);
    const ruptures = qs.filter((q) => q === 0).length;
    const faibles = qs.filter((q) => q > 0 && q <= 3).length;
    const aPreparer = state.commandesBoutique.filter((o) => o.statut === "a-preparer").length;
    const alertRows = sel.alertes().length
      ? sel.alertes().map((a) => { const q = state.stock[a.k]; return `<tr>
          <td><div class="admin-namecell">${thumb(a.p)}<span>${esc(a.p.name)}</span></div></td>
          <td>${esc(a.c)}</td><td>${a.t}</td>
          <td>${pill(PILL.lvl[sel.lvl(q)], q)}</td>
          <td>${actions(btn("stock", "+10 pièces", { id: a.p.id, arg: a.c + "|" + a.t + "|10" }))}</td></tr>`; }).join("")
      : empty(5, "Aucune alerte de stock.");
    const prodRows = state.produits.map((p) => `<tr>
        <td><div class="admin-namecell">${thumb(p)}<span>${esc(p.name)}</span></div></td>
        <td>${p.cat}</td><td>${eur(p.price)}</td><td>${pillActif(p)}</td>
        <td>${sel.totalStock(p)}</td><td>${sel.totalVendus(p)}</td>
        <td>${actions(link("#admin/boutique/" + p.id, "Gérer"), btn("produit", p.actif ? "Masquer" : "Remettre en ligne", { id: p.id }))}</td></tr>`).join("");
    const cmdRows = state.commandesBoutique.map((o) => `<tr>
        <td>${o.id}<br><span class="muted small">${o.date}</span></td>
        <td>${esc(o.client)}</td>
        <td>${o.items.map((it) => `${esc(sel.prod(it.pid).name)} · ${esc(it.colour)} · ${it.size} × ${it.qty}`).join("<br>")}</td>
        <td>${eur(sel.orderTotal(o))}</td>
        <td>${pill(PILL.cmd[o.statut], C.CMD_STATUTS[o.statut])}</td>
        <td>${actions(...(o.statut === "a-preparer"
          ? [btn("commande", "Expédier", { id: o.id, arg: "expediee" }), btn("commande", "Retirée au club", { id: o.id, arg: "retiree" })]
          : []))}</td></tr>`).join("");
    return `${kpis(
        kpi("Articles en ligne", state.produits.filter((p) => p.actif).length, "sur " + state.produits.length),
        kpi("Pièces en stock", unites, "toutes tailles et coloris"),
        kpi("Ruptures", ruptures, "tailles épuisées"),
        kpi("Stock faible", faibles, "3 pièces ou moins"),
        kpi("À préparer", aPreparer, "commandes en attente")
      )}
      ${h2("Alertes de stock")}
      ${table(["Article", "Coloris", "Taille", "Stock", "Réassort"], alertRows)}
      ${h2("Articles")}
      ${table(["Article", "Catégorie", "Prix", "Statut", "Stock", "Vendus", "Actions"], prodRows)}
      ${h2("Commandes")}
      ${table(["Commande", "Client", "Articles", "Total", "Statut", "Actions"], cmdRows)}
      <p class="muted small">Commandes et stocks fictifs. Les changements ne touchent pas la boutique publique et ne sont pas enregistrés.</p>`;
  }

  /* Boutique : fiche d'un article, infos et stock par taille */
  function vueProduit(p) {
    const groupes = p.colours.map((c) => {
      const cells = p.sizes.map((t) => {
        const k = p.id + "|" + c + "|" + t;
        const q = state.stock[k];
        return `<td><div class="admin-qty">
            ${btn("stock", "−", { id: p.id, arg: c + "|" + t + "|-1", cls: "admin-step", extra: `aria-label="Retirer une pièce, ${esc(c)} ${t}"` })}
            <b class="admin-qty-n is-${sel.lvl(q)}">${q}</b>
            ${btn("stock", "+", { id: p.id, arg: c + "|" + t + "|1", cls: "admin-step", extra: `aria-label="Ajouter une pièce, ${esc(c)} ${t}"` })}
          </div><div class="muted small">${state.vendus[k]} vendue(s)</div></td>`;
      }).join("");
      return `<tr><th scope="row">${esc(c)}<div>${btn("stock", "+10 partout", { id: p.id, arg: c + "|*|10" })}</div></th>${cells}</tr>`;
    }).join("");
    const form = `<form class="admin-form" data-form="majProduit" data-id="${p.id}" novalidate>
        <label>Nom<input name="name" value="${esc(p.name)}"></label>
        <label>Prix (€)<input name="price" type="number" min="0" step="1" value="${p.price}"></label>
        <label>Statut<select name="actif"><option value="true"${p.actif ? " selected" : ""}>En ligne</option><option value="false"${p.actif ? "" : " selected"}>Masqué</option></select></label>
        <label class="admin-wide">Description<textarea name="desc" rows="3">${esc(p.desc)}</textarea></label>
        <button class="btn btn-accent btn-small" type="submit">Enregistrer</button>
      </form>`;
    return `<a class="admin-back" href="#admin/boutique">← Retour à la boutique</a>
      <div class="admin-prod-head">${thumb(p)}<div>${h2(esc(p.name))}<p class="muted small">${p.cat} · ${eur(p.price)} · ${pillActif(p)}</p></div></div>
      ${h2("Informations")}
      ${form}
      ${h2("Stock par taille et coloris")}
      <p class="muted small">Total : ${sel.totalStock(p)} pièces, ${sel.totalVendus(p)} vendues. Le stock passe en jaune à 3 pièces ou moins, en rouge à 0.</p>
      ${table(["Coloris", ...p.sizes], groupes)}`;
  }

  /* ---------- Registre : section -> rendu ---------- */
  const RENDER = {
    tableau: () => vueTableau(),
    abonnements: () => vueAbonnements(),
    vip: () => vueVip(),
    matchs: (route) => vueMatchs(route),
    pmr: () => vuePmr(),
    commandes: () => vueCommandes(),
    boutique: (route) => {
      const p = route.id && sel.prod(route.id);
      return p ? vueProduit(p) : vueBoutiqueAccueil();
    }
  };

  window.BAAdmin.views = {
    SECTIONS,
    render: (key, route) => RENDER[key](route),
    /* Modules complémentaires (ex. contenus) : ajoutent des sections au menu et des vues */
    extend: (sections, renders) => { SECTIONS.push(...sections); Object.assign(RENDER, renders); },
    setSubFilter
  };
})();
