import { describe, expect, it } from 'vitest';
import { erreursSante, qsSportSaisi, santeDe, QS_SPORT_SAISIS } from '../src/lib/sante.js';
import { verifierConfig } from '../scripts/_verifier.mjs';
import { ASSO, MODULES } from '../asso.derive.js';
import { controlerReponses } from '../src/lib/reinscription.js';

// Questions FICTIVES : le modèle n'embarque aucun texte de fédération.
const Q = ['Question fictive A ?', 'Question fictive B ?'];

describe('sante : configuration', () => {
  it('absent : rien à dire, inactif (formulaire à deux boutons conservé)', () => {
    expect(erreursSante({})).toEqual([]);
    expect(santeDe({}).actif).toBe(false);
    expect(santeDe(ASSO).actif).toBe(false);
  });
  it('valide : actif, textes nettoyés', () => {
    const s = santeDe({ sante: { questions: [' A ', 'B'], source: ' Fédé ', pdfUrl: 'https://exemple.fr/q.pdf' } });
    expect(s).toMatchObject({ actif: true, questions: ['A', 'B'], source: 'Fédé', pdfUrl: 'https://exemple.fr/q.pdf' });
  });
  it.each([
    [{ questions: [] }],
    [{ questions: ['ok', ''] }],
    [{ questions: ['deux\nlignes'] }],
    [{ questions: ['x'.repeat(501)] }],
    [{ questions: Array(21).fill('q') }],
    [{ questions: [42] }],
    [{ questions: ['q'], pdfUrl: 'javascript:alert(1)' }],
    [{ questions: ['q'], pdfUrl: 'http://pas-https.fr/q.pdf' }],
    [[]],
  ])('invalide %j : erreur et inactif', (sante) => {
    const asso = { sante } as never;
    expect(erreursSante(asso).length).toBeGreaterThan(0);
    expect(santeDe(asso).actif).toBe(false);
  });
  it('chemin du site accepté pour le PDF', () => {
    expect(erreursSante({ sante: { questions: Q, pdfUrl: '/documents/q.pdf' } } as never)).toEqual([]);
  });
});

describe('sante : valeurs acceptées par le serveur', () => {
  it('liste blanche stricte', () => {
    expect(QS_SPORT_SAISIS).toEqual(['Oui', 'Non', 'OK', 'Certificat demandé']);
    for (const v of ['Oui', 'Non', 'OK', 'Certificat demandé']) expect(qsSportSaisi(v)).toBe(true);
    for (const v of ['', 'oui', 'ok', 'Certificat', '<script>', 'Oui; DROP', undefined, null, 1, ['OK'], { a: 1 }]) {
      expect(qsSportSaisi(v)).toBe(false);
    }
  });
  it('réinscription : mêmes valeurs, rien d\'autre', () => {
    const base = { telephone: '0612345678', cours: ['x'], mode_paiement: 'Espèces', droit_image: 'Oui' };
    const rep = (qs: unknown) => controlerReponses({ ...base, qs_sport: qs }, { modes: ['Espèces'], coursConnus: ['x'] }) as { ok: boolean };
    for (const v of ['Oui', 'Non', 'OK', 'Certificat demandé']) expect(rep(v).ok).toBe(true);
    for (const v of ['', 'n\'importe quoi', 'ok', ['OK']]) expect(rep(v).ok).toBe(false);
  });
});

describe('sante : npm run verifier', () => {
  const run = (asso: object) => verifierConfig(asso as never, MODULES as never, () => true, '2627') as { niveau: string; texte: string }[];
  it('signale une liste vide et accepte une liste valide', () => {
    expect(run({ ...ASSO, sante: { questions: [] } }).some((x) => x.niveau === 'erreur' && /sante\.questions/.test(x.texte))).toBe(true);
    const ok = run({ ...ASSO, sante: { questions: Q } });
    expect(ok.some((x) => /Questionnaire de santé intégré : 2/.test(x.texte))).toBe(true);
  });
});

describe('sante : conservée quand l’outil réécrit asso.config.js', () => {
  it('bloc actif relu à l’identique, apostrophes comprises', async () => {
    const { rendreConfig } = await import('../scripts/_config-gabarit.mjs');
    const fs = await import('node:fs');
    const os = await import('node:os');
    const path = await import('node:path');
    const { pathToFileURL } = await import('node:url');
    const sante = { titre: 'Santé', source: 'Fédé d\'essai', questions: ['L\'une ?', 'Deux'], pdfUrl: '/documents/q.pdf' };
    const src = rendreConfig({ ...ASSO, sante } as never);
    expect(src).toMatch(/^ {2}sante: \{$/m);
    const f = path.join(os.tmpdir(), `sante-${Date.now()}.mjs`);
    fs.writeFileSync(f, src);
    const relu = (await import(pathToFileURL(f).href)).default;
    fs.rmSync(f);
    expect(relu.sante).toEqual(sante);
  });
  it('sans sante : exemple commenté, aucun bloc actif', async () => {
    const { rendreConfig } = await import('../scripts/_config-gabarit.mjs');
    expect(rendreConfig(ASSO as never)).not.toMatch(/^ {2}sante: \{$/m);
  });
});
