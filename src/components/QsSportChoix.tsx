import { useEffect, useId, useState } from 'react';
import {
  QS_SPORT_ATTESTATION,
  QS_SPORT_CERTIFICAT,
  QS_SPORT_QUESTIONS,
  QS_SPORT_URL,
  nbReponsesQs,
  repondreQs,
  restaurerQs,
  resultatQsSport,
  toutNonQs,
  type ReponsesQs,
  type ValeurQs,
} from '../lib/qsSport';
import { ASSO } from '../data/asso';
import { SANTE } from '../../asso.derive.js';

const actif = 'border-brand-black bg-brand-cream';
const inactif = 'border-black/10';
const focus =
  'has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-[#4A90E2] has-[:focus-visible]:outline-offset-2';

type Props = {
  valeur: string;
  onChange: (v: ValeurQs) => void;
  prenom?: string;
  /** Après une tentative de « Continuer » incomplète : repère les questions sans réponse (texte + bordure). */
  signalerManquantes?: boolean;
  /** Réponses gardées par le parent en mémoire de la page, pour un retour à l'étape (jamais stockées ni envoyées). */
  reponsesGardees?: ReponsesQs;
  /** Le parent reçoit les réponses à chaque changement, pour les garder en mémoire de la page. */
  onReponses?: (r: ReponsesQs) => void;
};

/**
 * Questionnaire de santé de la fédération. Le résultat se déduit uniquement des réponses, qui ne vivent que dans
 * l'état React de ce composant : rien n'est stocké ni envoyé. Seule l'issue remonte au parent ; l'écran
 * d'adhésion peut en plus garder les réponses en mémoire de la page pour un retour d'étape.
 */
