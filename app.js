import { ETAPES, heuresDuJour, cleJour, estJourRadioParDefaut, prisesEnRetard } from './horaires.js';
import { jours, chargerDistant, enregistrer, cleFamille, changerCle, extraireCle } from './stockage.js';
import { CONFIG } from './config.js';

const ecran = document.getElementById('ecran');
let onglet = 'jour';
let erreur = '';

const aujourdhui = () => cleJour(new Date());
const maintenantMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
const heureActuelle = () => { const m = maintenantMin(); return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const dateLongue = (cle) => new Date(`${cle}T12:00`).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });

function jour(cle) {
  return jours()[cle] || { radio: estJourRadioParDefaut(cle), pris: {} };
}

async function sauver(cle, donnees) {
  let ok = true;
  try {
    erreur = '';
    // On garde aussi les heures finales : le Raccourci des alarmes les lit directement.
    await enregistrer(cle, { ...donnees, heures: heuresDuJour(donnees) });
  } catch (e) {
    ok = false;
    erreur = `${e.message}. C'est bien enregistré sur ce téléphone, mais les alarmes n'ont pas pu être mises à jour : réessayer avec le bouton.`;
  }
  afficher();
  return ok;
}

// Lance le Raccourci iPhone qui crée les alarmes dans Horloge.
const lienRaccourci = () => `shortcuts://run-shortcut?name=${encodeURIComponent(CONFIG.nomRaccourci)}`;
const lancerAlarmes = () => { location.href = lienRaccourci(); };

// Enregistre, puis met à jour les alarmes si les heures d'aujourd'hui ont changé.
// Sur iPhone, un champ d'heure ne déclenche "change" qu'à la fermeture de la roue.
async function sauverEtAlarmes(cle, donnees) {
  const ok = await sauver(cle, donnees);
  if (ok && cle === aujourdhui()) lancerAlarmes();
}

const echap = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- Aujourd'hui ----------
function vueJour() {
  const cle = aujourdhui();
  const j = jour(cle);
  const h = heuresDuJour(j);
  const retards = prisesEnRetard(j, maintenantMin());
  const lignes = ETAPES.map((e) => {
    const heure = h[e.id];
    const coche = e.prise ? `
      <button class="coche ${j.pris?.[e.id] ? 'fait' : ''}" data-coche="${e.id}" ${heure ? '' : 'disabled'}>
        ${j.pris?.[e.id] ? '✓ Donné' : 'Donner'}
      </button>` : '';
    return `
      <li class="etape ${retards.includes(e.id) ? 'retard' : ''}">
        <span class="nom">${e.nom}</span>
        <span class="heure">${heure || '—'}</span>
        ${coche}
      </li>`;
  }).join('');

  const radioLigne = j.radio ? `<li class="etape radio"><span class="nom">Radiothérapie</span><span class="heure">${h.radio || '—'}</span></li>` : '';

  const action = j.radio
    ? `<p class="aide">Jour de radio : les heures viennent de l'écran <b>Semaine</b>. On peut les corriger ici.</p>
       <details><summary>Corriger les heures d'aujourd'hui</summary>${formulaireRadio(cle, j)}</details>`
    : j.repas
      ? `<label class="corriger">Elle a fini de manger à
           <input type="time" value="${j.repas}" data-champ="repas" data-jour="${cle}"></label>`
      : `<button class="gros" id="fini">Elle a fini de manger</button>`;

  return `
    <h1>${dateLongue(cle)}</h1>
    <label class="interrupteur"><input type="checkbox" id="radio" ${j.radio ? 'checked' : ''}> Jour de radio</label>
    ${action}
    <ol class="etapes">${radioLigne}${lignes}</ol>
    <a class="gros secondaire" href="${lienRaccourci()}">Mettre à jour les alarmes</a>`;
}

function formulaireRadio(cle, j) {
  const champs = [['radioHeure', 'Radio'], ['repas', 'Dernier repas'], ['zophren', 'Zophren'], ['temodal', 'Temodal'], ['remanger', 'Peut remanger']];
  return `<div class="grille">${champs.map(([id, nom]) => `
    <label>${nom}<input type="time" value="${j[id] || ''}" data-champ="${id}" data-jour="${cle}"></label>`).join('')}</div>`;
}

// ---------- Semaine ----------
function lundiDe(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d;
}

let decalageSemaine = 0;

function vueSemaine() {
  const lundi = lundiDe(new Date());
  lundi.setDate(lundi.getDate() + 7 * decalageSemaine);
  const cles = [...Array(7)].map((_, i) => { const d = new Date(lundi); d.setDate(d.getDate() + i); return cleJour(d); });
  const blocs = cles.map((cle) => {
    const j = jour(cle);
    return `
      <section class="carte">
        <h2>${dateLongue(cle)}</h2>
        <label class="interrupteur"><input type="checkbox" data-radio="${cle}" ${j.radio ? 'checked' : ''}> Jour de radio</label>
        ${j.radio ? formulaireRadio(cle, j) : '<p class="aide">Sans radio : calculé à partir du repas.</p>'}
      </section>`;
  }).join('');
  return `
    <h1>Semaine</h1>
    <div class="navsemaine">
      <button data-semaine="-1">‹ Précédente</button>
      <button data-semaine="1">Suivante ›</button>
    </div>
    <p class="aide">Recopier les heures de la feuille de l'hôpital.</p>
    <button class="gros secondaire" data-copier="${cles[0]}">Copier la semaine d'avant</button>
    ${blocs}`;
}

