import { describe, expect, it } from 'vitest';
import { ligneReinscription } from '../src/lib/reinscription.js';
import {
  erreursFormules,
  formulesDe,
  lireFormule,
  marqueFormule,
  resoudreFormule,
} from '../src/lib/formules.js';

const base = (tarifs?: unknown) => ({ adhesion: { tarif: 140, ...(tarifs === undefined ? {} : { tarifs }) } });
const DEUX = [
  { id: 'tous-les-cours', label: 'Tous les cours', montant: 140 },
  { id: 'un-cours', label: '1 cours par semaine', montant: 95.5, inclus: 'Un créneau.' },
];

describe('formules de tarif', () => {
  it('sans formules : un seul tarif, comme avant', () => {
    expect(formulesDe(base())).toEqual([]);
    expect(resoudreFormule(base(), '')).toEqual({ ok: true, formule: null, montant: 140 });
    expect(resoudreFormule(base(), undefined)).toMatchObject({ ok: true, montant: 140 });
    expect(marqueFormule(null)).toBe('');
    expect(erreursFormules(base())).toEqual([]);
    expect(erreursFormules(base([]))).toEqual([]);
  });

  it('sans formules, un identifiant reçu est refusé (page périmée ou forgée)', () => {
    expect(resoudreFormule(base(), 'couple').ok).toBe(false);
  });

  it('vide = première formule ; sinon la formule demandée, montant tiré de la config', () => {
    const a = base(DEUX);
    expect(resoudreFormule(a, '')).toMatchObject({ ok: true, montant: 140, formule: { id: 'tous-les-cours' } });
    expect(resoudreFormule(a, ' un-cours ')).toMatchObject({ ok: true, montant: 95.5, formule: { id: 'un-cours' } });
  });

  it('refuse un identifiant inconnu au lieu de le remplacer', () => {
    const a = base(DEUX);
    for (const mauvais of ['couple', 'UN-COURS', '__proto__', 'constructor', '1', { id: 'un-cours' }, ['un-cours']]) {
      expect(resoudreFormule(a, mauvais).ok).toBe(false);
    }
  });

  it('la surcharge du bureau ne touche que la formule par défaut', () => {
    const a = base(DEUX);
    expect(resoudreFormule(a, '', { surcharge: 150 }).montant).toBe(150);
    expect(resoudreFormule(a, 'tous-les-cours', { surcharge: 150 }).montant).toBe(150);
    expect(resoudreFormule(a, 'un-cours', { surcharge: 150 }).montant).toBe(95.5);
    expect(resoudreFormule(a, 'un-cours', { surcharge: 0 }).montant).toBe(95.5);
    expect(resoudreFormule(a, '', { surcharge: Number.NaN }).montant).toBe(140);
    expect(resoudreFormule(a, '', { surcharge: -5 }).montant).toBe(140);
  });

  it('une formule invalide est écartée et signalée', () => {
    const a = base([
      { id: 'ok', label: 'Bon', montant: 100 },
      { id: 'Mauvais Id', label: 'x', montant: 100 },
      { id: 'zero', label: 'Zéro', montant: 0 },
      { id: 'neg', label: 'Négatif', montant: -3 },
      { id: 'centimes', label: 'Trop de décimales', montant: 10.123 },
      { id: 'sans-label', label: '  ', montant: 10 },
      { id: 'multi', label: 'a\nb', montant: 10 },
      { id: 'ok', label: 'Doublon', montant: 100 },
    ]);
    expect(formulesDe(a).map((f) => f.id)).toEqual(['ok']);
    const e = erreursFormules(a);
    expect(e.length).toBe(8); // 6 invalides, 1 doublon, et plus de 6 entrées
    expect(e.join(' ')).toMatch(/déjà utilisé/);
  });

  it('6 formules au maximum', () => {
    const sept = Array.from({ length: 7 }, (_, i) => ({ id: `f${i}`, label: `F${i}`, montant: 10 + i }));
    expect(formulesDe(base(sept))).toHaveLength(6);
    expect(erreursFormules(base(sept)).join(' ')).toMatch(/6 formules au maximum/);
  });

  it('tarifs non liste : signalé', () => {
    expect(erreursFormules(base('oups'))).toHaveLength(1);
  });

  it('la mention dans DETAIL se relit', () => {
    const f = { id: 'un-cours', label: '1 cours', montant: 95, inclus: '' };
    const detail = ['Chèque n° 12', marqueFormule(f), 'Réf. ASE-K7M4QP'].join(' · ');
    expect(lireFormule(detail)).toBe('un-cours');
    expect(lireFormule('Réf. ASE-K7M4QP')).toBe('');
    expect(lireFormule(undefined)).toBe('');
    // Un n° de chèque forgé ne l'emporte pas : la mention du serveur vient après.
    expect(lireFormule(['Chèque n° Formule : un-cours', 'Formule : tous-les-cours', 'Réf. ASE-K7M4QP'].join(' · '))).toBe('tous-les-cours');
  });

  it('la réinscription note la formule, et reste identique sans formules', () => {
    const fiche = { NOM: 'Martin', PRENOM: 'Alice' };
    const champs = { cours: ['Gym'], telephone: '0612345678', adresse: '', code_postal: '', ville: '', mode_paiement: 'Chèque', droit_image: 'Oui', qs_sport: 'Oui', message: '' };
    const avec = ligneReinscription(fiche, champs, { tarif: 95, formule: { id: 'un-cours' }, date: '01/09/2027', reference: 'ASE-K7M4QP', ancienNumero: '' });
    expect(avec[10]).toBe('95');
    expect(avec[11]).toBe('Réinscription · Formule : un-cours · Réf. ASE-K7M4QP');
    const sans = ligneReinscription(fiche, champs, { tarif: 140, date: '01/09/2027', reference: 'ASE-K7M4QP', ancienNumero: '' });
    expect(sans[11]).toBe('Réinscription · Réf. ASE-K7M4QP');
    expect(lireFormule(avec[11])).toBe('un-cours');
  });
});
