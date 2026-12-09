/*
 * Données du club — reprises du site officiel https://www.beziers-angels.com (décembre 2026).
 * Tout ce qui est marqué « à confirmer » est un placeholder : à valider avec le club.
 */
window.CLUB = {
  name: "Béziers Angels",
  sport: "Volley-ball",
  venue: "Palais des Sports Béziers Méditerranée",
  address: ["30 Rue Suzanne Noël", "34500 Béziers"],
  phone: "04 67 28 01 28",
  phoneHref: "+33467280128",
  email: "contact@beziers-angels.com",
  secretariat: "Du lundi au vendredi, 10h00 – 17h00",
  mapsQuery: "Palais des Sports Béziers Méditerranée, 30 Rue Suzanne Noël, 34500 Béziers",
  officialSite: "https://www.beziers-angels.com/"
};

/* Matchs à domicile — onglet billetterie du site officiel */
window.MATCHES = [
  { id: "cdf-2026-12-08",    competition: "Coupe de France",     date: "2026-12-08", time: "19:30", opponent: "Adversaire à confirmer", status: "open" },
  { id: "vnancy-2026-12-08", competition: "Championnat",         date: "2026-12-08", time: "19:30", opponent: "Vandoeuvre Nancy",       status: "open", note: "Même date que la Coupe de France : à vérifier" },
  { id: "stdie-2026-12-19",  competition: "Championnat",         date: "2026-12-19", time: "19:30", opponent: "Saint-Dié-des-Vosges",   status: "open" },
  { id: "nantes-2026-12-29", competition: "Championnat",         date: "2026-12-29", time: "19:30", opponent: "Nantes",                 status: "soldout" }
];

/* Actualités récentes — titres repris du site officiel */
window.NEWS = [
  { date: "2026-12-06", title: "Béziers retrouve le sourire" },
  { date: "2026-12-04", title: "Béziers veut retrouver le sourire !" },
  { date: "2026-12-01", title: "Béziers s'incline au Palais des Sports" },
  { date: "2026-11-28", title: "Les Angels reçoivent les championnes ce soir !" },
  { date: "2026-11-23", title: "Les Angels tombent pour la première fois de la saison à Vandoeuvre !" },
  { date: "2026-11-21", title: "Les Angels à l'assaut de l'Est pour un match au sommet" },
  { date: "2026-11-18", title: "Direction les 1/4 de finale de la Coupe de France !" },
  { date: "2026-11-14", title: "Les Angels toujours invaincues !" }
];

/* Zones tarifaires — PLACEHOLDERS, à remplacer par la grille officielle */
window.ZONES = {
  courtside:        { label: "Courtside",           price: 22, color: "#ff0273", desc: "Au bord du terrain, au plus près du jeu." },
  "gradins-gris":   { label: "Gradins gris",        price: 12, color: "#8c96ab", desc: "Gradins supérieurs, tarif accessible." },
  pmr:              { label: "Place PMR",           price: 14, color: "#0f9d6a", desc: "Fauteuil roulant. Justificatif obligatoire.", pmr: true }
};
window.PMR_COMPANION_PRICE = 8; // placeholder

/* Blocs de sièges : voir js/seats-data.js (généré depuis le modèle Blender, plan officiel).
   Les sièges bleus et les blocs B et R du côté entrée n'ont pas de vente en ligne sur le site officiel :
   ils sont dans le modèle 3D mais ne sont pas vendus ici. */

/* Effectif saison 2026-2027 — site officiel */
window.ROSTER = [
  { n: 1, name: "Céline Jebens", height: 188, nationality: "Allemande", position: "Pointue" },
  { n: 3, name: "Lisa Goualle", height: 184, nationality: "Française", position: "Centrale" },
  { n: 4, name: "Jenna Ewert", height: 175, nationality: "Américaine", position: "Passeuse" },
  { n: 5, name: "Tea Radovic", height: 188, nationality: "Belge", position: "Réceptionneuse-attaquante" },
  { n: 6, name: "Valerin Carabali", height: 183, nationality: "Colombienne", position: "Centrale" },
  { n: 7, name: "Nada Meawad", height: 180, nationality: "Égyptienne", position: "Réceptionneuse-attaquante" },
  { n: 8, name: "Martin Pauline", height: 170, nationality: "Française", position: "Passeuse" },
  { n: 11, name: "Yona Abdramane", height: 165, nationality: "Française", position: "Libéro" },
  { n: 12, name: "Simone Kellenberger", height: 182, nationality: "Suisse", position: "Réceptionneuse-attaquante" },
  { n: 13, name: "Nora Legrand", height: 186, nationality: "Française", position: "Centrale" },
  { n: 15, name: "Lilou Santer", height: 175, nationality: "Française", position: "Réceptionneuse-attaquante" },
  { n: 16, name: "Manon Bernard", height: 175, nationality: "Française", position: "Libéro" },
  { n: 18, name: "Lucy Borowski", height: 188, nationality: "Canadienne", position: "Réceptionneuse-attaquante" },
  { n: 21, name: "Maëlyss Hallart", height: 187, nationality: "Française", position: "Centrale" },
  { n: 22, name: "Alice Budon", height: 162, nationality: "Française", position: "Libéro" },
  { n: 23, name: "Léna Panchaud", height: 172, nationality: "Suisse", position: "Passeuse" },
  { n: 24, name: "Anna Amoros", height: 175, nationality: "Française", position: "Réceptionneuse-attaquante" },
  { n: 29, name: "Rita Sebiti", height: 188, nationality: "Française", position: "Centrale" }
];

