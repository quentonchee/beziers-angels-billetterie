/* Espace club : contenus (actualités, pages du site, partenaires) et communication (newsletter, messages).
   S'appuie sur BA_CMS (js/cms.js) : les modifications apparaissent sur le site public de ce navigateur.
   Enregistré dans le routeur et les vues de l'espace club par window.BAAdmin.views.extend et window.BAAdmin.router. */
(function () {
  "use strict";
  if (!window.BAAdmin || !window.BAAdmin.views || !window.BAAdmin.router || !window.BA_CMS) return;

  const { ui, views, router } = window.BAAdmin;
  const { esc, btn, link, actions, pill, kpi, kpis, h2, table, empty, filters } = ui;
  const C = window.BA_CMS;

  /* Adresse publique de chaque page éditable */
  const PUBLIC = {
    "club-supporters": "#club-supporters", "devenir-partenaire": "#devenir-partenaire", presse: "#presse",
    cgv: "#cgv", mentions: "#mentions", historique: "#club-historique", organigramme: "#club-organigramme"
  };

  const dateFr = (iso) => new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" });
  const extrait = (s, n = 110) => { const t = String(s || "").replace(/\s+/g, " ").trim(); return esc(t.length > n ? t.slice(0, n) + "…" : t); };
  const back = (href, label) => `<a class="admin-back" href="${href}">← ${label}</a>`;

  /* ---------- Sections ---------- */
  const SECTIONS = [
    { key: "actualites", label: "Actualités", group: "Contenus" },
    { key: "pages", label: "Pages du site", group: "Contenus" },
    { key: "partenaires", label: "Partenaires", group: "Contenus" },
    { key: "newsletter", label: "Newsletter", group: "Communication" },
    { key: "messages", label: "Messages", group: "Communication" }
  ];

  /* ---------- Actualités ---------- */
  function formNews(n) {
    const v = n || { id: "", title: "", date: new Date().toISOString().slice(0, 10), status: "publie", body: "" };
    return `${back("#admin/actualites", "Retour aux actualités")}
      ${h2(n ? "Modifier l'actualité" : "Nouvelle actualité")}
      <form class="admin-form" data-form="news-save" novalidate>
        <input type="hidden" name="id" value="${esc(v.id)}">
        <label>Titre<input name="title" required value="${esc(v.title)}"></label>
        <label>Date<input name="date" type="date" value="${esc(v.date)}"></label>
        <label>Statut<select name="status">
          <option value="publie"${v.status === "publie" ? " selected" : ""}>Publiée</option>
          <option value="brouillon"${v.status === "brouillon" ? " selected" : ""}>Brouillon</option>
        </select></label>
        <label class="admin-wide">Texte<textarea name="body" rows="14">${esc(v.body)}</textarea></label>
        <p class="admin-wide muted small">Une ligne vide sépare les paragraphes. Préfixes : « ## » sous-titre, « ### » petit titre, « - » élément de liste.</p>
        <div class="admin-wide"><button class="btn btn-accent btn-small" type="submit">Enregistrer</button>
        ${n && n.status === "publie" ? ` <a class="admin-btn" href="#actu/${esc(n.id)}">Voir sur le site</a>` : ""}</div>
      </form>`;
  }

  function vueActualites(route) {
    if (route.id === "new") return formNews(null);
    const existing = route.id ? C.newsById(route.id) : null;
    if (existing) return formNews(existing);
    const all = C.newsAll();
    const publiees = all.filter((n) => n.status === "publie").length;
    const rows = all.map((n) => `<tr>
        <td>${dateFr(n.date)}</td>
        <td>${esc(n.title)}</td>
        <td>${n.status === "publie" ? pill("is-ok", "Publiée") : pill("is-wait", "Brouillon")}</td>
        <td>${actions(
          link("#admin/actualites/" + n.id, "Modifier"),
          btn("news-toggle", n.status === "publie" ? "Dépublier" : "Publier", { id: n.id }),
          btn("news-delete", "Supprimer", { id: n.id, danger: true })
        )}</td></tr>`).join("");
    return `${kpis(
        kpi("Actualités", all.length, "au total"),
        kpi("Publiées", publiees, "visibles sur le site"),
        kpi("Brouillons", all.length - publiees, "non visibles")
      )}
      ${actions(link("#admin/actualites/new", "+ Nouvelle actualité"))}
      ${h2("Liste des actualités")}
      ${table(["Date", "Titre", "Statut", "Actions"], rows || empty(4, "Aucune actualité."))}`;
  }

  /* ---------- Pages du site ---------- */
  function formPage(key) {
    const p = C.pageEdit(key);
    return `${back("#admin/pages", "Retour aux pages")}
      ${h2("Modifier : " + esc(p.title))}
      <form class="admin-form" data-form="page-save" data-id="${esc(key)}" novalidate>
        <label class="admin-wide">Titre de la page<input name="title" value="${esc(p.title)}"></label>
        <label class="admin-wide">Texte<textarea name="body" rows="16">${esc(p.body)}</textarea></label>
        <p class="admin-wide muted small">Une ligne vide sépare les paragraphes. Préfixes : « ## » sous-titre, « ### » petit titre, « - » élément de liste.</p>
        <div class="admin-wide"><button class="btn btn-accent btn-small" type="submit">Enregistrer</button>
        ${PUBLIC[key] ? ` <a class="admin-btn" href="${PUBLIC[key]}">Voir la page</a>` : ""}
        ${p.custom ? ` ${btn("page-reset", "Revenir au texte d'origine", { id: key, danger: true })}` : ""}</div>
      </form>`;
  }

  function vuePages(route) {
    if (route.id && C.pageKeys().includes(route.id)) return formPage(route.id);
    const rows = C.pageKeys().map((k) => {
      const p = C.pageEdit(k);
      return `<tr><td>${esc(p.title)}</td>
        <td>${p.custom ? pill("is-ok", "Modifiée") : pill("is-wait", "Texte d'origine")}</td>
        <td>${actions(link("#admin/pages/" + k, "Modifier"), PUBLIC[k] ? link(PUBLIC[k], "Voir") : "")}</td></tr>`;
    }).join("");
    return `${h2("Pages éditables")}
      <p class="muted">Textes des pages institutionnelles du site. Une page modifiée remplace le texte d'origine sur le site public.</p>
      ${table(["Page", "État", "Actions"], rows)}`;
  }

  /* ---------- Partenaires ---------- */
  function vuePartenaires() {
    const all = C.partnersAll();
    const publies = all.filter((p) => p.status === "publie").length;
    const rows = all.map((p) => `<tr>
        <td><img class="admin-thumb" src="${esc(p.file)}" alt="" loading="lazy"></td>
        <td>${esc(p.name)}<br><span class="muted small">${esc(p.file)}</span></td>
        <td>${p.status === "publie" ? pill("is-ok", "Affiché") : pill("is-wait", "Masqué")}</td>
        <td>${actions(
          btn("partner-toggle", p.status === "publie" ? "Masquer" : "Afficher", { id: p.id }),
          btn("partner-remove", "Supprimer", { id: p.id, danger: true })
        )}</td></tr>`).join("");
    return `${kpis(kpi("Partenaires", all.length, "dans la liste"), kpi("Affichés", publies, "sur le site"))}
      ${h2("Ajouter un partenaire")}
      <form class="admin-form" data-form="partner-add" novalidate>
        <label>Nom<input name="name" placeholder="Nom du partenaire"></label>
        <label>Logo (chemin)<input name="file" value="assets/partenaires/" placeholder="assets/partenaires/nom.png"></label>
        <button class="btn btn-accent btn-small" type="submit">Ajouter</button>
      </form>
      <p class="muted small">Le fichier du logo doit être placé dans le dossier <b>assets/partenaires/</b> du site.</p>
      ${h2("Partenaires")}
      ${table(["Logo", "Partenaire", "Affichage", "Actions"], rows || empty(4, "Aucun partenaire."))}`;
  }

  /* ---------- Newsletter ---------- */
  function vueNewsletter() {
    const subs = C.subscribers();
    const camps = C.campaigns();
    const derniere = camps[0] ? dateFr(camps[0].date) : "—";
    const rowsSubs = subs.map((s) => `<tr><td>${esc(s.email)}</td><td>${dateFr(s.date)}</td>
        <td>${actions(btn("sub-remove", "Retirer", { id: s.email, danger: true }))}</td></tr>`).join("");
    const rowsCamps = camps.map((c) => `<tr><td>${dateFr(c.date)}</td><td>${esc(c.subject)}</td><td>${c.recipients}</td><td class="muted small">${extrait(c.body)}</td></tr>`).join("");
    return `${kpis(
        kpi("Inscrits", subs.length, "via le pied de page"),
        kpi("Campagnes", camps.length, "enregistrées"),
        kpi("Dernier envoi", derniere, "campagne")
      )}
      ${h2("Nouvelle campagne")}
      <form class="admin-form" data-form="campaign-send" novalidate>
        <label class="admin-wide">Sujet<input name="subject" placeholder="Ex. Prochain match à domicile"></label>
        <label class="admin-wide">Message<textarea name="body" rows="8" placeholder="Texte de l'email"></textarea></label>
        <div class="admin-wide"><button class="btn btn-accent btn-small" type="submit">Envoyer à ${subs.length} abonné(s)</button>
        <span class="muted small">Démonstration : aucun email n'est expédié.</span></div>
      </form>
      ${h2("Abonnés")}
      ${table(["Email", "Inscription", "Actions"], rowsSubs || empty(3, "Aucun abonné pour l'instant."))}
      ${h2("Campagnes envoyées")}
      ${table(["Date", "Sujet", "Destinataires", "Extrait"], rowsCamps || empty(4, "Aucune campagne."))}
      ${h2("Exporter la liste")}
      <p class="muted small">Copiez cette liste dans votre outil d'envoi.</p>
      <textarea class="admin-export" readonly rows="4" aria-label="Liste des emails">${esc(subs.map((s) => s.email).join(", "))}</textarea>`;
  }

  /* ---------- Messages du formulaire de contact ---------- */
  function vueMessages() {
    const all = C.messages();
    const nonLus = all.filter((m) => !m.lu).length;
    const rows = all.map((m) => `<tr>
        <td>${dateFr(m.date)}</td>
        <td>${esc(m.nom)}<br><span class="muted small">${esc(m.email)}</span></td>
        <td>${extrait(m.message, 160)}</td>
        <td>${m.lu ? pill("is-ok", "Lu") : pill("is-wait", "Non lu")}</td>
        <td>${actions(
          btn("message-toggle", m.lu ? "Marquer non lu" : "Marquer lu", { id: m.id }),
          btn("message-remove", "Supprimer", { id: m.id, danger: true })
        )}</td></tr>`).join("");
    return `${kpis(kpi("Messages", all.length, "reçus"), kpi("Non lus", nonLus, "à traiter"))}
      ${h2("Messages du formulaire de contact")}
      <p class="muted">Messages envoyés depuis la page Contact du site, enregistrés sur cet appareil.</p>
      ${table(["Date", "Expéditeur", "Message", "Statut", "Actions"], rows || empty(5, "Aucun message."))}`;
  }

  /* ---------- Enregistrement ---------- */
  views.extend(SECTIONS, {
    actualites: (route) => vueActualites(route),
    pages: (route) => vuePages(route),
    partenaires: () => vuePartenaires(),
    newsletter: () => vueNewsletter(),
    messages: () => vueMessages()
  });

  Object.assign(router.ACTIONS, {
    "news-toggle": (d) => { C.toggleNews(d.id); return "Statut de l'actualité modifié (démo)."; },
    "news-delete": (d) => { C.deleteNews(d.id); return "Actualité supprimée (démo)."; },
    "page-reset": (d) => { C.resetPage(d.id); return "Texte d'origine rétabli."; },
    "partner-toggle": (d) => { C.togglePartner(d.id); return null; },
    "partner-remove": (d) => { C.removePartner(d.id); return "Partenaire retiré (démo)."; },
    "sub-remove": (d) => { C.removeSubscriber(d.id); return "Abonné retiré de la liste."; },
    "message-toggle": (d) => { C.toggleMessage(d.id); return null; },
    "message-remove": (d) => { C.removeMessage(d.id); return "Message supprimé."; }
  });

  Object.assign(router.FORMS, {
    "news-save": (d) => {
      if (!String(d.title || "").trim()) return "Indiquez le titre de l'actualité.";
      C.saveNews({ id: d.id, title: d.title, date: d.date, body: d.body, status: d.status });
      location.hash = "#admin/actualites";
      return "Actualité enregistrée (démo).";
    },
    "page-save": (d, f) => { C.savePage(f.dataset.id, { title: d.title, body: d.body }); return "Page enregistrée : le site public affiche le nouveau texte (démo)."; },
    "partner-add": (d) => {
      if (!String(d.name || "").trim()) return "Indiquez le nom du partenaire.";
      C.addPartner({ name: d.name, file: d.file });
      return `${d.name} ajouté aux partenaires (démo).`;
    },
    "campaign-send": (d) => {
      if (!String(d.subject || "").trim()) return "Indiquez le sujet de la campagne.";
      const n = C.sendCampaign({ subject: d.subject, body: d.body });
      return `Campagne « ${d.subject} » enregistrée pour ${n} abonné(s) (démo, aucun email n'est envoyé).`;
    }
  });
})();
