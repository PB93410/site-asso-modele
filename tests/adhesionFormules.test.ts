import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@netlify/blobs', async () => (await import('./fauxBlobs')).fauxBlobs().module);
vi.mock('../asso.derive.js', async (orig) => {
  const m = await orig<{ ASSO: { adhesion: Record<string, unknown> } } & Record<string, unknown>>();
  const tarifs = [
    { id: 'tous-les-cours', label: 'Tous les cours', montant: 140 },
    { id: 'un-cours', label: '1 cours par semaine', montant: 95 },
    { id: 'couple', label: 'Couple', montant: 250 },
  ];
  m.ASSO.adhesion.tarifs = tarifs;
  m.ASSO.adhesion.tarif = 140;
  return { ...m, FORMULES: tarifs.map((t) => ({ ...t, inclus: '' })) };
});

const { traiter } = await import('../netlify/functions/adhesion.mjs');
const { readSheetValues, getAdherentsSheetId, getAdherentsTab } = await import('../netlify/functions/_bureau-lib.mjs');
const { ASSO } = await import('../asso.derive.js');

let n = 0;
const corps = (extra: Record<string, unknown> = {}) => ({
  prenom: 'Alice',
  nom: 'Martin',
  telephone: '0612345678',
  email: 'alice@example.fr',
  date_naissance: '01/02/1970',
  mode_paiement: 'Chèque',
  numero_cheque: '123456',
  droit_image: 'Oui',
  qs_sport: 'Oui',
  cours: 'Gym',
  ...extra,
});
const poster = (body: Record<string, unknown>) => {
  n += 1;
  return traiter({
    httpMethod: 'POST',
    headers: { origin: ASSO.siteUrl.replace(/\/+$/, ''), 'x-nf-client-connection-ip': `10.1.0.${n}` },
    body: JSON.stringify(body),
  } as never);
};
const lignes = async () => (await readSheetValues(getAdherentsSheetId(), getAdherentsTab())) as string[][];

describe('adhésion avec plusieurs formules de tarif', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it('formule choisie : montant tiré de la config, formule notée dans DETAIL', async () => {
    const r = await poster(corps({ formule: 'un-cours' }));
    const res = JSON.parse(r.body);
    expect(r.statusCode).toBe(200);
    expect(res.montant).toBe('95');
    const l = (await lignes()).at(-1)!;
    expect(l[10]).toBe('95');
    expect(l[11]).toContain('Formule : un-cours');
  });

  it('sans formule : la formule par défaut', async () => {
    const res = JSON.parse((await poster(corps())).body);
    expect(res.montant).toBe('140');
    expect((await lignes()).at(-1)![11]).toContain('Formule : tous-les-cours');
  });

  it('un montant envoyé par le navigateur est ignoré', async () => {
    const res = JSON.parse((await poster(corps({ formule: 'couple', montant: '1', tarif: 1, prix: 1 }))).body);
    expect(res.montant).toBe('250');
    expect((await lignes()).at(-1)![10]).toBe('250');
  });

  it('formule inconnue ou mal formée : refusée, rien n’est écrit', async () => {
    const avant = (await lignes()).length;
    for (const formule of ['gratuit', 'UN-COURS', '../etc', 'x'.repeat(200), { id: 'couple' }, ['couple'], 7]) {
      const r = await poster(corps({ formule }));
      expect(r.statusCode, JSON.stringify(formule)).toBe(400);
      expect(JSON.parse(r.body).ok).toBe(false);
    }
    expect((await lignes()).length).toBe(avant);
  });
});