export default function QsSportChoix({
  valeur,
  onChange,
  prenom,
  signalerManquantes = false,
  reponsesGardees,
  onReponses,
}: Props) {
  const idConfirme = useId();
  const [reponses, setReponses] = useState<ReponsesQs>(() => restaurerQs(valeur, reponsesGardees).reponses);
  // À l'affichage, le parent est aligné sur ce que le composant sait vraiment (retour à l'étape).
  useEffect(() => {
    const attendue = restaurerQs(valeur, reponsesGardees).valeur as ValeurQs;
    if (attendue !== valeur) onChange(attendue);
    // Une seule fois, au montage : la suite passe par repondre().
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const repondre = (i: number, oui: boolean) => {
    const suite = repondreQs(reponses, i, oui);
    setReponses(suite.reponses);
    onReponses?.(suite.reponses);
    onChange(suite.valeur);
  };
  const toutNon = () => {
    const suite = toutNonQs(reponses);
    setReponses(suite.reponses);
    onReponses?.(suite.reponses);
    onChange(suite.valeur);
  };
  const resultat = resultatQsSport(reponses);
  const aUnOui = reponses.some((r) => r === true);
  const nbQuestions = QS_SPORT_QUESTIONS.length;
  const nomAsso = ASSO.nomCourt || ASSO.nom;
  const wa = ASSO.whatsapp
    ? `https://wa.me/${ASSO.whatsapp}?text=${encodeURIComponent(
        `Bonjour, j’envoie une photo du certificat médical${prenom ? ` de ${prenom}` : ''} (moins de 6 mois) pour l’adhésion. ${nomAsso}.`,
      )}`
    : '';
  const mail = ASSO.email
    ? `mailto:${ASSO.email}?subject=${encodeURIComponent('Certificat médical')}&body=${encodeURIComponent(
        `Bonjour,\n\nVoici / suivra une photo du certificat médical${prenom ? ` de ${prenom}` : ''} (moins de 6 mois).\n\nMerci.`,
      )}`
    : '';
  const nomQuestionnaire = SANTE.titre || 'questionnaire de santé';

  return (
    <div className="space-y-4">
      {SANTE.source ? <p className="font-body text-[13px] text-brand-gray">{SANTE.source}</p> : null}
      <p className="font-body text-[16px] text-brand-gray leading-relaxed">
        Répondez aux {nbQuestions} questions du {nomQuestionnaire}. Vos réponses restent sur votre appareil : seul le
        résultat est retenu.
      </p>
      <div className="space-y-2">
        {!aUnOui ? (
          <div className="space-y-1">
            <button
              type="button"
              onClick={toutNon}
              aria-describedby={idConfirme}
              className="inline-flex items-center justify-center min-h-[44px] px-5 rounded-full border-2 border-brand-black bg-white text-brand-black font-semibold text-[16px]"
            >
              Répondre Non à toutes les questions
            </button>
            <p id={idConfirme} className="font-body text-[14px] text-brand-gray">
              Je confirme avoir lu les {nbQuestions} questions.
            </p>
          </div>
        ) : null}
        <p className="font-body text-[14px] text-brand-gray" aria-live="polite" aria-atomic="true">
          {nbReponsesQs(reponses)} sur {QS_SPORT_QUESTIONS.length}
          <span className="sr-only"> questions répondues</span>
        </p>
      </div>
      <div className="space-y-3 sm:space-y-2">
        {QS_SPORT_QUESTIONS.map((q, i) => {
          const manquante = signalerManquantes && reponses[i] === null;
          return (
            <div key={q.texte} className="space-y-1">
              {q.periode && (i === 0 || QS_SPORT_QUESTIONS[i - 1].periode !== q.periode) ? (
                <p className="font-semibold text-[15px] text-brand-black pt-2">{q.periode}</p>
              ) : null}
              <div
                className={`rounded-2xl border-2 p-2 -m-2 ${manquante ? 'border-red-800 bg-red-50' : 'border-transparent'}`}
                data-manquante={manquante ? 'oui' : undefined}
              >
                <fieldset className="flow-root border-0 p-0 m-0">
                  <legend className="float-left w-full sm:w-[calc(100%-11.5rem)] sm:pr-4 font-body text-[16px] text-brand-black leading-relaxed">
                    {i + 1}) {q.texte}
                  </legend>
                  <div className="clear-left sm:clear-none sm:float-right sm:w-44 mt-1 sm:mt-0 flex gap-2">
                    {([true, false] as const).map((oui) => (
                      <label
                        key={String(oui)}
                        className={`flex-1 inline-flex items-center justify-center min-h-[44px] rounded-full border-2 font-semibold cursor-pointer ${focus} ${
                          reponses[i] === oui ? actif : inactif
                        }`}
                      >
                        <input
                          type="radio"
                          name={`qs-sport-${i}`}
                          className="sr-only"
                          checked={reponses[i] === oui}
                          onChange={() => repondre(i, oui)}
                        />
                        {oui ? 'Oui' : 'Non'}
                      </label>
                    ))}
                  </div>
                  {manquante ? (
                    <p className="clear-both pt-2 font-body text-[15px] font-semibold text-red-800">Réponse manquante</p>
                  ) : null}
                </fieldset>
              </div>
            </div>
          );
        })}
      </div>
      <p className="font-body text-[13px] text-brand-gray">
        Les réponses relèvent de la seule responsabilité de l’adhérent.{' '}
        {QS_SPORT_URL ? (
          <a href={QS_SPORT_URL} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            Voir le PDF du questionnaire<span className="sr-only"> (nouvel onglet)</span>
          </a>
        ) : null}
      </p>
      <div className="space-y-2" role="status" aria-live="polite">
        {resultat === null ? (
          <p className="font-body text-[15px] text-brand-gray leading-relaxed">
            Répondez aux {nbQuestions} questions pour connaître la suite.
          </p>
        ) : null}
        {resultat === QS_SPORT_ATTESTATION ? (
          <p className="font-body text-[15px] text-brand-olive-hover leading-relaxed">
            Toutes vos réponses sont non : aucun certificat. Une attestation sur l’honneur sera à signer pour terminer.
          </p>
        ) : null}
        {resultat === QS_SPORT_CERTIFICAT ? (
          <>
            <p className="font-body text-[15px] text-brand-olive-hover leading-relaxed">
              Au moins une réponse est oui : un certificat médical de moins de 6 mois est demandé. Envoyez-en une photo
              au bureau (WhatsApp ou e-mail). Rien n’est publié, le questionnaire lui-même reste chez vous.
            </p>
            {wa ? (
              <a
                href={wa}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center min-h-[48px] w-full px-5 rounded-full bg-whatsapp-to text-white font-semibold"
              >
                Envoyer la photo par WhatsApp
              </a>
            ) : null}
            {mail ? (
              <a href={mail} className="inline-flex items-center justify-center min-h-[44px] w-full font-semibold text-orange-primary underline underline-offset-2">
                {wa ? 'Ou par e-mail au bureau' : 'Envoyer la photo par e-mail au bureau'}
              </a>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
