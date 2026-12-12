// Données : copie locale + synchronisation Supabase via le lien secret (#k=...).
import { CONFIG } from './config.js';

const LOCAL = 'medocs-jours';

// Change de famille : les données locales appartenaient à l'ancienne clé, on les oublie.
export function changerCle(k) {
  if (localStorage.getItem('medocs-cle') === k) return;
  localStorage.setItem('medocs-cle', k);
  localStorage.removeItem(LOCAL);
}

// Accepte un lien complet (…#k=XXXX) ou la clé seule.
export function extraireCle(texte) {
  const m = String(texte).match(/k=([\w-]{30,})/) || String(texte).trim().match(/^([\w-]{30,})$/);
  return m ? m[1] : null;
}

export function cleFamille() {
  const m = location.hash.match(/k=([\w-]+)/);
  if (m) {
    changerCle(m[1]);
    return m[1];
  }
  let k = localStorage.getItem('medocs-cle');
  if (!k) {
    k = crypto.randomUUID();
    localStorage.setItem('medocs-cle', k);
  }
  return k;
}

const lireLocal = () => JSON.parse(localStorage.getItem(LOCAL) || '{}');
const ecrireLocal = (jours) => localStorage.setItem(LOCAL, JSON.stringify(jours));

const synchroActive = () => CONFIG.supabaseUrl && CONFIG.supabaseCle;

async function rpc(nom, params) {
  const rep = await fetch(`${CONFIG.supabaseUrl}/rest/v1/rpc/${nom}`, {
    method: 'POST',
    headers: {
      apikey: CONFIG.supabaseCle,
      // Les anciennes clés "anon" (JWT, commencent par "eyJ") demandent aussi cet en-tête.
      ...(CONFIG.supabaseCle.startsWith('eyJ') ? { Authorization: `Bearer ${CONFIG.supabaseCle}` } : {}),
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(params),
  });
  if (!rep.ok) throw new Error(`Synchronisation impossible (${rep.status})`);
  return rep.status === 204 ? null : rep.json();
}

export function jours() {
  return lireLocal();
}

export async function chargerDistant() {
  if (!synchroActive()) return lireLocal();
  const lignes = await rpc('lire_jours', { k: cleFamille() });
  const tous = lireLocal();
  for (const l of lignes || []) tous[l.jour] = l.donnees;
  ecrireLocal(tous);
  return tous;
}

export async function enregistrer(cle, donnees) {
  const tous = lireLocal();
  tous[cle] = { ...donnees, modifie: Date.now() };
  ecrireLocal(tous);
  if (synchroActive()) {
    await rpc('ecrire_jour', { k: cleFamille(), j: cle, d: tous[cle] });
  }
}
