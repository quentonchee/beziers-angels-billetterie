/* Espace club : composants d'affichage réutilisables (HTML en chaînes, sans état). */
(function () {
  "use strict";

  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const eur = (n) => n.toLocaleString("fr-FR") + " €";
  const pct = (a, b) => Math.round((a / b) * 100);

  const PILL = {
    sub: { actif: "is-ok", attente: "is-wait", expire: "is-bad" },
    pmr: { "a-verifier": "is-wait", valide: "is-ok", refuse: "is-bad" },
    cmd: { "a-preparer": "is-wait", expediee: "is-ok", retiree: "is-ok" },
    lvl: { rupture: "is-bad", faible: "is-wait", ok: "is-ok" }
  };

  /* Bouton d'action : data-act porte l'action, data-id la cible, data-arg un paramètre optionnel */
  function btn(act, label, { id = "", arg = "", danger = false, cls = "", extra = "" } = {}) {
    const attrs = [`data-act="${act}"`, id !== "" ? `data-id="${esc(id)}"` : "", arg !== "" ? `data-arg="${esc(arg)}"` : "", extra]
      .filter(Boolean).join(" ");
    const classes = ["admin-btn", cls, danger ? "is-danger" : ""].filter(Boolean).join(" ");
    return `<button type="button" class="${classes}" ${attrs}>${label}</button>`;
  }
  const link = (href, label) => `<a class="admin-btn" href="${href}">${label}</a>`;
  const actions = (...parts) => `<div class="admin-actions">${parts.join("")}</div>`;

  const pill = (cls, label) => `<span class="admin-pill ${cls}">${label}</span>`;
  const pillSub = (statut, labels) => pill(PILL.sub[statut], labels[statut]);
  const pillMatch = (st) => {
    const [cls, label] = { complet: ["is-bad", "Complet"], ouverte: ["is-ok", "Vente ouverte"], fermee: ["is-wait", "Vente fermée"] }[st];
    return pill(cls, label);
  };
  const pillActif = (p) => pill(p.actif ? "is-ok" : "is-bad", p.actif ? "En ligne" : "Masqué");

  const bar = (a, b) => `<div class="admin-bar" role="img" aria-label="${a} sur ${b} places"><span style="width:${pct(a, b)}%"></span></div>`;
  const kpi = (label, value, sub) => `<div class="admin-kpi"><span>${label}</span><b>${value}</b><small>${sub}</small></div>`;
  const kpis = (...items) => `<div class="admin-kpis">${items.join("")}</div>`;
  const h2 = (text) => `<h2 class="admin-h">${text}</h2>`;
  const table = (heads, rows) => `<div class="admin-table-wrap"><table class="admin-table"><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>`;
  const empty = (cols, text) => `<tr><td colspan="${cols}" class="muted">${text}</td></tr>`;

  const dateTxt = (m) => new Date(m.date + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "short", day: "numeric", month: "short" }) + " · " + m.time.replace(":", "h");
  const matchTxt = (m) => `${esc(m.competition)} · Béziers Angels vs ${esc(m.opponent)}`;
  const thumb = (p) => `<img class="admin-thumb" src="${p.img}" alt="" loading="lazy">`;
  const filters = (current, options, act) => `<div class="admin-filters" role="group" aria-label="Filtrer">${options.map(([k, l]) => `<button type="button" class="admin-chip${current === k ? " is-on" : ""}" data-act="${act}" data-id="${k}" aria-pressed="${current === k}">${l}</button>`).join("")}</div>`;

  window.BAAdmin = window.BAAdmin || {};
  window.BAAdmin.ui = { esc, eur, btn, link, actions, pill, pillSub, pillMatch, pillActif, PILL, bar, kpi, kpis, h2, table, empty, dateTxt, matchTxt, thumb, filters };
})();
