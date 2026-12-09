/*
 * Boutique — maquette.
 * Filtres repris du site officiel (catégories, tailles, coloris, tri).
 * Les noms d'articles, descriptions, visuels et prix sont des PLACEHOLDERS : le catalogue réel
 * (chargé en JavaScript sur beziers-angels.com) reste à reprendre avec le club.
 * Les prix sont indicatifs et servent uniquement à tester le panier.
 */
window.SHOP_FILTERS = {
  categories: ["Maillots", "Vestes et survêtements", "T-shirts et sweats", "Entraîneur", "Enfants", "Accessoires"],
  sizes: ["XXS", "XS", "S", "M", "L", "XL", "XXL", "39-43", "44-47", "Taille unique", "400 ml", "4-6 ans", "6-8 ans", "8-10 ans", "10-12 ans"],
  colours: ["N°4", "N°5", "N°6", "N°7", "N°8", "N°9", "N°10", "N°11", "N°13", "N°14", "N°16", "N°21", "Entraîneur"]
};

const ADULT = ["XS", "S", "M", "L", "XL", "XXL"];
const KIDS = ["4-6 ans", "6-8 ans", "8-10 ans", "10-12 ans"];

window.SHOP_PRODUCTS = [
  { id: "maillot-match", name: "Maillot match", cat: "Maillots", price: 60, popularity: 10,
    sizes: ADULT, colours: ["N°4", "N°6", "N°9"], desc: "Maillot de match porté par les joueuses. Description à reprendre du club." },
  { id: "maillot-entrainement", name: "Maillot d'entraînement", cat: "Maillots", price: 45, popularity: 6,
    sizes: ADULT, colours: ["N°5", "N°7"], desc: "Maillot d'entraînement. Description à reprendre du club." },
  { id: "tshirt-supporter", name: "T-shirt supporter", cat: "T-shirts et sweats", price: 25, popularity: 8,
    sizes: ADULT, colours: ["N°5", "N°8"], desc: "T-shirt aux couleurs du club. Description à reprendre du club." },
  { id: "sweat-capuche", name: "Sweat à capuche", cat: "T-shirts et sweats", price: 49, popularity: 7,
    sizes: ADULT, colours: ["N°4", "N°21"], desc: "Sweat à capuche. Description à reprendre du club." },
  { id: "survetement", name: "Survêtement", cat: "Vestes et survêtements", price: 79, popularity: 5,
    sizes: ["XS", "S", "M", "L", "XL"], colours: ["N°10", "N°11"], desc: "Survêtement d'équipe. Description à reprendre du club." },
  { id: "veste-coupe-vent", name: "Veste coupe-vent", cat: "Vestes et survêtements", price: 69, popularity: 4,
    sizes: ["S", "M", "L", "XL"], colours: ["N°13", "N°14"], desc: "Veste coupe-vent. Description à reprendre du club." },
  { id: "tenue-entraineur", name: "Tenue entraîneur", cat: "Entraîneur", price: 55, popularity: 3,
    sizes: ADULT, colours: ["Entraîneur"], desc: "Tenue réservée au staff technique. Description à reprendre du club." },
  { id: "tshirt-enfant", name: "T-shirt enfant", cat: "Enfants", price: 18, popularity: 9,
    sizes: KIDS, colours: ["N°5", "N°16"], desc: "T-shirt pour les plus jeunes supporters. Description à reprendre du club." },
  { id: "echarpe", name: "Écharpe supporter", cat: "Accessoires", price: 15, popularity: 2,
    sizes: ["Taille unique"], colours: ["N°21"], desc: "Écharpe supporter. Description à reprendre du club." },
  { id: "gourde", name: "Gourde 400 ml", cat: "Accessoires", price: 12, popularity: 1,
    sizes: ["400 ml"], colours: ["N°9"], desc: "Gourde aux couleurs du club. Description à reprendre du club." }
];
