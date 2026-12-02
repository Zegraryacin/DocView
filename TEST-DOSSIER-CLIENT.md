# Tester le lancement historique Dossier Client

Le viewer reçoit POST /faces/view.faces avec un champ de formulaire jsonDoc. Angular lit le bloc JSON viewer-launch inséré par server.mjs, puis transmet le contexte à Quarkus. Aucun nom de client ni numéro de déclaration de remplacement n'est ajouté dans ViewerComponent.

## Lancer le dépôt public

Dans un terminal à la racine du dépôt :

```powershell
npm ci
npm run build
$env:API_BACK = "http://localhost.ads01.priv:8080/docviewer-service/api"
npm run serve
```

Ouvrir http://localhost:4201/test-dossier-client.html.
Le champ d'adresse est rempli avec l'origine du serveur. Saisir un idFlux réel de test et les informations du dossier, puis cliquer sur Simuler Dossier Client.

Le simulateur ajoute nomClient comme le fait le contexte labelClient de Dossier Client, ouvre /wait.html et soumet jsonDoc après 500 ms. nbId = 0 remet uniquement le focus sur la fenêtre déjà ouverte par cette page. Il simule le protocole de lancement, sans embarquer le WindowManager interne, ni authentifier l'utilisateur.

Pour tester une autre adresse (par exemple https://localhost.ads01.priv:81), cette adresse doit réellement acheminer le POST vers l'adaptateur. Un ngco serve seul ne traite pas ce POST. Une page ouverte directement depuis le disque utilise localhost:4201 par défaut ; conserver le fichier JS à côté du HTML.

## Intégration dans CAP-UP

- Conserver les fournisseurs CoveUse et la configuration du projet interne.
- Copier les fichiers public/wait.html, public/test-dossier-client.html et public/test-dossier-client.js dans le répertoire public servi par le projet.
- Le serveur doit exécuter server.mjs ou une réception équivalente. Pour une compilation située ailleurs, définir VIEWER_DIST avec le chemin du répertoire contenant index.html et les bundles.
- Faire acheminer /faces/view.faces (POST conservé), /wait.html, les bundles et /api vers les services adaptés. Le serveur fourni écoute sur 127.0.0.1:4201 (PORT configurable), en HTTP ; HTTPS relève du reverse proxy existant.
- Le chemin historique complet peut inclure /doc-viewer. Dans ce cas, configurer aussi le préfixe et le base href du déploiement. Le serveur fourni utilise des chemins à la racine.
- Si Dossier Client conserve son ancienne URL, son routage doit pointer vers le nouvel hébergement sans perdre le corps du POST.
- Vérifier l'authentification réelle : un sessionId dans jsonDoc ne remplace pas l'authentification du socle.

## Vérification

Dans le réseau du navigateur, vérifier POST /faces/view.faces, champ jsonDoc, puis POST /api/documents/ais?pj=false avec un corps JSON contenant les mêmes informations. Vérifier les valeurs renvoyées dans DocumentsAis et leur affichage.
Les identifiants fournis par défaut sont illustratifs. Les documents réels nécessitent un idFlux valide et un backend accessible.

Exécuter le test serveur avec :

```powershell
node --test tests/legacy-launch.test.mjs
```

Ce test valide wait.html, la réception du formulaire, l'échappement des données et le rejet d'un format non supporté. Il n'effectue pas d'appel à l'éditique interne.
