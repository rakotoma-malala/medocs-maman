// Toutes les règles de délais sont ici, et seulement ici.
// Si l'oncologue change un délai, on ne modifie que ce fichier.
export const REGLES = {
  // Jours sans radio : délais comptés à partir de la fin du repas.
  zophrenApresRepas: 120, // minutes (2h) — soit 30 min avant le Temodal
  temodalApresRepas: 150, // minutes (2h30)
  remangerApresTemodal: 120, // minutes (2h)
  // Jours de radio par défaut (0 = dimanche … 6 = samedi).
  joursRadio: [1, 2, 3, 4], // lundi à jeudi
  // Alerte de retard pour la famille si une prise n'est pas cochée.
  alerteRetardMinutes: 30,
};
