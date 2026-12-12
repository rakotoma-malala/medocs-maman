import { REGLES } from './regles.js';

export const ETAPES = [
  { id: 'repas', nom: 'Dernier repas', prise: false },
  { id: 'zophren', nom: 'Zophren', prise: true },
  { id: 'temodal', nom: 'Temodal', prise: true },
  { id: 'remanger', nom: 'Peut remanger', prise: false },
];

export const versMinutes = (hhmm) => {
  if (!hhmm) return null;
  const [h, m] = hhmm.split(':').map(Number);
  return h * 60 + m;
};

export const versHeure = (min) => {
  if (min == null) return '';
  const m = ((min % 1440) + 1440) % 1440;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
};

export const cleJour = (date) => {
  const d = new Date(date);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const estJourRadioParDefaut = (cle) =>
  REGLES.joursRadio.includes(new Date(`${cle}T12:00`).getDay());

// Donne les heures du jour. Jours sans radio : calculées depuis le repas.
// Jours de radio : uniquement ce qui a été saisi à la main, rien n'est calculé.
export function heuresDuJour(jour) {
  if (jour.radio) {
    return {
      repas: jour.repas || '',
      radio: jour.radioHeure || '',
      zophren: jour.zophren || '',
      temodal: jour.temodal || '',
      remanger: jour.remanger || '',
    };
  }
  const r = versMinutes(jour.repas);
  if (r == null) return { repas: '', zophren: '', temodal: '', remanger: '' };
  const t = r + REGLES.temodalApresRepas;
  return {
    repas: jour.repas,
    zophren: versHeure(r + REGLES.zophrenApresRepas),
    temodal: versHeure(t),
    remanger: versHeure(t + REGLES.remangerApresTemodal),
  };
}

// Prises en retard (non cochées, heure dépassée de plus de N minutes).
export function prisesEnRetard(jour, maintenantMin) {
  const h = heuresDuJour(jour);
  return ['zophren', 'temodal'].filter((id) => {
    const m = versMinutes(h[id]);
    return m != null && !jour.pris?.[id] && maintenantMin - m > REGLES.alerteRetardMinutes;
  });
}
