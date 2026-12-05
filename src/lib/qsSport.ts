import { SANTE } from '../../asso.derive.js';
import { QS_SPORT_ATTESTATION, QS_SPORT_CERTIFICAT } from './sante.js';

/** Lien vers le PDF du questionnaire (asso.config.js → sante.pdfUrl). Vide = pas de lien. */
export const QS_SPORT_URL = SANTE.pdfUrl;

export { QS_SPORT_ATTESTATION, QS_SPORT_CERTIFICAT };

/**
 * Questions du questionnaire de santé : celles de la fédération, saisies dans asso.config.js → sante.questions.
 * Le modèle n'en fournit aucune et n'en reformule aucune. Les réponses ne quittent jamais le navigateur.
 */
export const QS_SPORT_QUESTIONS: ReadonlyArray<{ periode?: string; texte: string }> = SANTE.questions.map((texte) => ({ texte }));

/** Une réponse par question : true = oui, false = non, null = pas encore répondu. */
export type ReponsesQs = ReadonlyArray<boolean | null>;

/** Ce que le composant transmet au parent : l'issue, ou '' tant qu'elle n'est pas connue. */
export type ValeurQs = typeof QS_SPORT_ATTESTATION | typeof QS_SPORT_CERTIFICAT | '';

/** Issue du questionnaire : au moins un oui → certificat ; tout non → attestation ; sinon rien (incomplet). */
export function resultatQsSport(reponses: ReponsesQs): typeof QS_SPORT_ATTESTATION | typeof QS_SPORT_CERTIFICAT | null {
  if (reponses.some((r) => r === true)) return QS_SPORT_CERTIFICAT;
  if (reponses.length === QS_SPORT_QUESTIONS.length && reponses.every((r) => r === false)) return QS_SPORT_ATTESTATION;
  return null;
}

/** Une réponse change : nouvelles réponses, et valeur à transmettre au parent ('' si l'issue est inconnue). */
export function repondreQs(reponses: ReponsesQs, i: number, oui: boolean): { reponses: ReponsesQs; valeur: ValeurQs } {
  const suite = reponses.map((r, k) => (k === i ? oui : r));
  return { reponses: suite, valeur: resultatQsSport(suite) ?? '' };
}

/**
 * « Répondre Non à toutes les questions » : toutes les réponses passent à Non, sauf s'il y a déjà un Oui (on n'écrase
 * jamais un Oui). Le résultat se déduit de la même règle que les clics individuels.
 */
export function toutNonQs(reponses: ReponsesQs): { reponses: ReponsesQs; valeur: ValeurQs } {
  if (reponses.some((r) => r === true)) return { reponses, valeur: resultatQsSport(reponses) ?? '' };
  const suite = reponses.map(() => false);
  return { reponses: suite, valeur: resultatQsSport(suite) ?? '' };
}

/** Nombre de questions auxquelles on a répondu (Oui ou Non). */
export function nbReponsesQs(reponses: ReponsesQs): number {
  return reponses.filter((r) => r !== null).length;
}

/**
 * Le composant se (re)monte avec une valeur déjà connue du parent (retour à l'étape).
 * - attestation : on sait que tout était non, toutes les réponses reviennent à Non ;
 * - autre valeur : on ne peut pas savoir quelle réponse était oui, on repart d'un questionnaire vierge
 *   et le parent est remis à '' (voir valeurAuMontageQs).
 */
export function reponsesAuMontageQs(valeur: string): ReponsesQs {
  return QS_SPORT_QUESTIONS.map(() => (valeur === QS_SPORT_ATTESTATION ? false : null));
}

/**
 * Retour à l'étape avec des réponses gardées par le parent (en mémoire de la page seulement, jamais dans le
 * navigateur ni envoyées) : on les restaure, y compris un ou plusieurs « Oui » et un questionnaire à moitié rempli.
 * Elles ne servent que si elles collent à la valeur connue du parent (sinon : comportement d'origine).
 */
export function restaurerQs(valeur: string, gardees?: ReponsesQs): { reponses: ReponsesQs; valeur: string } {
  if (gardees && gardees.length === QS_SPORT_QUESTIONS.length) {
    const issue = resultatQsSport(gardees) ?? '';
    if (issue === valeur) return { reponses: gardees, valeur: issue };
  }
  return { reponses: reponsesAuMontageQs(valeur), valeur: valeurAuMontageQs(valeur) };
}

/** Valeur que le parent doit garder après le montage. */
export function valeurAuMontageQs(valeur: string): ValeurQs {
  return valeur === QS_SPORT_ATTESTATION ? QS_SPORT_ATTESTATION : '';
}

export function libelleQsSport(valeur: string): string {
  const v = String(valeur || '').trim();
  if (v === QS_SPORT_ATTESTATION) return 'toutes les réponses sont non (attestation)';
  if (v === QS_SPORT_CERTIFICAT) return 'au moins une réponse oui (certificat médical)';
  if (v === 'Oui') return 'questionnaire fait';
  if (v === 'Non') return 'pas encore';
  return v || '—';
}
