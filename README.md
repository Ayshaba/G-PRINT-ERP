# G PRINT — Gestion atelier (React + Supabase + PWA)

Application de gestion pour imprimerie : clients, devis, commandes, production, caisse, stocks, dépenses, documents, équipe.
**Aucune donnée fictive** : tous les chiffres viennent de la base Supabase et se calculent à partir des vraies saisies du client.

## 1. Supabase (base de données)
1. Créez un projet sur supabase.com.
2. **SQL Editor** → collez tout `supabase/schema.sql` → **Run** (tables, numérotation DEV-/CMD-, sécurité par rôle, stockage des fichiers).
3. **Authentication → Users → Add user** : créez le compte du client (email + mot de passe, « Auto Confirm User »).
   Le **premier compte créé devient Administrateur** automatiquement. Les suivants sont « Resp. commercial » par défaut ; l'admin change les rôles dans l'écran *Équipe & Rôles*.
4. **Project Settings → API** : copiez *Project URL* et la clé *anon public*.

## 2. Lancer en local
```bash
cp .env.example .env     # puis renseignez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY
npm install
npm run dev
```

## 3. Déployer sur Netlify
- Poussez le dossier sur GitHub, puis **Add new site → Import from Git** (build `npm run build`, dossier `dist` : déjà dans `netlify.toml`).
- **Site settings → Environment variables** : ajoutez `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, et (facultatif) `VITE_COMPANY_NAME`, `VITE_COMPANY_PHONE`, `VITE_COMPANY_ADDRESS` (utilisés sur les devis imprimés).
- Redéployez. Les routes sont gérées par la redirection `/* → /index.html`.

## 4. PWA (écran d'accueil du téléphone)
- **Android / Chrome** : bouton « Installer l'application » dans le menu, ou menu ⋮ → *Installer l'application*.
- **iPhone / Safari** : Partager → *Sur l'écran d'accueil*.
- Le HTTPS de Netlify suffit. Les données Supabase ne sont jamais mises en cache hors ligne : le client voit toujours ses vrais chiffres (l'application elle-même se charge vite grâce au cache).

## Rôles
Admin (tout) · Commercial (clients, devis, commandes, acomptes) · Graphiste (commandes, production, documents) · Technicien (production, sorties de stock) · Comptable (caisse, dépenses, lecture). La matrice est appliquée côté base (RLS), pas seulement dans l'interface.

## Calculs
- **CA** = somme des commandes (hors annulées) sur la période. **Bénéfice** = CA − dépenses.
- **Encaissements / Caisse du jour** = paiements enregistrés (Wave, Orange Money, espèces, virement).
- **Impayés** = total des commandes − paiements reçus.
- **Stock** : critique si quantité ≤ 50 % du seuil, bas si ≤ seuil.

## Pas encore inclus
Numérotation FAC-/PRO- et factures PDF dédiées (le devis s'imprime en PDF ; la caisse suit les paiements par commande), relances WhatsApp automatiques (le bouton ouvre WhatsApp avec le message prêt), invitation d'utilisateurs depuis l'app (se fait dans Supabase).
