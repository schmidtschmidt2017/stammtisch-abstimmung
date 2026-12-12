import { MAX_ARGUMENT_LENGTH } from "@/lib/arguments";
import { HELP_MAX_QUESTION_LENGTH } from "@/lib/help/messages";
import { MAX_ARGUMENTS_PER_SIDE_PER_MEMBER, MAX_OPTIONS_PER_MEMBER } from "@/lib/limits";

import type { Messages } from "./de";

/* 018: Français (specs/018-sprachumschaltung). Mêmes clés que de.ts. */

const SAVE_FAILED = "L'enregistrement a échoué. Réessaie.";
const POLL_GONE = "Ce vote n'existe plus.";

const rateLimit = {
  poll_create: "Tu as déjà créé 5 votes au cours de la dernière heure. Réessaie plus tard.",
  write: "Trop d'actions en peu de temps. Attends un instant et réessaie.",
  ai_summary: "Tu viens de demander plusieurs résumés. Attends quelques minutes.",
  ai_summary_poll: "Ce vote a atteint la limite de résumés par IA pour aujourd'hui. Réessaie dans quelques heures.",
  ai_key_check: "Trop de vérifications en peu de temps. Réessaie plus tard.",
  help_question: "Tu viens de poser plusieurs questions. Attends quelques minutes.",
  help_question_poll: "Ce vote a atteint la limite de questions à l'aide pour aujourd'hui. Réessaie dans quelques heures.",
};

const aiKeyErrors = {
  AI_KEY_INVALID: "Ta clé OpenAI a été refusée – remplace-la dans l'espace organisateur.",
  AI_KEY_NO_QUOTA:
    "Ton crédit ou ta limite de dépenses OpenAI est épuisé. Recharge-le, puis clique sur « Tester » dans l'espace organisateur.",
  AI_KEY_MODEL_MISSING: "Le modèle d'IA nécessaire n'est pas activé pour ton compte OpenAI.",
};

const visibilityChoices = {
  open: { label: "Public", description: "chaque proposition indique qui a voté pour elle." },
  secret: { label: "Secret", description: "tout le monde voit seulement le nombre de voix." },
};

