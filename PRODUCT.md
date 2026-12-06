# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Stack

Site statique HTML/CSS/JS, sans serveur (choix de l'utilisateur). Les comptes et les paiements sont simulés côté navigateur ; un backend sera nécessaire avant la mise en production.

## Users

- Supporters du club qui veulent acheter une place rapidement, surtout depuis leur téléphone.
- Personnes à mobilité réduite qui réservent une place PMR avec un justificatif.
- Visiteurs qui découvrent le club : actualités, effectif, calendrier, infos pratiques.

## Product Purpose

Refonte du site officiel des Béziers Angels (volley-ball, Palais des Sports Béziers Méditerranée). Le site doit servir la billetterie (choix du match, choix de la place sur un plan 3D de la salle, places PMR) et l'information du club (actualités, effectif, calendrier, partenaires). Succès : un billet acheté en moins de deux minutes sur téléphone.

## Positioning

Le plan de salle 3D est dessiné à partir des propres photos de la salle : le visiteur choisit son siège comme dans la salle, pas dans une liste de tribunes.

## Operating Context

- Le visiteur arrive surtout depuis un téléphone, souvent la veille ou le jour du match.
- Les places PMR passent par un justificatif (carte mobilité inclusion, attestation médicale) vérifié par le club.
- Le secrétariat est joignable du lundi au vendredi, 10h–17h.

## Capabilities and Constraints

- Matchs à domicile, effectif, actualités, partenaires, coordonnées : repris du site officiel (décembre 2026).
- Tarifs : placeholders à confirmer. Disponibilités des places : non connues, aucune donnée inventée.
- Paiement et stockage des justificatifs : non branchés (simulation).
- Les comptes sont créés en local dans le navigateur (simulation), sans mot de passe.

## Brand Commitments

- Nom : Béziers Angels (affiché « Béziers Angels », jamais « Busy Angels »).
- Logo fourni : `site/assets/logo.png` (logo_starter.png).
- Couleurs issues du logo et du site officiel : rose `#ff0273`, bleu logo `#1d3f8f`.

## Evidence on Hand

- Photos de la salle : `photos-reference/` (prises par l'utilisateur). Elles servent uniquement au plan 3D de la billetterie et ne sont jamais affichées sur le site.
- Données du site officiel : matchs, effectif, actualités, coordonnées, textes de pages (voir `site/js/data.js` et `site/js/data-content.js`).
- Logos partenaires : 16 présents dans `site/assets/partenaires/`, repris du site officiel. Manquent encore Ibis, Polygone, Perez, McDonald's et Jara (à demander au club).

## Product Principles

- La billetterie passe avant tout le reste sur mobile, sans friction inutile.
- Chaque information vient du club ou est marquée « à confirmer ».
- Un visiteur doit pouvoir choisir sa place sans comprendre ce que veut dire « bloc » ou « zone ».
- Accessibilité d'abord : la place PMR et son justificatif sont visibles, pas cachés dans un menu.

## Accessibility & Inclusion

- Places PMR réservables en ligne avec justificatif.
- Focus clavier visible, plan de salle utilisable au clavier, contrastes de texte ≥ 4,5:1.
- Cible tactile d'au moins 44 px sur téléphone.
