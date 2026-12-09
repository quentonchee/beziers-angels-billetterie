# Audit comparatif des sites des clubs Saforelle Volstar (2026-2027)

## 1. Périmètre et méthode

- **Sites audités (7)** : Béziers Angels, VNVB Vandœuvre-Nancy, Volley Mulhouse Alsace, Virtus Le Cannet, Les Louves Saint-Dié, TFOC Terville-Florange, Levallois Sporting Club (section volley).
- **Non audité** : Neptunes de Nantes (neptunes-nantes.fr, protégé par Cloudflare, réponse 403). Cannes, Évreux, Bordeaux-Mérignac et Chamalières : site introuvable.
- **Méthode** : en-têtes HTTP, page d'accueil uniquement (HTML brut récupéré par `curl`), `robots.txt`, `sitemap`. Script d'analyse statique maison (`scratchpad/audit.py`).
- **Limites** : pas de rendu JavaScript, pas de Lighthouse, pas de test mobile visuel, pas de parcours d'achat jusqu'au bout. Les chiffres sont ceux de la page d'accueil à la date du jour.

## 2. Tableau comparatif

| Critère | Béziers Angels | VNVB | VMA Mulhouse | Virtus Le Cannet | Saint-Dié | TFOC | Levallois LSC |
|---|---|---|---|---|---|---|---|
| Domaine | beziers-angels.com | vnvb.fr | volleymulhousealsace.fr (redirection depuis volley-mulhouse.fr) | lecannetvolley.fr (redirection depuis volerolecannet.fr) | saint-die-volley.eu | tfoc.fr | levallois-sporting-club.com |
| Hébergement / serveur | Cloudflare (HTTP/2) | nginx + Varnish, hébergeur phpnet | Apache + PHP 8.1 | nginx + Plesk | o2switch (mutualisé) | Apache + PHP 8.3 | HCDN + PHP 8.2 |
| Technologie | Plateforme Memberz (SaaS de gestion de club) : API ASP classiques (`/webservice/*.asp`), gabarits XSL | WordPress + Divi (+ WooCommerce) | WordPress + WP Rocket | WordPress | WordPress + WooCommerce | WordPress + Divi | WordPress + Elementor |
| Taille HTML (accueil) | 46 Ko | 757 Ko | 394 Ko | 137 Ko | 116 Ko | 138 Ko | 345 Ko |
| Scripts externes | 3 | 42 | 22 | 52 | 8 | 7 | 68 |
| Feuilles de style | 1 | 30 | 13 | 21 | 5 | 10 | 72 |
| Images | 2 | 71 | 554 | 18 | 64 | 10 | 52 |
| Hôtes tiers distincts | 1 | 24 | 182 | 21 | 57 | 9 | 21 |
| `<h1>` | 0 | 1 | 1 | 0 | 1 | 3 | 3 |
| Balise `lang` | fr | fr-FR | fr-FR | fr-FR | fr-FR | fr-FR | fr-FR |
| Open Graph | Non | Oui (7) | Oui (6) | Oui (10) | Oui (7) | Non | Oui (7) |
| JSON-LD | Non | Oui | Oui | Oui | Oui | Non | Oui (2) |
| Sitemap | 404 | Oui (index) | Oui (index, 13 sous-plans) | Oui (index) | Oui (index, 9) | Oui (5) | Oui (index, 9) |
| `robots.txt` | Présent | Présent | Présent | Présent | Présent | Présent | Présent |
| Images sans `alt` | 1 | 2 | 27 | 2 | 0 | 0 | 0 |
| Liens sans texte | 3 | 29 | 21 | 11 | 63 | 9 | 33 |
| Lien d'évitement (skip link) | Non | Non | Non | Oui | Non | Non | Oui |
| Images en chargement différé | 0 | 9 | 0 | 11 | 55 | 0 | 17 |
| Analytics détecté | GA4 (G-00MVWT894Y) | Matomo + GA | GTM | Aucun | Aucun | Aucun | GTM (+ GA) |
| Bandeau cookies (CMP) | Non détecté | Axeptio | Non détecté | Non | Non | Non | Non détecté |
| Billetterie | Intégrée au site (`/billetterie`, comptes utilisateurs) | ticketchainer (externe) | seetickets (externe) | Sous-domaine maison + tickie.io + Stripe | billetterie-club.fr (externe) | Billetweb (externe) | Non (pas de billetterie détectée) |
| Boutique | Oui (`/boutique`) | Oui (WooCommerce) | Oui (eshop) | Non | Oui (WooCommerce) | Peu | Oui (boutique-lsc.fr externe) |

