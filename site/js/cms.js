/* Béziers Angels — contenus éditables (maquette).
   Données partagées entre le site public et l'espace club : actualités, textes des pages,
   partenaires, inscriptions à la newsletter, campagnes, messages du formulaire de contact.
   Tout est stocké dans le navigateur (localStorage, clé ba_cms). Rien n'est envoyé. */
(function () {
  "use strict";
  const KEY = "ba_cms";
  const NEWS_DATES = ["2026-12-06", "2026-12-04", "2026-12-01", "2026-11-28", "2026-11-23", "2026-11-21", "2026-11-18", "2026-11-17", "2026-11-14"];

  /* Textes de départ des pages absentes de data-content.js (mentions légales : éditeur et crédits repris du pied de page officiel) */
  const DEFAULT_PAGES = {
    mentions: {
      title: "Mentions légales",
      paras: [
        { tag: "p", text: "Éditeur : Béziers Angels, Palais des Sports Béziers Méditerranée, 30 Rue Suzanne Noël, 34500 Béziers." },
        { tag: "p", text: "Contact : téléphone 04.67.28.01.28, email contact@beziers-angels.com. Secrétariat du lundi au vendredi, de 10h00 à 17h00." },
        { tag: "p", text: "Crédits photos : photographe officiel Béziers Angels, Léa Burckel." },
        { tag: "p", text: "Directeur de la publication, forme juridique, numéro d'immatriculation et hébergeur : à compléter par le club avant mise en ligne. Ces informations ne figurent pas dans les pages publiques du site officiel." },
        { tag: "p", text: "Démonstration : la billetterie, le panier et l'espace compte de cette maquette ne transmettent aucune donnée à un serveur. Les informations saisies restent dans le navigateur." }
      ]
    }
  };
  const PAGE_TITLES = {
    "club-supporters": "Club des supporters", "devenir-partenaire": "Devenir partenaire", presse: "Presse",
    cgv: "Conditions générales de vente", mentions: "Mentions légales", historique: "Historique", organigramme: "Organigramme"
  };

  /* ---------- Conversion texte <-> paragraphes ---------- */
  // Format d'édition : une ligne vide sépare les blocs ; "# " titre 1, "## " titre 2, "### " titre 3, "- " élément de liste, sinon paragraphe
  const PREFIX = { h1: "# ", h2: "## ", h3: "### ", li: "- ", p: "" };
  function toBody(paras) {
    return (paras || []).map((p) => (PREFIX[p.tag] || "") + p.text).join("\n\n");
  }
  function fromBody(body) {
    return String(body || "").split(/\n\s*\n/).map((b) => b.trim()).filter(Boolean).map((b) => {
      if (b.startsWith("### ")) return { tag: "h3", text: b.slice(4) };
      if (b.startsWith("## ")) return { tag: "h2", text: b.slice(3) };
      if (b.startsWith("# ")) return { tag: "h1", text: b.slice(2) };
      if (b.startsWith("- ")) return { tag: "li", text: b.slice(2) };
      return { tag: "p", text: b };
    });
  }

  /* ---------- Valeurs de départ ---------- */
  function defaults() {
    return {
      news: CONTENT.news.map((n, i) => ({
        id: String(i), title: n.title, date: NEWS_DATES[i] || "2026-11-01", status: "publie",
        body: toBody(n.paras)
      })),
      pages: {},
      partners: PARTNERS.map((p, i) => ({ id: "p" + i, name: p.name, file: p.file, status: "publie" })),
      subscribers: [],
      campaigns: [],
      messages: []
    };
  }

  let state = null;
  function load() {
    if (state) return state;
    let saved = {};
    try { saved = JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { saved = {}; }
    state = Object.assign(defaults(), saved);
    return state;
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(state)); }

  const newId = (prefix) => prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 5);
  const byDateDesc = (a, b) => (b.date || "").localeCompare(a.date || "");

  /* ---------- Actualités ---------- */
  function newsAll() { return load().news.slice().sort(byDateDesc); }
  // Vue publique : seulement les actualités publiées, au format attendu par le site
  function news() {
    return newsAll().filter((n) => n.status === "publie").map((n) => ({
      id: n.id, title: n.title, date: n.date, paras: fromBody(n.body)
    }));
  }
  function newsById(id) { return load().news.find((n) => n.id === id) || null; }
  function saveNews({ id, title, date, body, status }) {
    const s = load();
    const clean = { title: String(title || "").trim(), date: date || new Date().toISOString().slice(0, 10), body: String(body || "").trim(), status: status === "brouillon" ? "brouillon" : "publie" };
    if (id) {
      const n = s.news.find((x) => x.id === id);
      if (n) Object.assign(n, clean);
    } else {
      s.news.push({ id: newId("a"), ...clean });
    }
    save();
  }
  function deleteNews(id) { const s = load(); s.news = s.news.filter((n) => n.id !== id); save(); }
  function toggleNews(id) {
    const n = newsById(id);
    if (n) { n.status = n.status === "publie" ? "brouillon" : "publie"; save(); }
  }

  /* ---------- Pages ---------- */
  function pageKeys() { return Object.keys(PAGE_TITLES); }
  function defaultPage(key) {
    if (DEFAULT_PAGES[key]) return DEFAULT_PAGES[key];
    return { title: PAGE_TITLES[key] || key, paras: (CONTENT.pages && CONTENT.pages[key]) || [] };
  }
  // Texte affiché sur le site : override enregistré, sinon texte de départ
  function page(key) {
    const s = load();
    const d = defaultPage(key);
    const o = s.pages[key];
    return o ? { title: o.title || d.title, paras: fromBody(o.body) } : d;
  }
  function pageEdit(key) {
    const p = page(key);
    return { key, title: p.title, body: toBody(p.paras), custom: !!load().pages[key] };
  }
  function savePage(key, { title, body }) {
    const s = load();
    s.pages[key] = { title: String(title || "").trim() || PAGE_TITLES[key], body: String(body || "").trim() };
    save();
  }
  function resetPage(key) { const s = load(); delete s.pages[key]; save(); }

  /* ---------- Partenaires ---------- */
  function partners() { return load().partners.filter((p) => p.status === "publie"); }
  function partnersAll() { return load().partners; }
  function addPartner({ name, file }) {
    const s = load();
    s.partners.push({ id: newId("p"), name: String(name || "").trim(), file: String(file || "").trim(), status: "publie" });
    save();
  }
  function togglePartner(id) { const p = load().partners.find((x) => x.id === id); if (p) { p.status = p.status === "publie" ? "masque" : "publie"; save(); } }
  function removePartner(id) { const s = load(); s.partners = s.partners.filter((p) => p.id !== id); save(); }

  /* ---------- Newsletter ---------- */
  function subscribe(email) {
    const e = String(email || "").trim().toLowerCase();
    const s = load();
    if (!e || s.subscribers.some((x) => x.email === e)) return false;
    s.subscribers.push({ email: e, date: new Date().toISOString().slice(0, 10), actif: true });
    save();
    return true;
  }
  function subscribers() { return load().subscribers; }
  function removeSubscriber(email) { const s = load(); s.subscribers = s.subscribers.filter((x) => x.email !== email); save(); }
  function sendCampaign({ subject, body }) {
    const s = load();
    const recipients = s.subscribers.filter((x) => x.actif).length;
    s.campaigns.unshift({ id: newId("c"), date: new Date().toISOString().slice(0, 10), subject: String(subject || "").trim(), body: String(body || "").trim(), recipients });
    save();
    return recipients;
  }
  function campaigns() { return load().campaigns; }

  /* ---------- Messages du formulaire de contact ---------- */
  function addMessage({ nom, email, message }) {
    const s = load();
    s.messages.unshift({ id: newId("m"), date: new Date().toISOString().slice(0, 10), nom: String(nom || "").trim(), email: String(email || "").trim(), message: String(message || "").trim(), lu: false });
    save();
  }
  function messages() { return load().messages; }
  function toggleMessage(id) { const m = load().messages.find((x) => x.id === id); if (m) { m.lu = !m.lu; save(); } }
  function removeMessage(id) { const s = load(); s.messages = s.messages.filter((m) => m.id !== id); save(); }

  window.BA_CMS = {
    KEY, PAGE_TITLES, NEWS_DATES, toBody, fromBody,
    news, newsAll, newsById, saveNews, deleteNews, toggleNews,
    pageKeys, page, pageEdit, savePage, resetPage,
    partners, partnersAll, addPartner, togglePartner, removePartner,
    subscribe, subscribers, removeSubscriber, sendCampaign, campaigns,
    addMessage, messages, toggleMessage, removeMessage
  };
})();
