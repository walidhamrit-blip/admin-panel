# Maison Ocre — Console boutique

Interface de panneau d'administration pour un site e-commerce, réalisée avec Vite, React, TypeScript et Tailwind CSS.

## Fonctionnalités

- **Tableau de bord** : indicateurs clés (CA, commandes, panier moyen, conversion), courbe d'évolution avec comparaison à la période précédente, répartition des ventes par canal, dernières commandes, commandes à traiter, meilleures ventes et alertes de stock.
- **Commandes** : recherche, filtres (statut, canal, paiement, période), tri, sélection multiple, actions groupées, création manuelle, tiroir de détail avec progression, chronologie, notes, numéro de suivi et facture imprimable.
- **Produits** : catalogue en liste ou en grille, ajustement du stock, création/édition, duplication, archivage, suppression.
- **Clients** : segments automatiques (VIP, fidèle, nouveau, à risque), valeur client, historique des commandes, notes et étiquettes.
- **Analyses** : chiffre d'affaires mensuel sur 24 mois, entonnoir de conversion, sources de trafic, ventes par catégorie, carte de chaleur des commandes, performance par canal.
- **Paramètres** : boutique, livraison, paiements, notifications, équipe et données.
- **Recherche rapide** (⌘K / Ctrl+K), notifications, thème clair/sombre, export CSV.

Les données de démonstration sont générées localement et les modifications sont conservées dans le navigateur (`localStorage`). Elles peuvent être réinitialisées depuis **Paramètres → Données**.

## Commandes

```bash
npm install
npm run dev
npm run build
```