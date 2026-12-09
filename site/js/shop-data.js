/*
 * Boutique : articles, photos et prix repris de la boutique officielle (beziers-angels.com).
 * Tailles et coloris : non lus sur le site officiel, à confirmer avec le club (tailles indicatives).
 * Le coloris « Unique » correspond aux articles sans numéro de joueuse.
 */
window.SHOP_FILTERS = {
  categories: ["Maillots", "Shorts", "Survêtements"],
  sizes: ["XS", "S", "M", "L", "XL", "XXL"],
  colours: ["N°4", "N°5", "N°7", "N°8", "N°11", "N°29"]
};

const ADULT = ["XS", "S", "M", "L", "XL", "XXL"];

window.SHOP_PRODUCTS = [
  { id: "maillot-domicile-26-27", name: "Maillot domicile 26/27", cat: "Maillots", price: 70, popularity: 17,
    img: "assets/boutique/maillot-domicile-26-27.jpg", sizes: ADULT, colours: ["Unique"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-domicile-26-27-n4", name: "Maillot domicile 26/27 N°4", cat: "Maillots", price: 80, popularity: 16,
    img: "assets/boutique/maillot-domicile-26-27-n4.jpg", sizes: ADULT, colours: ["N°4"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-domicile-26-27-n5", name: "Maillot domicile 26/27 N°5", cat: "Maillots", price: 80, popularity: 15,
    img: "assets/boutique/maillot-domicile-26-27-n5.jpg", sizes: ADULT, colours: ["N°5"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-domicile-26-27-n7", name: "Maillot domicile 26/27 N°7", cat: "Maillots", price: 80, popularity: 14,
    img: "assets/boutique/maillot-domicile-26-27-n7.jpg", sizes: ADULT, colours: ["N°7"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-domicile-26-27-n8", name: "Maillot domicile 26/27 N°8", cat: "Maillots", price: 80, popularity: 13,
    img: "assets/boutique/maillot-domicile-26-27-n8.jpg", sizes: ADULT, colours: ["N°8"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-domicile-26-27-n11", name: "Maillot domicile 26/27 N°11", cat: "Maillots", price: 80, popularity: 12,
    img: "assets/boutique/maillot-domicile-26-27-n11.jpg", sizes: ADULT, colours: ["N°11"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-domicile-26-27-n29", name: "Maillot domicile 26/27 N°29", cat: "Maillots", price: 80, popularity: 11,
    img: "assets/boutique/maillot-domicile-26-27-n29.jpg", sizes: ADULT, colours: ["N°29"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-exterieur-26-27", name: "Maillot exterieur 26/27", cat: "Maillots", price: 70, popularity: 10,
    img: "assets/boutique/maillot-exterieur-26-27.jpg", sizes: ADULT, colours: ["Unique"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-exterieur-26-27-n4", name: "Maillot exterieur 26/27 N°4", cat: "Maillots", price: 80, popularity: 9,
    img: "assets/boutique/maillot-exterieur-26-27-n4.jpg", sizes: ADULT, colours: ["N°4"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-exterieur-26-27-n5", name: "Maillot exterieur 26/27 N°5", cat: "Maillots", price: 80, popularity: 8,
    img: "assets/boutique/maillot-exterieur-26-27-n5.jpg", sizes: ADULT, colours: ["N°5"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-exterieur-26-27-n7", name: "Maillot exterieur 26/27 N°7", cat: "Maillots", price: 80, popularity: 7,
    img: "assets/boutique/maillot-exterieur-26-27-n7.jpg", sizes: ADULT, colours: ["N°7"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-exterieur-26-27-n8", name: "Maillot exterieur 26/27 N°8", cat: "Maillots", price: 80, popularity: 6,
    img: "assets/boutique/maillot-exterieur-26-27-n8.jpg", sizes: ADULT, colours: ["N°8"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "maillot-exterieur-26-27-n11", name: "Maillot exterieur 26/27 N°11", cat: "Maillots", price: 80, popularity: 5,
    img: "assets/boutique/maillot-exterieur-26-27-n11.jpg", sizes: ADULT, colours: ["N°11"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "haut-de-survetement-26-27", name: "Haut de survêtement 26/27", cat: "Survêtements", price: 80, popularity: 4,
    img: "assets/boutique/haut-de-survetement-26-27.jpg", sizes: ADULT, colours: ["Unique"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "bas-de-survetement-26-27", name: "Bas de survêtement 26/27", cat: "Survêtements", price: 80, popularity: 3,
    img: "assets/boutique/bas-de-survetement-26-27.jpg", sizes: ADULT, colours: ["Unique"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "short-domicile-26-27", name: "Short domicile 26/27", cat: "Shorts", price: 30, popularity: 2,
    img: "assets/boutique/short-domicile-26-27.jpg", sizes: ADULT, colours: ["Unique"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." },
  { id: "short-exterieur-26-27", name: "Short exterieur 26/27", cat: "Shorts", price: 30, popularity: 1,
    img: "assets/boutique/short-exterieur-26-27.jpg", sizes: ADULT, colours: ["Unique"], desc: "Article de la boutique officielle du club. Tailles et coloris à confirmer avec le club." }
];
