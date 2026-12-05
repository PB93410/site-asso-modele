import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@netlify/blobs', async () => (await import('./fauxBlobs')).fauxBlobs().module);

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
  qs_sport: 'OK',
  cours: 'Gym',
  ...extra,
});
const poster = (body: Record<string, unknown>) => {
  n += 1;
  return traiter({
    httpMethod: 'POST',
    headers: { origin: ASSO.siteUrl.replace(/\/+$/, ''), 'x-nf-client-connection-ip': `10.2.0.${n}` },
    body: JSON.stringify(body),
  } as never);
};
const lignes = async () => (await readSheetValues(getAdherentsSheetId(), getAdherentsTab())) as string[][];

describe('adhésion : issue du questionnaire de santé', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  it.each(['OK', 'Certificat demandé', 'Oui', 'Non'])('« %s » est accepté et rangé tel quel dans QS_SPORT', async (v) => {
    const r = await poster(corps({ qs_sport: v }));
    expect(r.statusCode).toBe(200);
    const entetes = (await lignes())[0];
    const l = (await lignes()).at(-1)!;
    expect(l[entetes.indexOf('QS_SPORT')]).toBe(v);
  });

  it('toute autre valeur est refusée et rien n’est écrit (pas de texte libre dans le Sheet)', async () => {
    const avant = (await lignes()).length;
    for (const qs_sport of ['', 'ok', '=HYPERLINK("http://x")', 'Certificat', 'x'.repeat(300), ['x'], { a: 1 }, 1, null]) {
      const r = await poster(corps({ qs_sport }));
      expect(r.statusCode, JSON.stringify(qs_sport)).toBe(400);
      expect(JSON.parse(r.body).ok).toBe(false);
    }
    expect((await lignes()).length).toBe(avant);
  });

  it('les réponses détaillées envoyées par erreur ne sont ni rangées ni renvoyées', async () => {
    const r = await poster(corps({ qs_sport: 'Certificat demandé', reponses_sante: [true, false], reponses: 'oui oui' }));
    expect(r.statusCode).toBe(200);
    expect(JSON.stringify(await lignes())).not.toContain('reponses_sante');
    expect(r.body).not.toContain('reponses');
  });
});