async function copierSemainePrecedente(lundiCle) {
  const champs = ['radio', 'radioHeure', 'repas', 'zophren', 'temodal', 'remanger'];
  for (let i = 0; i < 7; i++) {
    const d = new Date(`${lundiCle}T12:00`); d.setDate(d.getDate() + i);
    const avant = new Date(d); avant.setDate(avant.getDate() - 7);
    const source = jours()[cleJour(avant)];
    if (!source) continue;
    const cible = jour(cleJour(d));
    const copie = { ...cible };
    for (const c of champs) if (c in source) copie[c] = source[c];
    if (!copie.radio) delete copie.repas; // le repas des jours sans radio se saisit le jour même
    await enregistrer(cleJour(d), { ...copie, heures: heuresDuJour(copie) });
  }
  afficher();
}

// ---------- Historique ----------
function vueHistorique() {
  const tous = jours();
  const cles = Object.keys(tous).sort().reverse();
  if (!cles.length) return '<h1>Historique</h1><p class="aide">Rien pour l\'instant.</p>';
  return `<h1>Historique</h1><ul class="historique">${cles.map((cle) => {
    const j = tous[cle]; const h = heuresDuJour(j);
    const p = (id, nom) => `${nom} ${h[id] || '—'} ${j.pris?.[id] ? '✓' : '✗'}`;
    return `<li><b>${dateLongue(cle)}</b>${j.radio ? ' · radio' : ''}<br>${p('zophren', 'Zophren')} · ${p('temodal', 'Temodal')}</li>`;
  }).join('')}</ul>`;
}

// ---------- Partage ----------
function vuePartage() {
  const lien = `${location.origin}${location.pathname}#k=${cleFamille()}`;
  const synchro = CONFIG.supabaseUrl ? 'Synchronisation active.' : 'Synchronisation pas encore configurée : les données restent sur ce téléphone.';
  return `
    <h1>Partage</h1>
    <p class="aide">${synchro}</p>
    <p class="aide">Ouvrir ce lien sur l'autre iPhone, puis « Ajouter à l'écran d'accueil ». Ne le donner à personne d'autre.</p>
    <textarea readonly class="lien">${echap(lien)}</textarea>
    <button class="gros secondaire" id="copierLien">Copier le lien</button>
    <h2 class="sous-titre">Rejoindre un autre téléphone</h2>
    <p class="aide">Si on t'a envoyé un lien, colle-le ici. Les données de ce téléphone seront remplacées par celles du lien.</p>
    <textarea class="lien" id="lienRecu" placeholder="Coller le lien reçu ici"></textarea>
    <button class="gros" id="rejoindre">Utiliser ce lien</button>`;
}

// ---------- Rendu et événements ----------
function afficher() {
  const vues = { jour: vueJour, semaine: vueSemaine, historique: vueHistorique, partage: vuePartage };
  ecran.innerHTML = (erreur ? `<p class="erreur">${echap(erreur)}</p>` : '') + vues[onglet]();
  document.querySelectorAll('[data-onglet]').forEach((b) =>
    b.toggleAttribute('aria-current', b.dataset.onglet === onglet));
}

document.querySelector('.onglets').addEventListener('click', (e) => {
  const b = e.target.closest('[data-onglet]');
  if (!b) return;
  onglet = b.dataset.onglet;
  afficher();
});

ecran.addEventListener('click', (e) => {
  const cle = aujourdhui();
  if (e.target.id === 'fini') return sauverEtAlarmes(cle, { ...jour(cle), repas: heureActuelle() });
  const coche = e.target.closest('[data-coche]');
  if (coche) {
    const j = jour(cle);
    return sauver(cle, { ...j, pris: { ...j.pris, [coche.dataset.coche]: !j.pris?.[coche.dataset.coche] } });
  }
  const sem = e.target.closest('[data-semaine]');
  if (sem) { decalageSemaine += Number(sem.dataset.semaine); return afficher(); }
  const cop = e.target.closest('[data-copier]');
  if (cop) return copierSemainePrecedente(cop.dataset.copier);
  if (e.target.id === 'copierLien') navigator.clipboard?.writeText(document.querySelector('.lien').value);
  if (e.target.id === 'rejoindre') {
    const k = extraireCle(document.getElementById('lienRecu').value);
    if (!k) { erreur = "Ce lien n'est pas reconnu. Copier le lien complet depuis l'onglet Partage de l'autre téléphone."; return afficher(); }
    changerCle(k);
    onglet = 'jour';
    return rafraichir();
  }
});

ecran.addEventListener('change', (e) => {
  const t = e.target;
  if (t.id === 'radio') return sauverEtAlarmes(aujourdhui(), { ...jour(aujourdhui()), radio: t.checked });
  if (t.dataset.radio) return sauverEtAlarmes(t.dataset.radio, { ...jour(t.dataset.radio), radio: t.checked });
  if (t.dataset.champ) return sauverEtAlarmes(t.dataset.jour, { ...jour(t.dataset.jour), [t.dataset.champ]: t.value });
});


async function rafraichir() {
  // Ne pas redessiner pendant une saisie.
  if (document.activeElement?.tagName === 'INPUT') return;
  try { await chargerDistant(); erreur = ''; } catch (e) { erreur = e.message; }
  afficher();
}

afficher();
rafraichir();
setInterval(rafraichir, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) rafraichir(); });

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js');
