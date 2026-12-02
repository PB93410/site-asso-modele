/**
 * Formules de tarif (facultatif) : `asso.config.js → adhesion.tarifs`.
 * Liste absente ou vide = un seul tarif, `adhesion.tarif`, comme avant.
 *
 * Règles :
 *  - la première formule est la formule par défaut ; son montant devient `adhesion.tarif` ;
 *  - le montant n'est JAMAIS lu depuis le navigateur : le serveur reçoit un identifiant
 *    de formule, le cherche dans la config et en tire le montant ;
 *  - un identifiant inconnu est refusé, jamais remplacé en silence ;
 *  - la surcharge du bureau (onglet REGLAGES, « tarif ») ne concerne que la formule par défaut.
 */

const ID = /^[a-z0-9]+(-[a-z0-9]+)*$/;
export const FORMULES_MAX = 6;

/** Formules valides de la config (les autres sont signalées par `erreursFormules`). */
export function formulesDe(asso) {
  const liste = Array.isArray(asso?.adhesion?.tarifs) ? asso.adhesion.tarifs : [];
  const vus = new Set();
  return liste
    .filter((f) => {
      if (!f || typeof f !== 'object' || formuleInvalide(f) || vus.has(f.id)) return false;
      vus.add(f.id);
      return true;
    })
    .slice(0, FORMULES_MAX)
    .map((f) => ({
      id: String(f.id),
      label: String(f.label).trim(),
      montant: Number(f.montant),
      inclus: String(f.inclus || '').trim(),
    }));
}

function formuleInvalide(f) {
  if (!ID.test(String(f.id || ''))) return 'id';
  const label = String(f.label || '').trim();
  if (!label || label.length > 40 || /[\r\n]/.test(label)) return 'label';
  const m = Number(f.montant);
  const centimes = m * 100;
  if (!Number.isFinite(m) || m <= 0 || m > 9999 || Math.abs(Math.round(centimes) - centimes) > 1e-6) return 'montant';
  if (String(f.inclus || '').length > 120) return 'inclus';
  return '';
}

/** Messages pour `npm run verifier` (liste vide = rien à dire). */
export function erreursFormules(asso) {
  const brut = asso?.adhesion?.tarifs;
  if (brut === undefined || brut === null) return [];
  if (!Array.isArray(brut)) return ['adhesion.tarifs : une liste est attendue.'];
  const out = [];
  if (brut.length > FORMULES_MAX) out.push(`adhesion.tarifs : ${FORMULES_MAX} formules au maximum.`);
  const vus = new Set();
  brut.forEach((f, i) => {
    const n = i + 1;
    if (!f || typeof f !== 'object') return out.push(`adhesion.tarifs[${n}] : un objet { id, label, montant } est attendu.`);
    const bad = formuleInvalide(f);
    if (bad === 'id') out.push(`adhesion.tarifs[${n}].id : lettres minuscules, chiffres et tirets (ex. « couple »).`);
    if (bad === 'label') out.push(`adhesion.tarifs[${n}].label : un nom de 1 à 40 caractères, sur une ligne.`);
    if (bad === 'montant') out.push(`adhesion.tarifs[${n}].montant : un montant en euros, plus grand que zéro (centimes permis).`);
    if (bad === 'inclus') out.push(`adhesion.tarifs[${n}].inclus : 120 caractères au maximum.`);
    if (f.id && vus.has(f.id)) out.push(`adhesion.tarifs[${n}].id « ${f.id} » : déjà utilisé.`);
    vus.add(f.id);
  });
  if (brut.length && !formulesDe(asso).length) out.push('adhesion.tarifs : aucune formule valide.');
  return out;
}

/**
 * Formule demandée → formule et montant à facturer.
 * @param {object} asso config
 * @param {unknown} id identifiant reçu (formulaire) ; vide = formule par défaut
 * @param {{ surcharge?: number }} [opts] surcharge du bureau pour la formule par défaut
 * @returns {{ ok: true, formule: object|null, montant: number } | { ok: false, erreur: string }}
 */
export function resoudreFormule(asso, id, { surcharge = 0 } = {}) {
  const liste = formulesDe(asso);
  // Seul un texte (ou rien) est une demande valide : objet, tableau, nombre… sont refusés.
  if (id != null && typeof id !== 'string') return { ok: false, erreur: 'Formule inconnue. Rechargez la page.' };
  const cle = (id || '').trim();
  if (!liste.length) {
    if (cle) return { ok: false, erreur: 'Formule inconnue. Rechargez la page.' };
    return { ok: true, formule: null, montant: Number(asso?.adhesion?.tarif) || 0 };
  }
  const formule = cle ? liste.find((f) => f.id === cle) : liste[0];
  if (!formule) return { ok: false, erreur: 'Formule inconnue. Rechargez la page.' };
  const parDefaut = formule.id === liste[0].id;
  const s = Number(surcharge);
  const montant = parDefaut && Number.isFinite(s) && s > 0 ? s : formule.montant;
  return { ok: true, formule, montant };
}

const MARQUE = /Formule : ([a-z0-9]+(?:-[a-z0-9]+)*)/g;

/** Texte à ranger dans DETAIL (vide si le site n'a pas de formules). */
export function marqueFormule(formule) {
  return formule?.id ? `Formule : ${formule.id}` : '';
}

/**
 * Identifiant de formule noté dans un DETAIL, ou ''.
 * C'est la DERNIÈRE mention qui compte : le serveur l'écrit après le texte libre de la personne
 * (n° de chèque, jusqu'à 20 caractères), qui pourrait en contenir une fausse.
 */
export function lireFormule(detail) {
  const trouves = [...String(detail || '').matchAll(MARQUE)];
  return trouves.length ? trouves[trouves.length - 1][1] : '';
}