## 3. Architecture par site

**Béziers Angels : plateforme Memberz, API-first**
- Page d'accueil « coquille » : 46 Ko de HTML, presque pas de contenu rendu (753 caractères de texte). Le contenu (matchs, articles, produits) vient de services `/webservice/*.asp` : `_search`, `matchs`, `offersheets`, `corpuses`, `ged`, `people`.
- Comptes utilisateurs intégrés (connexion, inscription, changement de mot de passe) et billetterie sur le même domaine : c'est un avantage pour le parcours d'achat, mais l'accueil n'expose ni titres ni niveaux de titre.
- Cookie de session `HttpOnly; Secure; SameSite=Lax` : bon réglage. En-tête `Content-Security-Policy: frame-ancestors *` : le site peut être intégré dans n'importe quelle page (risque de clickjacking).
- Le titre `<title>` est présent deux fois dans le HTML.
- Pas de sitemap (404), pas de balises Open Graph, pas de données structurées, aucun `<h1>`.

**VNVB : WordPress lourd mais riche**
- Thème Divi avec WooCommerce, cache WP Rocket, Varnish en amont.
- 757 Ko de HTML et 42 scripts : le poids vient surtout du thème et des widgets. 3 widgets Scorenco en iframe pour les résultats.
- Le seul site du lot avec un CMP déclaré (Axeptio) et Matomo en complément de GA : meilleur niveau RGPD.
- 29 liens vides (icônes ou images sans texte alternatif).

**Volley Mulhouse Alsace : vitrine multi-partenaires**
- 554 images et 182 domaines tiers : la page est un mur de partenaires (commerces, assureurs, entreprises locales). Très lourd pour mobile, et 27 images sans `alt`.
- Architecture éditoriale riche (effectif 2026/27, centre de formation, équipes amateur et jeunes, news) avec un menu qui relie les autres clubs de la ligue.
- Protection anti-bot Cloudflare Turnstile sur la page d'accueil (`challenges.cloudflare.com`). Cela peut gêner les robots de référencement et les utilisateurs qui bloquent les scripts.
- Redirection `volley-mulhouse.fr` → `volleymulhousealsace.fr` : correcte.

**Virtus Le Cannet : WordPress simple, paiement côté client**
- Site au nom « Virtus Le Cannet », redirection depuis `volerolecannet.fr`.
- Le `<title>` contient le texte technique « Comments Box SVG icons » : résidu de thème à corriger.
- Pas d'`<h1>` sur l'accueil, et seulement 585 caractères de texte visible dans le HTML initial.
- Scripts Stripe (`js.stripe.com`) et widgets Scorenco chargés sur le site public : prévoir de ne les charger que sur les pages qui en ont besoin.
- Le seul site avec un lien d'évitement (skip link), c'est un bon point d'accessibilité.

**Les Louves Saint-Dié : léger et bien construit**
- 116 Ko de HTML et 8 scripts seulement. 55 images sur 64 en chargement différé : c'est la meilleure gestion du poids du lot.
- Open Graph, JSON-LD, sitemap index (9 sous-plans). Balises propres.
- 63 liens sans texte : c'est le point le plus important à corriger en accessibilité (probablement des vignettes cliquables sans libellé).
- Billetterie externe (billetterie-club.fr) avec « Réserver » et « Pronostiquez le prochain match » mis en avant.

**TFOC : site sobre**
- 138 Ko, 7 scripts, 3 `<h1>`. Pas d'Open Graph, pas de JSON-LD, pas d'analytics détecté (rien à déclarer en RGPD).
- Billetterie via la page `/billetterie` et Billetweb pour les abonnements.
- Très peu de données structurées : le site est plus difficile à référencer.

**Levallois LSC : site omnisport, pas de site volley dédié**
- 345 Ko, 68 scripts, 72 feuilles de style : empilement Elementor et widgets. Le volley est une section parmi 32 du club.
- 33 liens sans texte, 9 mentions de consentement (GTM, GA), iframes Google Maps.
- L'équipe pro féminine est renvoyée vers un domaine séparé (les-mariannes.fr). Il n'y a pas de billetterie sur la page d'accueil.

## 4. Constats transverses

