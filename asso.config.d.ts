export interface AssoLieu {
  id: string;
  nom: string;
  rue: string;
  acces?: string;
  /** Si la salle n'est pas dans la ville de l'association. */
  codePostal?: string;
  ville?: string;
  /** Coordonnées GPS (données structurées, plan). */
  lat?: number;
  lon?: number;
}

export interface AssoModules {
  essais: boolean;
  adhesion: boolean;
  bureau: boolean;
  mail: boolean;
  /** Pointage par QR. Absent = désactivé. */
  presences: boolean;
  /** Quiz « Quel cours pour moi ? ». Absent = désactivé. */
  quiz: boolean;
  /** Alertes de dernière minute. Absent = désactivé. */
  alertes: boolean;
  /** File d’attente. Absent = désactivé. */
  listeAttente: boolean;
  /** Carte Apple / Google Wallet. Absent = désactivé. */
  wallet: boolean;
  /** Aides sur l’adhésion. Absent = désactivé. */
  financement: boolean;
  /** Rapport annuel. Absent = désactivé. */
  rapport: boolean;
  /** Attestations PDF. Absent = désactivé. */
  attestations: boolean;
  /** Espace adhérent sans mot de passe. Absent = désactivé. */
  espace: boolean;
  /** Parrainage dans l'espace adhérent. Absent = désactivé. */
  parrainage: boolean;
  /** Mini-sondage après l'essai. Absent = désactivé. */
  sondageEssai: boolean;
  /** Page publique « Le club en chiffres ». Absent = désactivé. */
  clubEnChiffres: boolean;
  /** Checklists de saison du bureau. Absent = désactivé. */
  checklists: boolean;
  /** Mode tablette du forum. Absent = désactivé. */
  tablette: boolean;
  /** Carte consultable sans internet. Absent = désactivé. */
  carteHorsLigne: boolean;
  /** Demande d'avis Google après l'adhésion. Absent = désactivé. */
  demandeAvis: boolean;
  /** E-mail facultatif à l'essai (rappel, merci). Absent = désactivé. */
  essaiMail: boolean;
  /** Inscriptions aux événements. Absent = désactivé. */
  inscriptionsEvenements: boolean;
}

export interface AssoListeAttente {
  capaciteDefaut: number;
  delaiReponseHeures: number;
}

export interface AssoFinancement {
  passSport: number;
  ancvMax: number;
  comiteEntreprise: number;
}

export interface AssoAttestations {
  /** Reçu fiscal : seulement si l’association est éligible. */
  recuFiscal: boolean;
  objet: string;
}

export interface AssoChecklist {
  /** Identifiant stable (minuscules, chiffres, tirets) : sert de clé aux cases cochées. Ne pas le changer en cours de saison. */
  id: string;
  titre: string;
  /** Période, ex. « Fin août, septembre ». */
  quand: string;
  /** qui : « bureau », ou « référent » pour une étape technique ; ou : où cliquer dans le bureau (facultatif). */
  etapes: { id: string; texte: string; qui: 'bureau' | 'référent'; ou?: string }[];
}

export interface AssoConfig {
  /** Fonctions activées. essais / adhesion / bureau / mail : absentes = on. Autres modules : absentes = off. */
  modules?: Partial<AssoModules>;
  nom: string;
  nomCourt: string;
  sigle: string;
  /** Préréglage du questionnaire. Vide = autre / aucun. */
  typeAsso?: string;
  accroche: string;
  slogan: string;
  anneeCreation: string;
  statut: string;
  rna: string;
  siret: string;
  siege: string;
  responsablePublication: string;
  assureur: string;
  ville: string;
  codePostal: string;
  departement: string;
  region: string;
  communesVoisines: string[];
  lieux: AssoLieu[];
  siteUrl: string;
  email: string;
  telephone: string;
  whatsapp: string;
  reseaux: { instagram: string; facebook: string; avisGoogle: string };
  federation: { nom: string; sigle: string; url: string; logo: string };
  adhesion: {
    tarif: number;
    inclus: string;
    essais: number;
    paiementNom: string;
    paiementUrl: string;
    autresPaiements: string[];
    /** IBAN affiché pour le virement (facultatif). */
    iban?: string;
  };
  /**
   * Accueil : phrase si le nombre d’adhérents n’est pas lisible (API publique).
   * Vide = « des adhérents ». Absent = « plus d’une centaine ».
   */
  club?: {
    repliAdherents?: string;
  };
  /**
   * Questionnaire de santé intégré à l'inscription (facultatif). Absent = deux boutons « fait » / « pas encore ».
   * Le texte des questions est celui de votre fédération : le modèle n'en fournit pas.
   * Les réponses restent dans le navigateur ; seule l'issue (OK / Certificat demandé) est transmise.
   */
  sante?: {
    /** Nom court utilisé dans les textes (ex. « questionnaire de santé de la fédération »). */
    titre?: string;
    /** Phrase d'en-tête (ex. « Questionnaire de santé de la Fédération X (sportif majeur). »). */
    source?: string;
    questions: string[];
    /** Lien vers le PDF du questionnaire (https:// ou chemin du site). Vide = pas de lien. */
    pdfUrl?: string;
  };
  listeAttente: AssoListeAttente;
  financement: AssoFinancement;
  attestations: AssoAttestations;
  saison: {
    label: string;
    reprise: string;
    finCampagneEssai: string;
    /** Dernier jour où l'on peut demander un essai (AAAA-MM-JJ). Vide ou absent = toute l'année. */
    finEssais?: string;
    /** Premier jour sans cours de l'été (AAAA-MM-JJ), ou vide. */
    fin: string;
    /** Vacances sans cours : du = premier jour sans cours, reprise = jour où les cours reprennent. */
    pauses: { libelle: string; du: string; reprise: string }[];
    /** Jours fériés où les cours ont lieu quand même. */
    feriesAvecCours: string[];
  };
  couleurs: { primaire: string; primaireHover: string; secondaire: string; secondaireHover: string };
  /** Checklists de saison du bureau (modules.checklists). Absent ou vide = listes par défaut (src/data/checklistsSaison.ts). */
  checklists?: AssoChecklist[];
  logo: string;
  heroImage: string;
  heroAlt: string;
}

declare const ASSO: AssoConfig;
export default ASSO;
