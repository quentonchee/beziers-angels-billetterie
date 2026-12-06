# Béziers Angels · maquette du site et de la billetterie 3D

Maquette de refonte du site du club de volley des Béziers Angels, avec une billetterie et un plan 3D du Palais des Sports Béziers Méditerranée.

> Maquette de démonstration : aucun paiement réel, aucune donnée envoyée.

## Lancer en local

```bash
cd site
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000/versions.html pour choisir une des versions de l'interface.

## Contenu

- `site/` : site statique (HTML, CSS, JS). Le plan 3D utilise Three.js et `site/assets/3d/palais-des-sports.glb`.
- `site/css/versions/` : les trois propositions d'interface (Tribune, Billet, Arène).
- `plan-officiel/` : scripts Blender qui reconstruisent la salle d'après le plan officiel et produisent le modèle 3D et les données des sièges.
- `palais des sports.blend` : scène Blender.

Pour reconstruire le modèle, lancer `plan-officiel/arena_build.py` dans Blender. La variable `BA_ROOT` indique le dossier du projet.