export const fr: Messages = {
  meta: {
    title: "Vote du Stammtisch",
    description: "Votes sans inscription – choisissez ensemble la date et le lieu.",
    imprintTitle: "Mentions légales – Vote du Stammtisch",
    privacyTitle: "Confidentialité – Vote du Stammtisch",
    operatorTitle: "Exploitant",
  },

  common: {
    showOriginal: "Traduit automatiquement · Voir l’original",
    save: "Enregistrer",
    saved: "Enregistré.",
    add: "Ajouter",
    remove: "Retirer",
    cancel: "Annuler",
    copied: "Copié !",
    saveFailed: SAVE_FAILED,
    pollGone: POLL_GONE,
    pollEyebrow: "Vote",
    titleOriginal: "Traduit automatiquement. Original :",
    by: (name: string) => `de ${name}`,
    you: " (toi)",
    votes: (count: number) => `${count} voix`,
    noOptions: "Aucune proposition.",
    nameRequired: "Indique d'abord ton nom.",
    failed: "Ça n'a pas marché. Réessaie.",
    cannotBlock: "Tu ne peux pas bloquer cet auteur.",
  },

  header: {
    defaultTitle: "Vote du Stammtisch",
    logoAlt: "Logo : table ronde avec une coche",
    language: "Langue",
  },

  footer: {
    nav: "Informations légales",
    imprint: "Mentions légales",
    privacy: "Confidentialité",
  },

  notFound: {
    title: "Page introuvable",
    createPoll: "Créer un nouveau vote",
  },

  home: {
    title: "Créer un nouveau vote",
    intro:
      "Prêt en cinq petites étapes – ensuite tu partages le lien, et tes membres peuvent participer sans inscription.",
  },

  wizard: {
    steps: {
      topic: "Sujet",
      options: "Propositions",
      rules: "Règles",
      look: "Apparence",
      review: "Vérifier",
    },
    defaultOrganizer: "Organisateur",
    errors: {
      TITLE_REQUIRED: "Saisis un titre de 3 à 120 caractères.",
      OPTIONS_REQUIRED: (min: number) => `Saisis au moins ${min} propositions.`,
      OPTIONS_DUPLICATE: "Chaque proposition ne peut apparaître qu'une fois – modifie ou retire les doublons.",
      UNKNOWN: "Une erreur s'est produite. Réessaie.",
    },
    forward: "Suivant",
    toReview: "Retour à la vérification",
    back: "Retour",
    create: "Créer",
    creating: "Création…",
    progressLabel: "Étapes",
    stepNumber: (step: number) => `Étape ${step} : `,
    stepDone: " (terminée)",
    stepOf: (step: number, total: number) => `Étape ${step} sur ${total}`,
    topic: {
      description: "De quoi s'agit-il ? Le titre s'affiche en grand au-dessus du vote.",
      titleLabel: "Titre du vote",
      titlePlaceholder: "Où ira notre prochaine sortie ?",
      titleHint: "3 à 120 caractères.",
      nameLabel: "Ton nom en tant qu'organisateur (facultatif)",
      namePlaceholder: "Ton nom",
      nameHint: "Affiché à côté de tes propositions de départ. Laisser vide = « Organisateur ».",
    },
    options: {
      description: "Avec quoi le vote commence-t-il ? Les participants pourront ajouter leurs propres propositions.",
      legend: "Propositions de départ",
      option: (number: number) => `Proposition ${number}`,
      removeOption: (number: number) => `Retirer la proposition ${number}`,
      duplicate: "Figure déjà plus haut.",
      add: "Ajouter une proposition",
      count: (count: number) => (count === 1 ? "1 proposition" : `${count} propositions`),
      minNeeded: (min: number) => ` – au moins ${min} nécessaires`,
    },
    rules: {
      description: "Quand le vote se termine-t-il, et qui voit pour quoi chacun a voté ?",
      endLabel: "Fin du vote (facultatif)",
      presetsLabel: "Choix rapide de la fin",
      presets: {
        none: "Pas de fin",
        tomorrow: (time: string) => `Demain ${time}`,
        in3days: "Dans 3 jours",
        in1week: "Dans 1 semaine",
      },
      endIncomplete: "Saisis la date et l'heure complètes – ou choisis « Pas de fin ».",
      endsOn: "Se termine le {end}.",
      noEnd: "Pas de fin – le vote reste ouvert jusqu'à ce que tu le termines dans l'espace organisateur.",
      endHint:
        "Heure allemande. Ensuite, plus personne ne peut voter ni ajouter quoi que ce soit ; le résultat reste visible. 6 mois au maximum.",
      visibilityLegend: "Qui voit pour quoi chacun a voté ?",
      visibility: visibilityChoices,
      visibilityHint: "Modifiable dans l'espace organisateur jusqu'au premier vote.",
    },
    look: {
      description: "Facultatif : le nom de la page de ton vote.",
      label: "Titre de la page (facultatif)",
      hint: (defaultTitle: string) =>
        `Affiché dans l'en-tête et dans l'onglet du navigateur. Laisser vide = « ${defaultTitle} ».`,
      preview: "Aperçu de l'en-tête",
      imagesHint: "Tu pourras changer le logo et l'image de fond ensuite dans l'espace organisateur.",
    },
    review: {
      description: "Tout est bon ? « Modifier » te ramène à l'étape.",
      edit: "Modifier",
      editSection: (section: string) => `Modifier ${section}`,
      title: "Titre",
      organizer: "Organisateur",
      end: "Fin",
      votes: "Voix",
      siteTitle: "Titre de la page",
      isDefault: " (par défaut)",
      noEnd: "Pas de fin",
      invalidDate: "Date invalide",
      privacy: (months: number) =>
        `Le titre, le titre de la page, les options et ton nom sont enregistrés et visibles par toute personne ayant le lien. Le vote est supprimé automatiquement au bout de ${months} mois.`,
    },
  },

  poll: {
    notFoundTitle: "Vote introuvable",
    notFoundText: "Le lien n'est pas valide ou le vote a été supprimé.",
    adminInvalid: "Ce lien d'administration n'est pas valide.",
    toPoll: "Aller au vote",
    participationLink: "Lien de participation",
    participationHint:
      "Envoie ce lien à tous les participants du vote, par exemple par WhatsApp. Avec lui, ils peuvent voter, faire des propositions et écrire des arguments.",
    copyLabel: (label: string) => `Copier : ${label}`,
    copyLink: "Copier le lien",
    result: "Résultat",
  },

  status: {
    ended: "Ce vote est terminé.",
    now: "Maintenant :",
    endedAt: "Terminé le {end}",
    endsAt: "Se termine le {end}",
    readOnly: "Tout reste visible, mais on ne peut plus rien ajouter.",
  },

  pollEnd: {
    END_INVALID: "Saisis une date et une heure valides.",
    END_IN_PAST: "La fin doit être dans le futur.",
    END_TOO_FAR: "La fin peut être au maximum dans 6 mois.",
    POLL_ENDED: "Ce vote est terminé – on ne peut plus rien ajouter.",
    BLOCKED: "L'organisateur t'a bloqué pour ce vote. Tu peux tout voir, mais tu ne peux plus rien ajouter.",
  },

  rateLimit,

  limits: {
    optionsRemaining: (remaining: number) =>
      `Tu peux encore faire ${remaining} propositions sur ${MAX_OPTIONS_PER_MEMBER}.`,
    optionsExhausted: `Tu as fait tes ${MAX_OPTIONS_PER_MEMBER} propositions.`,
    optionLimitReached: `Tu as déjà fait ${MAX_OPTIONS_PER_MEMBER} propositions – tu ne peux pas en faire plus.`,
    argumentsRemaining: (contra: number, pro: number) =>
      `Tu peux encore écrire ici ${contra} arguments contre et ${pro} arguments pour.`,
    argumentsExhausted: `Tu as écrit ici tes ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} arguments contre et tes ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} arguments pour.`,
    argumentLimitReached: {
      contra: `Tu as déjà écrit ici ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} arguments contre – tu ne peux pas en écrire plus.`,
      pro: `Tu as déjà écrit ici ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} arguments pour – tu ne peux pas en écrire plus.`,
    },
  },

  nameDialog: {
    label: "Indique d'abord ton nom",
    introOpen:
      "Ensuite tu pourras faire des propositions et voter. Ton nom apparaît à côté de tes options – et comme le vote est public, aussi à côté des propositions pour lesquelles tu votes. Aucun compte nécessaire.",
    introSecret:
      "Ensuite tu pourras faire des propositions et voter. Ton nom apparaît à côté de tes options. Le vote est secret : personne ne voit pour quoi tu votes. Aucun compte nécessaire.",
    placeholder: "Ton nom",
    submit: "Continuer",
    nameRequired: "Saisis un nom.",
    privacy:
      "Ton nom est enregistré et visible par toute personne ayant le lien. L'exploitant reçoit un e-mail avec ton nom et l'heure. Un pseudo convient aussi.",
  },

  addOption: {
    TEXT_REQUIRED: "Saisis une proposition.",
    UNKNOWN: "La proposition n'a pas pu être enregistrée. Réessaie.",
    placeholder: "Ajouter ta propre proposition",
    label: "Ta propre proposition",
  },

  options: {
    argumentsTip:
      "💬 Dis ce qui parle pour ou contre : pour chaque proposition, tu peux écrire des arguments pour et contre, et approuver d’autres arguments.",
    confirmDelete: "Vraiment supprimer cette proposition ? Ses voix et ses arguments seront perdus.",
    confirmBlock: "Bloquer l'auteur de cette proposition ? Cette personne ne pourra plus rien ajouter.",
    voted: (names: string) => `Ont voté : ${names}`,
    deleteOption: "Supprimer la proposition",
    blockAuthor: "Bloquer l'auteur",
    ranking: (total: number) =>
      `Classement · par nombre de voix · ${total} voix au total · se met à jour automatiquement`,
    saving: "Enregistrement…",
    saveVotes: "Enregistrer mes voix",
  },

  visibility: {
    notice: {
      open: "Vote public : tout le monde voit qui a voté pour quoi.",
      secret: "Vote secret : seul le nombre de voix est affiché.",
    },
    heading: "Public ou secret",
    legend: "Qui voit pour quoi chacun a voté ?",
    choices: visibilityChoices,
    changeable: "Modifiable jusqu'au premier vote.",
    locked: "Fixé car des votes ont déjà eu lieu – ainsi personne ne devient visible après coup.",
    VOTES_EXIST: "Des votes ont déjà eu lieu – ce réglage ne peut plus être modifié.",
    FORBIDDEN: "Seul l'organisateur peut modifier cela.",
  },

  arguments: {
    write: { pro: "+ Argument pour", contra: "− Argument contre" },
    noneYetCta: "Pas encore d’arguments – écris le premier !",
    side: { pro: "Pour", contra: "Contre" },
    sideArguments: { pro: "Arguments pour", contra: "Arguments contre" },
    NAME_REQUIRED: "Indique d'abord ton nom.",
    GONE: "Cet argument a été supprimé entre-temps.",
    OPTION_GONE: "Cette option n'existe plus. Recharge la page.",
    SIDE_REQUIRED: "Choisis Contre ou Pour.",
    TEXT_REQUIRED: "Saisis un argument.",
    TEXT_TOO_LONG: `L'argument peut compter au maximum ${MAX_ARGUMENT_LENGTH} caractères.`,
    confirmDelete: "Vraiment supprimer cet argument ? Les approbations seront perdues.",
    confirmBlock: "Bloquer l'auteur de cet argument ? Cette personne ne pourra plus rien ajouter.",
    blocked: (name: string) => `${name} est maintenant bloqué.`,
    title: "Arguments",
    counts: (contra: number, pro: number) => `· ${contra} contre · ${pro} pour`,
    collapse: "Replier",
    expand: "Déplier",
    none: "Pas encore d'arguments",
    chooseSide: "Choisir Contre ou Pour",
    placeholder: "Ton argument",
    label: "Argument",
    delete: "Supprimer",
    block: "Bloquer",
    agreed: "D'accord ✓",
    agree: "Je suis d'accord",
  },

  organizer: {
    steps: {
      label: "Gestion",
      share: { name: "Partager", description: "Liens et résultats actuels pour ton groupe." },
      rules: { name: "Déroulement", description: "Secret ou ouvert, fin et e-mail du résultat." },
      look: { name: "Apparence", description: "Titre, logo et image de fond." },
      moderation: { name: "Modération", description: "Masquer des mots et bloquer des participants." },
      ai: { name: "IA et aide", description: "Ta propre clé OpenAI et questions à l’aide." },
    },
    badge: "Tu es l'organisateur",
    adminLink: "Lien d'administration",
    adminHint:
      "Avec ce lien, tu es l'organisateur sur n'importe quel appareil. Ne le partage pas – partage seulement le lien de participation ci-dessus.",
    ownWordsTitle: "Tes propres mots filtrés (facultatif)",
    ownWordsHint:
      "En plus de la liste de base, ces mots sont affichés uniquement avec des astérisques dans ton vote. Touche un mot pour le retirer.",
  },

  share: {
    result: "Partager le résultat",
    interim: "Partager l'état actuel",
    hint: "Toutes les propositions avec leurs voix et le lien – à coller dans le groupe.",
    copyText: "Copier le texte",
    whatsapp: "Partager via WhatsApp",
    resultHead: (title: string) => `Résultat : ${title}`,
    endedAt: (date: string) => `Terminé le ${date}`,
    interimHead: (title: string) => `État actuel : ${title}`,
    asOf: (date: string) => `Au ${date}`,
  },

  pollEndForm: {
    heading: "Fin du vote",
    current: (end: string) => `Actuellement : ${end}`,
    currentNone: "Actuellement : aucune fin fixée",
    newEnd: "Nouvelle fin (heure allemande)",
    confirmEndNow: "Terminer le vote maintenant ? Ensuite, plus personne ne pourra rien ajouter.",
    endNow: "Terminer maintenant",
    clearEnd: "Supprimer la fin",
    FORBIDDEN: "Seul l'organisateur peut modifier la fin.",
  },

  mailForm: {
    heading: "Résultat par e-mail (facultatif)",
    sendsTo: "Le résultat est envoyé à {email}. Personne d'autre ne voit l'adresse.",
    intro:
      "Saisis ton adresse et tu recevras à la fin le résultat avec toutes les voix et tous les arguments. Personne d'autre ne voit l'adresse.",
    needsEnd: "L'e-mail est envoyé dès que le vote se termine – fixe une fin pour cela.",
    sentAt: (date: string) => `E-mail du résultat envoyé le ${date}.`,
    mailLanguage: (language: string) =>
      `Langue de l'e-mail : ${language} – elle suit la langue réglée au moment de l'enregistrement.`,
    label: "Adresse e-mail",
    placeholder: "nom@exemple.fr",
    removeAddress: "Supprimer l'adresse",
    EMAIL_INVALID: "Saisis une adresse e-mail valide.",
    FORBIDDEN: "Seul l'organisateur peut modifier l'adresse.",
  },

  aiSummary: {
    heading: "Résumé par IA",
    writing: "L'IA écrit…",
    again: "Résumer à nouveau",
    request: "✨ Résumer",
    intro: "Une IA résume en quelques phrases toutes les propositions, voix et arguments.",
    wait: "L'IA lit toutes les propositions et tous les arguments – cela prend en général une dizaine de secondes, parfois jusqu'à une minute.",
    disclaimer: "Créé par une IA – peut contenir des erreurs. Visible uniquement par toi.",
    categories: {
      clear_favorite: "Favori net",
      close_race: "Course serrée",
      controversial: "Controversé",
      low_participation: "Encore peu de participation",
      unknown: "Résumé",
    },
    fixed: {
      low_participation:
        "Il est encore trop tôt pour un résumé : il n'y a que quelques voix pour l'instant. Quand davantage de personnes auront voté, ça vaudra la peine de réessayer.",
      unknown: "L'IA n'a pas pu classer ce vote pour le moment. Réessaie plus tard.",
    },
    errors: {
      NOT_FOUND: POLL_GONE,
      RATE_LIMITED: rateLimit.ai_summary,
      POLL_LIMIT: rateLimit.ai_summary_poll,
      UNAVAILABLE: "Le résumé par IA n'est pas disponible pour le moment. Réessaie plus tard.",
      ...aiKeyErrors,
    },
  },

  aiKey: {
    heading: "Résumé par IA : ta propre clé OpenAI (facultatif)",
    hint:
      "Le résumé par IA passe normalement par notre propre service d'IA. S'il n'est pas joignable, l'application utilise ta clé OpenAI à la place. Les frais sont alors facturés sur ton compte OpenAI – même quand des participants cliquent sur « Résumer ». Chaque vote est limité à 20 résumés en 24 heures.",
    dataHint:
      "Si ta clé est utilisée, le titre, les propositions, le nombre de voix et les arguments avec les noms affichés des participants sont envoyés à OpenAI (États-Unis) via ton compte OpenAI. N'enregistre la clé que si cela convient à ton groupe.",
    tip:
      "Astuce : crée de préférence chez OpenAI une clé de projet dédiée avec une limite de dépenses, désactive le partage de données avec OpenAI (Data sharing) et révoque la clé quand le vote est terminé. La clé est enregistrée chiffrée et ne peut plus être affichée, même pour toi.",
    keyLabel: "Clé OpenAI",
    consent: "J'ai lu l'avertissement et je suis responsable de l'utilisation de mon compte OpenAI.",
    saveAndCheck: "Enregistrer et vérifier",
    test: "Tester",
    replace: "Remplacer",
    confirmRemove: "Vraiment supprimer la clé ?",
    checking: "Vérification de la clé auprès d'OpenAI…",
    revoked: "Ta clé a été supprimée pour des raisons de sécurité. Révoque-la dans ton compte OpenAI.",
    stored: (hint: string) => `Enregistrée : ${hint}`,
    unusable: "La clé ne peut pas être utilisée pour le moment – saisis-la à nouveau",
    savedOn: (date: string) => `enregistrée le ${date}`,
    checkedOn: (date: string) => `vérifiée le ${date}`,
    status: {
      valid: "fonctionne",
      unchecked: "pas encore vérifiée",
      invalid: "refusée par OpenAI – remplace-la",
      no_quota: "crédit ou limite de dépenses OpenAI épuisé – clique sur « Tester » après la recharge",
      model_missing: "modèle nécessaire indisponible sur le compte",
    },
    messages: {
      SAVED_VALID: "Enregistrée et vérifiée – la clé fonctionne.",
      SAVED_UNCHECKED:
        "Enregistrée. OpenAI n'a pas pu vérifier la clé pour le moment. Teste-la plus tard avec « Tester » – elle n'est utilisée que si notre service d'IA tombe en panne.",
      SAVED_MODEL_MISSING: "Enregistrée. Remarque : le modèle d'IA nécessaire n'est pas activé pour ce compte OpenAI.",
      TEST_VALID:
        "La clé fonctionne. Ce test ne peut pas vérifier si ton crédit suffit. Cela ne se voit que lorsque la clé est utilisée pendant une panne.",
      TEST_UNCHECKED: "OpenAI n'est pas joignable pour le moment. Teste à nouveau plus tard.",
      TEST_MODEL_MISSING: "Remarque : le modèle d'IA nécessaire n'est pas activé pour ce compte OpenAI.",
      REMOVED: "Clé supprimée. Révoque-la de préférence aussi dans ton compte OpenAI.",
      CONSENT_MISSING: "Confirme d'abord l'avertissement sur l'utilisation de ton compte OpenAI.",
      KEY_FORMAT:
        "Cela ne ressemble pas à une clé OpenAI. Elle commence par « sk- » et ne contient pas d'espaces. Copie-la de préférence à nouveau depuis ton compte OpenAI.",
      KEY_ADMIN: "N'utilise pas de clé d'administration, mais une clé de projet normale.",
      KEY_REJECTED: "OpenAI a refusé cette clé. Vérifie-la.",
      NO_KEY: "Aucune clé n'est enregistrée.",
      CHECK_LIMITED: rateLimit.ai_key_check,
      STORAGE_UNAVAILABLE: "La clé ne peut pas être enregistrée pour le moment. Réessaie plus tard.",
      FORBIDDEN: "Seul l'organisateur peut modifier la clé.",
      NOT_FOUND: POLL_GONE,
      RATE_LIMITED: rateLimit.write,
      UNKNOWN: SAVE_FAILED,
    },
  },

  help: {
    heading: "Demander de l'aide",
    intro:
      "Pose une question sur l'utilisation de l'application ou sur la confidentialité – la réponse vient de notre manuel et de la politique de confidentialité.",
    questionLabel: "Ta question",
    placeholder: "p. ex. Comment terminer le vote plus tôt ?",
    ask: "Demander",
    yourQuestion: (question: string) => `Ta question : ${question}`,
    sources: "Sources",
    sourcesInGerman: "Le manuel et la politique de confidentialité sur lesquels s'appuie l'aide sont en allemand.",
    docTitles: { handbuch: "Manuel du produit", datenschutz: "Politique de confidentialité" },
    refusal:
      "L'aide du Vote du Stammtisch ne dit rien à ce sujet. Reformule la question ou consulte les mentions légales ou la politique de confidentialité.",
    aiLabel: "Créé par une IA – peut contenir des erreurs.",
    privacyNotice:
      "Ta question est envoyée à OpenAI avec ta clé OpenAI et te coûte une fraction de centime. N'indique pas de données personnelles.",
    wait: "L'aide cherche dans le manuel et la politique de confidentialité…",
    errors: {
      FORBIDDEN: "Seul l'organisateur peut utiliser l'aide.",
      NOT_FOUND: POLL_GONE,
      QUESTION_EMPTY: "Saisis d'abord une question.",
      QUESTION_TOO_LONG: `La question est trop longue – ${HELP_MAX_QUESTION_LENGTH} caractères au maximum.`,
      RATE_LIMITED: rateLimit.help_question,
      NO_KEY: "Enregistre ta clé OpenAI ci-dessus pour utiliser l'aide.",
      ...aiKeyErrors,
      EMBEDDING_MODEL_MISSING:
        "Ta clé OpenAI n'a pas le droit d'utiliser le modèle de recherche « text-embedding-3-small ». Active-le dans ton projet OpenAI ou utilise une autre clé.",
      POLL_LIMIT: rateLimit.help_question_poll,
      UNAVAILABLE: "L'aide n'est pas disponible pour le moment. Réessaie plus tard.",
    },
  },

  blocked: {
    heading: "Participants bloqués",
    none: "Personne n'est bloqué. Tu peux bloquer quelqu'un depuis chaque proposition ou argument qui n'est pas le tien.",
    unblock: "Débloquer",
  },

  words: {
    WORD_TOO_SHORT: "Le mot doit compter au moins 2 caractères.",
    WORD_TOO_LONG: "Le mot peut compter au maximum 40 caractères.",
    WORD_EXISTS: "Le mot figure déjà sur la liste.",
    TOO_MANY_WORDS: "50 mots personnels sont déjà enregistrés.",
    FORBIDDEN: "Non autorisé.",
    removeWord: (word: string) => `Retirer ${word}`,
    placeholder: "Ajouter un mot",
    label: "Mot filtré",
    show: "Afficher les mots filtrés",
    explain:
      "Ces mots sont affichés sur cette page uniquement avec des astérisques – aussi à l'intérieur d'autres mots, en majuscules comme en minuscules.",
    global: "Pour tous les votes",
    poll: "En plus, dans ce vote",
  },

  images: {
    NOT_AN_IMAGE: "Choisis une image (JPG, PNG ou WebP).",
    TOO_LARGE: "L'image reste trop grande même réduite. Choisis-en une autre.",
    EMPTY: "Choisis une image.",
    FORBIDDEN: "Seul l'organisateur peut modifier l'image.",
    UNKNOWN: "L'envoi a échoué. Réessaie.",
    hintergrund: {
      heading: "Image de fond (facultatif)",
      hint: "Ou télécharge ta propre image. Choisis uniquement des images dont tu as les droits et qui conviennent à tous.",
      saved: "Image de fond enregistrée.",
      removed: "Image de fond retirée – le vote n'en a plus.",
      choose: "Choisir une image de fond",
      remove: "Retirer ta propre image",
      pickHint: "Choisis un motif ou « Pas d'image ». Le choix s'applique tout de suite à tous les participants.",
      none: "Pas d'image",
      presets: { abendrot: "Coucher de soleil", wald: "Forêt brumeuse", lichter: "Lumières du soir", wellen: "Vagues pastel" },
      ownActive: "Actuellement active : ta propre image. Un motif la remplace.",
    },
    logo: {
      heading: "Logo (facultatif)",
      hint: "Remplace le logo en haut à droite de ce vote pour tous les participants. Idéalement une image carrée dont tu as les droits.",
      saved: "Logo enregistré.",
      removed: "Logo retiré – le logo par défaut est de retour.",
      choose: "Choisir un logo",
      remove: "Retirer le logo",
    },
    uploading: "Envoi en cours…",
    other: "Choisir une autre image",
    upload: "Envoyer une image",
  },

  siteTitle: {
    heading: "Titre de la page et de l'onglet",
    hint: (defaultTitle: string) =>
      `Affiché dans l'en-tête et dans l'onglet du navigateur de ce vote. Vide = « ${defaultTitle} ».`,
    label: "Titre de la page",
    restore: "Rétablir la valeur par défaut",
    SITE_TITLE_TOO_LONG: (max: number) => `Le titre de la page peut compter au maximum ${max} caractères.`,
    FORBIDDEN: "Seul l'organisateur peut modifier le titre de la page.",
  },

  operator: {
    noAccess: "Pas d'accès",
    invalidLink: "Ce lien d'exploitant n'est pas valide.",
    onlyViaLink: "Cette page n'est accessible que par le lien d'exploitant.",
    eyebrow: "Exploitant",
    heading: "Filtre de mots",
    globalTitle: (count: number) => `Liste de base pour tous les votes (${count})`,
    globalHint:
      "Ces mots sont affichés avec des astérisques dans tous les votes, aussi à l'intérieur d'autres mots. Touche un mot pour le retirer. N'ajoute que des mots sans ambiguïté.",
  },

  mail: {
    subject: (title: string) => `Résultat : ${title}`,
    ended: "Le vote « {title} » est terminé ({end}).",
    resultHeading: "Résultat",
    votes: (count: number) => `${count} voix`,
    agreements: (count: number) => `${count} ${count === 1 ? "approbation" : "approbations"}`,
    by: (name: string) => `(de ${name})`,
    voted: (names: string) => `Ont voté : ${names}`,
    contra: "− Contre",
    pro: "+ Pour",
    noOptions: "Aucune proposition.",
    toPoll: "Aller au vote",
  },

  legal: {
    eyebrow: "Informations légales",
    backHome: "← Retour à la page d'accueil",
    translationNote: "Cette traduction est fournie à titre d'information. Seule la version allemande fait foi.",
    aiProviderNotice:
      "Pour le résumé par IA, les propositions et les arguments avec ton nom peuvent être envoyés à des fournisseurs d'IA (Anthropic via n8n, ou OpenAI).",
    privacyLink: "Confidentialité",
    imprint: {
      title: "Mentions légales",
      provider: "Informations conformément au § 5 DDG (loi allemande sur les services numériques)",
      contact: "Contact",
      email: "E-mail :",
      contentHeading: "Contenu des votes",
      contentText:
        "Le contenu des votes (titres, options, arguments) provient des participants respectifs. Signale tout contenu illicite à l'adresse e-mail indiquée ci-dessus.",
      privacyPolicy: "Politique de confidentialité",
    },
  },
};
