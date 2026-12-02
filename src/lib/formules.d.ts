import type { AssoConfig } from '../../asso.config';

export interface Formule {
  id: string;
  label: string;
  montant: number;
  inclus: string;
}

export const FORMULES_MAX: number;
export function formulesDe(asso: Pick<AssoConfig, 'adhesion'> | { adhesion?: unknown }): Formule[];
export function erreursFormules(asso: { adhesion?: unknown }): string[];
export function resoudreFormule(
  asso: { adhesion?: unknown },
  id: unknown,
  opts?: { surcharge?: number },
): { ok: true; formule: Formule | null; montant: number } | { ok: false; erreur: string };
export function marqueFormule(formule: Pick<Formule, 'id'> | null | undefined): string;
export function lireFormule(detail: unknown): string;