/* Partenaires : logos téléchargés depuis les bandeaux du site officiel (assets/partenaires/). */
window.PARTNERS = [
  { name: "Saforelle Volstar", file: "assets/partenaires/saforelle-volstar.png" },
  { name: "Veolia", file: "assets/partenaires/veolia.png" },
  { name: "Ford Béziers", file: "assets/partenaires/ford-beziers.png" },
  { name: "Ville de Béziers", file: "assets/partenaires/ville-de-beziers.png" },
  { name: "Région Occitanie", file: "assets/partenaires/region-occitanie.png" },
  { name: "Béziers Méditerranée", file: "assets/partenaires/agglomeration-beziers-mediterranee.png" },
  { name: "Hérault Département", file: "assets/partenaires/herault-departement.png" },
  { name: "Sud de France", file: "assets/partenaires/sud-de-france-occitanie.png" },
  { name: "Buesa Groupe Immobilier", file: "assets/partenaires/buesa.png" },
  { name: "Angelotti Groupe Immobilier", file: "assets/partenaires/angelotti.png" },
  { name: "Shilton", file: "assets/partenaires/shilton.png" },
  { name: "LNV", file: "assets/partenaires/lnv.png" },
  { name: "FFvolley", file: "assets/partenaires/ffvolley.png" },
  { name: "Sport en France", file: "assets/partenaires/sport-en-france.png" },
  { name: "Alterna énergie", file: "assets/partenaires/alterna-energie.png" },
  { name: "Betclic", file: "assets/partenaires/betclic.png" }
];

/* Équipes du secteur amateur — menu « Secteur amateur » du site officiel */
window.AMATEUR = [
  { slug: "nationale-2", label: "Nationale 2", url: "https://www.beziers-angels.com/articles/8160EBCC-B6F1-4660-9BE7-B7B1FF086F11" },
  { slug: "prenationale", label: "Prénationale", url: "https://www.beziers-angels.com/articles/AFE61BF9-3FA4-4CDF-B7D6-AEF3EF120FA5" },
  { slug: "regionale-2", label: "Régionale 2", url: "https://www.beziers-angels.com/articles/ACE53694-C406-437C-A0C3-434E5866B1F2" },
  { slug: "cadette-1", label: "Cadette 1", url: "https://www.beziers-angels.com/articles/79E6292E-56FB-469A-AC67-C9009002CED8" },
  { slug: "cadette-2", label: "Cadette 2", url: "https://www.beziers-angels.com/articles/0D9D7618-D7F6-4B8C-AC6D-A5568F2357A2" },
  { slug: "cadette-3", label: "Cadette 3", url: "https://www.beziers-angels.com/articles/E8630D68-1324-4301-9A32-8429476FDEA1" },
  { slug: "minime-1", label: "Minime 1", url: "https://www.beziers-angels.com/articles/ACEF2AF8-081D-4ED1-BDFF-9214AA23503F" },
  { slug: "minime-2", label: "Minime 2", url: "https://www.beziers-angels.com/articles/D88CDC5C-0D18-47B9-BB4B-53C027A188E5" },
  { slug: "benjamines-1", label: "Benjamines 1", url: "https://www.beziers-angels.com/articles/33E98D36-EFAE-4638-9832-30D0A531691D" },
  { slug: "benjamine-2", label: "Benjamine 2", url: "https://www.beziers-angels.com/articles/413E58D4-2748-4C9B-8DC8-A283922DC60A" },
  { slug: "benjamine-3", label: "Benjamine 3", url: "https://www.beziers-angels.com/articles/235DCB50-B60F-46FD-B2AB-E2C4F2D222AC" },
  { slug: "ecole-de-volley", label: "Ecole de volley", url: "https://www.beziers-angels.com/articles/DCD6846F-110F-4005-BA8D-90443D24A84B" },
  { slug: "minimes-3", label: "Minimes 3", url: "https://www.beziers-angels.com/" }
];
