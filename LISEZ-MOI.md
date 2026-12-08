# Ma Compta sur iPhone — installation (une seule fois, ~15 min)

Le site est hébergé gratuitement par GitHub Pages. Seul le **code** de l'appli y est
(public mais non modifiable par d'autres). Tes données restent dans **ta Dropbox**, chiffrées.

## 1. Compte GitHub (sur le PC)
1. Va sur github.com → « Sign up », crée ton compte (garde un nom simple, ex. `tom-compta`).
2. Active la double authentification : photo de profil → Settings → Password and authentication → **Enable two-factor authentication** (avec une appli comme Google Authenticator). Garde les codes de récupération.

## 2. Mettre l'appli en ligne
1. En haut à droite « + » → **New repository**. Nom : `ma-compta` · **Public** · Create.
2. Sur la page du dépôt : « uploading an existing file ».
3. Fais glisser **tout le contenu** du dossier « Version iPhone » (index.html, mobile.js, les dossiers fonts, icons, lib…), pas le dossier lui-même. → **Commit changes**.
4. Settings → **Pages** → Source : « Deploy from a branch », Branch : `main` / `(root)` → Save.
5. Après 1 à 2 minutes, l'adresse s'affiche : `https://TON-NOM.github.io/ma-compta/` — note-la.

## 3. Créer l'accès Dropbox
1. Va sur dropbox.com/developers/apps → **Create app**.
2. « Scoped access » → « **Full Dropbox** » → nom : `Ma Compta Tom` (doit être unique) → Create.
3. Onglet **Permissions** : coche `files.metadata.read`, `files.content.read`, `files.content.write` → **Submit**.
4. Onglet **Settings** :
   - « Redirect URIs » : colle l'adresse GitHub Pages exacte (avec le `/` final) → Add.
   - Copie l'**App key** (pas l'App secret, inutile).

## 4. Sur l'iPhone
1. Ouvre l'adresse GitHub Pages dans **Safari**.
2. Colle l'App key → « Se connecter à Dropbox » → autorise.
3. Choisis ton fichier `ma-compta…json` → mot de passe (le même que sur le PC).
4. Bouton Partager → **Sur l'écran d'accueil**. Ouvre ensuite l'appli depuis cette icône (refais l'étape 2 une fois dedans, l'icône a sa propre mémoire).

## Bon à savoir
- Ce que tu saisis sur l'iPhone apparaît sur le PC dès que Dropbox a synchronisé, et inversement (vérification toutes les 30 s).
- Sans réseau : la dernière version reste consultable, les ajouts partent au retour du réseau.
- Verrouillage automatique (1, 5 ou 15 min) dans « Plus ». Mot de passe oublié : clé de secours.
- Les prêts, comptes et catégories se gèrent sur le PC ; l'iPhone sert à consulter, ajouter des opérations et des photos de tickets.
- Pour retirer l'accès d'un téléphone perdu : dropbox.com → Paramètres → Applications connectées → supprimer « Ma Compta ».
- Mise à jour de l'appli : renvoyer les fichiers modifiés sur GitHub (même méthode).
