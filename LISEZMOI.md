# Médocs

Une petite appli web pour suivre les horaires de Zophren et de Temodal, à installer sur l'iPhone (Safari, puis Partager, puis « Sur l'écran d'accueil »).

- `regles.js` : **tous les délais** (Zophren +2h, Temodal +3h, remanger 2h après le Temodal, les jours de radio, l'alerte à 30 min). On ne modifie que ce fichier si l'ordonnance change.
- Jours sans radio : bouton « Elle a fini de manger », puis tout est calculé.
- Jours de radio : rien n'est calculé, tout se recopie à la main depuis la feuille de l'hôpital (écran Semaine).

## Mise en ligne (GitHub Pages)
Settings, Pages, Source « Deploy from a branch », branche `main`, dossier `/`.

## Synchronisation (Supabase)
1. Créer un projet gratuit sur supabase.com.
2. Dans SQL Editor, coller le contenu de `supabase.sql`, puis Run.
3. Dans Project Settings, API, copier l'URL et la clé `anon` dans `config.js`.
4. Dans l'appli, onglet Partage : copier le lien secret et l'ouvrir sur l'autre iPhone.

Sans configuration, l'appli fonctionne seule sur le téléphone.
