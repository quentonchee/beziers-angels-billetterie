/* Espace club : routeur, menu, actions et formulaires.
   Route #admin/<section>[/<id>] — ex. #admin/matchs/cdf-2026-12-08, #admin/boutique/<pid>.
   Chaque bouton porte data-act (+ data-id, data-arg) ; chaque formulaire porte data-form.
   Les actions renvoient un message affiché en haut de la page. Rien n'est enregistré côté serveur. */
(function () {
  "use strict";
  if (!window.NEWPAGES || !window.BAAdmin || !window.BAAdmin.store) return;

  const { store, views, ui } = window.BAAdmin;
  const { esc } = ui;
  const { sel, act } = store;

  let msg = "";
  let lastSection = "";

  /* ---------- Route ---------- */
  function route() {
    const parts = location.hash.replace(/^#/, "").split("/");
    const known = views.SECTIONS.map((s) => s.key);
    return { section: known.includes(parts[1]) ? parts[1] : "tableau", id: parts[2] ? decodeURIComponent(parts[2]) : "" };
  }

  /* ---------- Coquille : en-tête, menu groupé, message, contenu ---------- */
  function menu(current) {
    const groups = [];
    views.SECTIONS.forEach((s) => {
      let g = groups.find((x) => x.label === s.group);
      if (!g) { g = { label: s.group, items: [] }; groups.push(g); }
      g.items.push(s);
    });
    return groups.map((g) => `<div class="admin-group">
        <p class="admin-group-h">${esc(g.label)}</p>
        ${g.items.map((s) => `<a href="#admin/${s.key}"${s.key === current ? ' aria-current="page"' : ""}>${esc(s.label)}</a>`).join("")}
      </div>`).join("");
  }

  function shell(r, body) {
    return `<section class="band admin"><div class="wrap">
      <header class="page-head"><h1>Espace club</h1><p class="muted">Gestion de la billetterie</p></header>
      <div class="notice"><b>Maquette.</b> Données fictives. Cet espace n'est pas protégé : la version réelle demandera une connexion réservée au club. Rien n'est enregistré.</div>
      <div class="admin-layout">
        <nav class="admin-nav" aria-label="Sections de l'espace club">${menu(r.section)}</nav>
        <div class="admin-main">
          ${msg ? `<p class="admin-msg" role="status">${esc(msg)}</p>` : ""}
          ${body}
        </div>
      </div>
    </div></section>`;
  }

  function page() {
    const r = route();
    store.syncBlocked();
    if (r.section !== lastSection) { msg = ""; lastSection = r.section; }
    // Quitter le plan d'un match : on libère le rendu 3D
    const onPlan = r.section === "matchs" && r.id;
    if (!onPlan && window.Plan3D && Plan3D.current()) Plan3D.current().dispose();
    return shell(r, views.render(r.section, r));
  }

  /* ---------- Plan 3D (lecture seule) d'un match : sièges réservés en rouge, abonnements en violet ---------- */
  function mountPlan() {
    const el = document.getElementById("admin-plan");
    if (!el) return;
    if (!window.Plan3D) { el.innerHTML = `<p class="admin-plan-off">Plan 3D indisponible hors connexion.</p>`; return; }
    const m = MATCHES.find((x) => x.id === el.dataset.match);
    if (!m) return;
    const tip = document.getElementById("admin-plan-tip");
    const set = sel.soldSet(m);
    const bl = sel.blockedSet();
    const tints = new Map([...bl].map((id) => [id, "blocked"]).concat([...set].map((id) => [id, "sold"])));
    const api = Plan3D.mount(el, {
      blocks: SEAT_BLOCKS,
      zones: ZONES,
      onPick: () => {},
      onFocus: () => {},
      onHover: (id, x, y, blockId) => {
        if (!tip) return;
        if (id) {
          const s = store.C.SEAT_BY_ID.get(id);
          const b = SEAT_BLOCKS.find((x2) => x2.id === s.block);
          const etat = set.has(id) ? "réservé" : bl.has(id) ? "bloqué à l'année (abonnement)" : "libre";
          tip.textContent = `${b ? b.label : "Bloc " + s.block} · rang ${s.row}, siège ${s.num} · ${etat}`;
          return;
        }
        if (blockId) {
          const b = SEAT_BLOCKS.find((x2) => x2.id === blockId);
          const n = SEAT_LIST.filter((s) => s.block === blockId && set.has(s.id)).length;
          tip.textContent = `${b.label} · ${n} place(s) réservée(s) sur ${b.seats}`;
        }
      }
    });
    api.setTints(tints);
  }

  /* ---------- Actions (data-act) : clé -> fonction qui reçoit {id, arg} et renvoie un message ou null ---------- */
  const ACTIONS = {
    "filtre-abonnes": (d) => { views.setSubFilter(d.id); return null; },
    paye: (d) => act.paye(d.id),
    retirer: (d) => act.retirer(d.id),
    liberer: (d) => act.liberer(d.id),
    vente: (d) => act.basculerVente(d.id),
    "match-supprimer": (d) => act.supprimerMatch(d.id),
    pmr: (d) => act.pmr(d.id, d.arg),
    "pmr-en-ligne": (d) => act.pmrEnLigne(d.id, d.arg),
    produit: (d) => act.produit(d.id),
    // arg = "coloris|taille|delta" ; taille "*" = toutes les tailles
    stock: (d) => { const [colour, size, delta] = d.arg.split("|"); return act.stock(d.id, colour, size, Number(delta)); },
    commande: (d) => act.commande(d.id, d.arg)
  };

  /* ---------- Formulaires (data-form) ---------- */
  const s = (x) => String(x || "").trim();
  const FORMS = {
    ajouterAbonne: (d) => act.ajouterAbonne({ name: s(d.name), email: s(d.email), formule: d.formule, statut: d.statut }),
    bloquer: (d) => act.bloquer({ subId: d.subId, block: d.block, n: d.n }),
    ajouterMatch: (d) => act.ajouterMatch({ competition: d.competition || "Championnat", opponent: s(d.opponent), date: d.date || "", time: d.time || "19:30" }),
    majProduit: (d, f) => act.majProduit(f.dataset.id, { name: s(d.name), price: d.price, actif: d.actif === "true", desc: s(d.desc) })
  };

  function run(fn) {
    const result = fn();
    if (typeof result === "string") msg = result;
    paint();
  }

  function paint() {
    const y = window.scrollY;
    document.getElementById("app").innerHTML = page();
    window.scrollTo({ top: y });
    mountPlan();
  }

  /* ---------- Événements (délégation unique) ---------- */
  document.addEventListener("click", (e) => {
    const b = e.target.closest("#app .admin [data-act]");
    if (!b) return;
    const fn = ACTIONS[b.dataset.act];
    if (!fn) return;
    run(() => fn({ id: b.dataset.id || "", arg: b.dataset.arg || "" }));
  });

  document.addEventListener("submit", (e) => {
    const f = e.target.closest("#app .admin form[data-form]");
    if (!f) return;
    e.preventDefault();
    const fn = FORMS[f.dataset.form];
    if (!fn) return;
    const data = Object.fromEntries(new FormData(f));
    run(() => fn(data, f));
  });

  /* ---------- Page ---------- */
  /* Exposé pour les modules complémentaires (js/admin/content.js) */
  window.BAAdmin.router = { ACTIONS, FORMS, paint };

  window.NEWPAGES.pages.admin = () => {
    const html = page();
    setTimeout(mountPlan, 0);
    return html;
  };
})();