**Architecture**
- Deux familles : la plateforme Memberz de Béziers (API ASP, contenu chargé par JavaScript) et le lot WordPress (6 sites). Le WordPress est plus facile à référencer et à faire évoluer, mais demande une discipline de plugins.
- Cinq prestataires de billetterie différents pour sept clubs : les supporters doivent créer des comptes séparés.

**Performance (page d'accueil)**
- Le plus lourd : VNVB (757 Ko HTML) et Levallois (68 scripts). Le plus léger : Béziers et Saint-Dié.
- Aucun site ne propose de format moderne (`webp` ou `avif`) sur les images, sauf VNVB (6 images) : c'est un gain facile sur VMA et Saint-Dié.
- Mulhouse : 554 images sur une seule page. À limiter ou charger en différé.

**Accessibilité**
- Liens sans texte sur tous les sites sauf Béziers : 9 à 63 par page. Problème récurrent, probablement dû aux thèmes WordPress (icônes, vignettes).
- Un `<h1>` sur VNVB, VMA et Saint-Dié, trois sur TFOC et Levallois (titres multiples), aucun sur Béziers et Le Cannet. La hiérarchie des titres est souvent cassée.
- Lien d'évitement présent seulement sur Le Cannet et Levallois.

**SEO**
- Le meilleur : VMA, VNVB, Saint-Dié, Levallois (Open Graph, JSON-LD, sitemap).
- Le plus faible : Béziers (pas de sitemap, pas d'Open Graph, pas de titre d'accueil propre, zéro `<h1>` visible dans le HTML initial). Comme le contenu est chargé par JavaScript, les moteurs de recherche voient peu de texte.

**RGPD et tiers**
- Béziers charge Google Analytics 4 sans bandeau de consentement détecté : à vérifier, car c'est un point de non-conformité probable.
- VNVB est le seul site avec un CMP déclaré (Axeptio).
- Le nombre de domaines tiers (182 pour Mulhouse, 57 pour Saint-Dié) crée autant de transferts de données à contrôler.

**Sécurité**
- HSTS présent sur la plupart des sites.
- Béziers : `frame-ancestors *` (intégration libre).
- Mulhouse : Turnstile sur l'accueil.
- Je n'ai relevé de CSP que sur Béziers (`frame-ancestors`), Mulhouse et Levallois (`upgrade-insecure-requests`). Les autres sites n'en envoient pas, ou je ne l'ai pas vérifié.

## 5. Liste d'améliorations pour le site Béziers Angels

Le site tourne sur **Memberz** (SaaS de gestion de club). Certains points dépendent des réglages Memberz : à demander à l'éditeur.

### Priorité haute

1. **Consentement RGPD.** Google Analytics 4 (`G-00MVWT894Y`) est chargé, sans bandeau de consentement détecté. Ajouter un bandeau qui bloque le tracking avant accord, ou désactiver GA4. À vérifier aussi dans les réglages Memberz.
2. **Titre en double.** La page contient deux balises `<title>` : « Béziers Volley Angels | Billetterie | Bienvenue » et « Béziers Volley Angels | Billetterie ». Il n'en faut qu'une, propre à chaque page.
3. **Deux descriptions.** Il y a deux balises `meta description`. Garder une seule, qui décrit le club.
4. **Référencement.** Pas de sitemap (`/sitemap.xml` renvoie 404), pas de balises Open Graph (aperçu lors d'un partage) ni de données structurées. Ajouter `SportsTeam` et `SportsEvent` pour les matchs. Le contenu est chargé par JavaScript, donc les moteurs voient peu de texte. À demander à Memberz.
5. **Protection contre l'intégration.** Le site envoie `frame-ancestors *`, ce qui permet de l'afficher dans n'importe quelle page (risque de clickjacking). Limiter cette règle aux domaines du club.

### Priorité moyenne

6. **Texte alternatif du logo.** Le logo de l'accueil (`files.memberz.net/BAV/logo_starter.png`) n'a pas d'attribut `alt`.
7. **Liens sans texte.** Trois liens vides relevés à l'accueil lors de l'audit, mais ma vérification finale n'en a trouvé aucun avec le motif testé. À vérifier à la main avec un lecteur d'écran ou un outil d'accessibilité.
8. **Titres de page.** Aucun `<h1>` détecté à l'accueil. Ajouter un titre principal qui décrit le club, puis des sous-titres dans un ordre logique. À refaire sur le HTML rendu.
9. **Lien d'évitement.** Ajouter un lien « Aller au contenu » en haut de page pour les claviers et les lecteurs d'écran.
10. **Connexion obligatoire ?** Le formulaire de connexion propose aussi la réinitialisation du mot de passe et une double authentification (MFA). Si l'achat de billets exige un compte, c'est un frein. Proposer l'achat en « invité » si Memberz le permet.
11. **Images.** Passer les images en `webp` et en chargement différé, surtout sur les pages boutique et billetterie.

### Priorité basse (contenu)

12. **Prochain match visible.** Date, heure, salle et bouton « Réserver » sur l'accueil. C'est ce que font Saint-Dié et le TFOC.
13. **Guide d'abonnement.** Un lien clair vers les abonnements, avec les prix 2026-2027, comme le fait VNVB.
14. **Mentions légales et CGV.** Présentes sur la page billetterie. Vérifier qu'elles figurent aussi dans le pied de page de l'accueil.
15. **Test mobile et performances.** Non mesurés. Un Lighthouse sur l'accueil et la billetterie donnera la liste exacte des points à corriger.

### À garder

- Cookie de session bien configuré (`HttpOnly`, `Secure`, `SameSite=Lax`).
- HTTPS et HSTS activés.
- Site à jour pour la saison 2026-2027.

Les points 10 et 14 restent à confirmer sur le parcours d'achat complet, que je n'ai pas testé.

## 6. Pour aller plus loin

- Lighthouse et test mobile sur les 7 sites (performances, accessibilité, bonnes pratiques).
- Analyse des pages internes (matchs, billetterie, boutique), non couvertes ici.
- Audit des sites de Nantes, Cannes, Évreux, Bordeaux-Mérignac et Chamalières dès qu'une adresse fiable sera trouvée.

## 7. Lighthouse : Béziers Angels (accueil et billetterie)

Mesure lancée avec Lighthouse 12, profil mobile par défaut (émulation d'un téléphone, Chrome headless).

| Catégorie | Accueil | Billetterie |
|---|---|---|
| Performance | 58 | 19 |
| Accessibilité | 86 | 78 |
| Bonnes pratiques | 96 | 89 |
| SEO | 92 | 92 |

| Métrique | Accueil | Billetterie |
|---|---|---|
| First Contentful Paint | 6,4 s | 7,1 s |
| Largest Contentful Paint | 15,0 s | 26,7 s |
| Total Blocking Time | 40 ms | 620 ms |
| Cumulative Layout Shift | 0 | 0,521 |
| Speed Index | 7,2 s | 10,4 s |
| Time to Interactive | 15,0 s | 26,7 s |

**Principaux problèmes (accueil)**
- Ressources bloquantes au rendu : 5,35 s de gain possible.
- Réponse serveur lente : document HTML en 2,35 s.
- CSS inutilisé : 420 Ko. JavaScript inutilisé : 295 Ko.
- Images à passer en format moderne (540 Ko) et à charger en différé (396 Ko).
- Erreurs dans la console du navigateur.
- Images sans attribut `alt`.

**Principaux problèmes (billetterie)**
- Ressources bloquantes : 5,9 s de gain possible. JavaScript inutilisé : 393 Ko.
- Images trop lourdes : 1,5 Mo à passer en format moderne, 1,4 Mo à compresser, 1 Mo à charger en différé.
- **Décalage de mise en page (CLS 0,52)** dû au bloc `newsletter_n_6_container` : il bouge pendant le chargement. Cela fait sursauter l'écran pendant qu'on choisit ses places.
- Accessibilité : champs et boutons sans nom accessible, liens sans nom, contraste insuffisant, zones tactiles trop petites, liste HTML mal structurée.
- SEO : des liens ne sont pas explorables par les moteurs (probablement des liens générés par JavaScript sans `href`).
- Erreurs console et images au mauvais ratio d'affichage.

**Ce que ça change dans la liste d'améliorations**
- La **billetterie** est la page prioritaire : score de performance 19, LCP à 26,7 s et CLS de 0,52. C'est le point à traiter en premier, car c'est là que se fait la vente.
- Le décalage du bloc newsletter est à corriger avant toute autre optimisation visuelle : réserver sa place dans la page (hauteur fixe) suffit en général.
- Les champs et boutons sans nom accessible touchent directement le parcours d'achat : c'est un point d'accessibilité bloquant.
- Les liens non explorables freinent le référencement des pages billetterie.

Limite : une seule mesure par page, profil mobile, sans cache. Les scores varient de plusieurs points d'un passage à l'autre.
