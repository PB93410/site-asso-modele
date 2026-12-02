/**
 * Questionnaire de santé intégré (facultatif) : `asso.config.js → sante`.
 * Absent = les deux boutons « Oui, c'est fait » / « Pas encore », comme avant.
 *
 * Le texte des questions est celui de VOTRE fédération (ou du questionnaire officiel) : le modèle
 * n'en fournit aucun et n'en reformule aucun. Les réponses ne quittent jamais le navigateur ; seule
 * l'issue est transmise puis rangée dans la colonne QS_SPORT :
 *   - OK                 : toutes les réponses sont non (attestation sur l'honneur à signer) ;
 *   - Certificat demandé : au moins un oui (certificat médical à fournir).
 */

export const QS_SPORT_ATTESTATION = 'OK';
export const QS_SPORT_CERTIFICAT = 'Certificat demandé';
/** Valeurs acceptées par le serveur. « Oui » / « Non » : ancien formulaire à deux boutons. */
export const QS_SPORT_SAISIS = ['Oui', 'Non', QS_SPORT_ATTESTATION, QS_SPORT_CERTIFICAT];

export const QUESTIONS_MAX = 20;
export const QUESTION_LONGUEUR_MAX = 500;

export function qsSportSaisi(valeur) {
  return typeof valeur === 'string' && QS_SPORT_SAISIS.includes(valeur.trim());
}

/** Messages pour `npm run verifier` (liste vide = rien à dire ; `sante` absent = rien à dire). */
export function erreursSante(asso) {
  const s = asso?.sante;
  if (s === undefined || s === null) return [];
  if (typeof s !== 'object' || Array.isArray(s)) return ['sante : un objet { questions: [...] } est attendu.'];
  const out = [];
  if (!Array.isArray(s.questions) || !s.questions.length) {
    out.push('sante.questions : la liste des questions de votre fédération est vide (ou supprimez « sante »).');
  } else {
    if (s.questions.length > QUESTIONS_MAX) out.push(`sante.questions : ${QUESTIONS_MAX} questions au maximum.`);
    s.questions.forEach((q, i) => {
      const t = typeof q === 'string' ? q.trim() : '';
      if (!t) out.push(`sante.questions[${i + 1}] : un texte est attendu.`);
      else if (t.length > QUESTION_LONGUEUR_MAX || /[\r\n]/.test(t)) {
        out.push(`sante.questions[${i + 1}] : une seule ligne de ${QUESTION_LONGUEUR_MAX} caractères au maximum.`);
      }
    });
  }
  if (s.pdfUrl && !/^(https:\/\/|\/)[^\s]+$/.test(String(s.pdfUrl))) {
    out.push('sante.pdfUrl : un lien en https:// ou un chemin du site (ex. /documents/questionnaire.pdf).');
  }
  return out;
}

/**
 * Réglages normalisés. `actif` est faux tant que la liste est invalide : le formulaire garde alors
 * les deux boutons plutôt que d'afficher un questionnaire incomplet.
 */
export function santeDe(asso) {
  const s = asso?.sante;
  if (!s || typeof s !== 'object' || erreursSante(asso).length) {
    return { actif: false, titre: '', source: '', questions: [], pdfUrl: '' };
  }
  return {
    actif: true,
    titre: String(s.titre || '').trim(),
    source: String(s.source || '').trim(),
    questions: s.questions.map((q) => q.trim()),
    pdfUrl: String(s.pdfUrl || '').trim(),
  };
}
