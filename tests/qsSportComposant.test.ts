// @vitest-environment jsdom
import { act, createElement, useEffect, useState } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, describe, expect, it, vi } from 'vitest';

// Questions FICTIVES : le modèle n'embarque aucun texte de fédération.
vi.mock('../asso.derive.js', async (orig) => {
  const m = (await orig()) as Record<string, unknown>;
  return {
    ...m,
    SANTE: {
      actif: true,
      titre: 'Questionnaire de santé',
      source: 'Source fictive',
      questions: ['Question fictive 1 ?', 'Question fictive 2 ?', 'Question fictive 3 ?'],
      pdfUrl: '',
    },
  };
});

import QsSportChoix from '../src/components/QsSportChoix';
import {
  QS_SPORT_ATTESTATION,
  QS_SPORT_CERTIFICAT,
  QS_SPORT_QUESTIONS,
  repondreQs,
  reponsesAuMontageQs,
  resultatQsSport,
  restaurerQs,
  valeurAuMontageQs,
  type ValeurQs,
} from '../src/lib/qsSport';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const N = QS_SPORT_QUESTIONS.length;
let racine: Root | null = null;
let conteneur: HTMLDivElement | null = null;
const parent = { valeur: '' };

afterEach(() => {
  act(() => racine?.unmount());
  conteneur?.remove();
  racine = null;
  conteneur = null;
  window.localStorage.clear();
  window.sessionStorage.clear();
});

function Parent({ initiale }: { initiale: string }) {
  const [v, setV] = useState(initiale);
  useEffect(() => {
    parent.valeur = v;
  }, [v]);
  return createElement(QsSportChoix, { valeur: v, prenom: 'Test', onChange: (nv: ValeurQs) => setV(nv) });
}

async function monter(initiale = '') {
  conteneur = document.createElement('div');
  document.body.appendChild(conteneur);
  racine = createRoot(conteneur);
  await act(async () => {
    racine!.render(createElement(Parent, { initiale }));
  });
}

async function repondre(i: number, oui: boolean) {
  const radios = conteneur!.querySelectorAll<HTMLInputElement>(`input[name="qs-sport-${i}"]`);
  await act(async () => {
    radios[oui ? 0 : 1].click();
  });
}

describe('QsSportChoix (questions fournies par la config)', () => {
  it('affiche les questions de la config, sans réponse au départ', async () => {
    await monter();
    expect(N).toBe(3);
    expect(conteneur!.textContent).toContain('Question fictive 2 ?');
    expect(parent.valeur).toBe('');
  });
  it('tout non : attestation ; un oui : certificat ; correction : retour à vide', async () => {
    await monter();
    for (let i = 0; i < N; i++) await repondre(i, false);
    expect(parent.valeur).toBe(QS_SPORT_ATTESTATION);
    await repondre(1, true);
    expect(parent.valeur).toBe(QS_SPORT_CERTIFICAT);
  });
  it('aucune réponse dans localStorage, sessionStorage ni cookie', async () => {
    await monter();
    for (let i = 0; i < N; i++) await repondre(i, i % 2 === 0);
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
    expect(document.cookie).toBe('');
  });
  it('cibles de 44 px et focus visible', async () => {
    await monter();
    const labels = conteneur!.querySelectorAll('label');
    expect(labels.length).toBe(N * 2);
    for (const l of labels) {
      expect(l.className).toContain('min-h-[44px]');
      expect(l.className).toContain('has-[:focus-visible]:outline');
    }
  });
  it('pas de lien PDF sans pdfUrl, pas de mention de fédération réelle', async () => {
    await monter();
    expect(conteneur!.querySelector('a[href$=".pdf"]')).toBeNull();
    expect(conteneur!.textContent).not.toMatch(/Sport Vitalité|FFEPGV|cerfa|15699/i);
  });
});

describe('fonctions pures', () => {
  it('résultat', () => {
    expect(resultatQsSport([false, false, false])).toBe(QS_SPORT_ATTESTATION);
    expect(resultatQsSport([null, true, null])).toBe(QS_SPORT_CERTIFICAT);
    expect(resultatQsSport([false, null, false])).toBeNull();
    expect(repondreQs(reponsesAuMontageQs(''), 0, false).valeur).toBe('');
  });
  it('montage : seule l’attestation est conservée', () => {
    expect(valeurAuMontageQs(QS_SPORT_ATTESTATION)).toBe(QS_SPORT_ATTESTATION);
    expect(valeurAuMontageQs(QS_SPORT_CERTIFICAT)).toBe('');
    expect(valeurAuMontageQs('Oui')).toBe('');
    expect(restaurerQs(QS_SPORT_CERTIFICAT, [true, false, false]).valeur).toBe(QS_SPORT_CERTIFICAT);
    expect(restaurerQs(QS_SPORT_CERTIFICAT).valeur).toBe('');
  });
});
