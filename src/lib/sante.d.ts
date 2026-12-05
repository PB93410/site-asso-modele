export const QS_SPORT_ATTESTATION: 'OK';
export const QS_SPORT_CERTIFICAT: 'Certificat demandé';
export const QS_SPORT_SAISIS: string[];
export const QUESTIONS_MAX: number;
export const QUESTION_LONGUEUR_MAX: number;
export function qsSportSaisi(valeur: unknown): boolean;
export function erreursSante(asso: { sante?: unknown }): string[];
export interface Sante {
  actif: boolean;
  titre: string;
  source: string;
  questions: string[];
  pdfUrl: string;
}
export function santeDe(asso: { sante?: unknown }): Sante;
