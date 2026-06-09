# 📊 Visualisateur d'Indicateurs 3D

Une application web pour créer et visualiser des données sur trois axes dans un espace 3D interactif.

> **Stack** : React 18 + Vite + Tailwind CSS v4, Three.js pour le rendu 3D, routing client en `HashRouter`. SPA 100 % statique, persistance via `localStorage`.

## 🚀 Fonctionnalités

- **Création d'indicateurs** : Définissez vos propres axes (ex: Coût, Qualité, Rapidité)
- **Visualisation 3D interactive** : Navigation fluide avec zoom, rotation et panoramique
- **Gestion des points** : Ajoutez des points de données avec coordonnées et couleurs personnalisées
- **Interface admin** : Créez et modifiez vos indicateurs facilement
- **Responsive** : S'adapte à toutes les tailles d'écran

## 🛠️ Développement Local

### Prérequis
- Node.js (version 20 ou plus récente)
- npm

### Installation
```bash
npm install
```

### Démarrage
```bash
npm run dev
```

L'application sera accessible sur `http://localhost:5173`

### Construction
```bash
npm run build
```

## 📦 Déploiement

Déployé sur **Vercel** (import du repo GitHub). Chaque push sur `main` déclenche un déploiement de production ; chaque branche/PR obtient une **preview deployment** dédiée. SPA servie à la racine, fallback géré par `vercel.json`.

Les données sont persistées dans **Supabase** (table `viz3d_indicators`) : lecture publique, écriture réservée aux éditeurs identifiés (Google login + allow-list `viz3d_editors`, RLS).

## 📱 Utilisation

1. **Page d'accueil** : Consultez la liste des indicateurs disponibles
2. **Visualisation** : Cliquez "Voir" pour explorer un indicateur en 3D
3. **Administration** : Cliquez "Modifier" ou "Nouvel indicateur" pour gérer vos données

### Contrôles 3D :
- **Clic gauche + glisser** : Rotation
- **Molette** : Zoom
- **Clic droit + glisser** : Déplacement

## 🎯 Structure des Données

Chaque indicateur contient :
- **3 axes** avec leurs labels (ex: "Coût", "Qualité", "Rapidité")
- **Points de données** avec coordonnées [-10, +10] et couleurs
- **Titre** descriptif

Les données par défaut sont dans `src/data/indicators.ts` ; les modifications de l'utilisateur sont persistées dans le `localStorage` du navigateur.
