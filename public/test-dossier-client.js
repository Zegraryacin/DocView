'use strict';
const base = document.getElementById('base');
const status = document.getElementById('status');
const launch = document.getElementById('launch');
const form = document.getElementById('launch-form');
base.value = location.protocol === 'file:' ? 'http://localhost:4201' : location.origin;
let viewer = null;
launch.addEventListener('click', () => {
  try {
    const params = JSON.parse(document.getElementById('params').value);
    if (!params || typeof params !== 'object' || Array.isArray(params)) {
      throw new Error('Les paramètres doivent être un objet JSON.');
    }
    // Comme l'appelant historique : zéro remet seulement le focus.
    if (params.nbId !== undefined && params.nbId == '0') {
      if (viewer && !viewer.closed) {
        viewer.focus();
        status.textContent = 'Fenêtre existante activée ; aucun POST envoyé.';
      } else {
        status.textContent = 'Aucune fenêtre ouverte ; aucun POST envoyé (nbId = 0).';
      }
      return;
    }
    const url = new URL(base.value);
    if (!['http:', 'https:'].includes(url.protocol) || url.search || url.hash || url.username || url.password) {
      throw new Error('Indiquer une adresse HTTP(S) de base sans paramètres ni identifiants.');
    }
    const root = url.href.replace(/\/$/, '');
    params.nomClient = document.getElementById('client').value;
    document.getElementById('jsonDoc').value = JSON.stringify(params);
    form.action = root + '/faces/view.faces';
    if (!viewer || viewer.closed) {
      viewer = window.open(root + '/wait.html', 'doc-viewer',
        'scrollbars=1,resizable=1,top=0,left=0,width=' + screen.availWidth +
        ',height=' + Math.max(100, screen.availHeight - 70));
    }
    if (!viewer) throw new Error('Autoriser les fenêtres surgissantes pour ce test.');
    launch.disabled = true;
    status.textContent = 'Fenêtre ouverte. Envoi du formulaire dans 500 ms…';
    setTimeout(() => {
      try {
        form.submit();
        status.textContent = 'Formulaire POST envoyé à ' + form.action +
          '. Vérifiez le viewer et la requête /documents/ais ; ceci ne confirme pas le succès du backend.';
      } finally {
        launch.disabled = false;
      }
    }, 500);
  } catch (error) {
    status.textContent = error instanceof Error ? error.message : 'Erreur de lancement.';
  }
});
