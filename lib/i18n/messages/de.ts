import { MAX_ARGUMENT_LENGTH } from "@/lib/arguments";
import { HELP_MAX_QUESTION_LENGTH } from "@/lib/help/messages";
import { MAX_ARGUMENTS_PER_SIDE_PER_MEMBER, MAX_OPTIONS_PER_MEMBER } from "@/lib/limits";

/*
 * 018: Deutsch - Vorlage aller Woerterbuecher (specs/018-sprachumschaltung).
 * Funktionen setzen Werte ein; Texte mit {platzhalter} werden mit
 * lib/i18n/rich.tsx bzw. fill() gefuellt, wenn ein Wert hervorgehoben wird
 * (fett, Link) oder fuer HTML-Mails maskiert werden muss.
 */

const SAVE_FAILED = "Speichern fehlgeschlagen. Bitte versuche es erneut.";
const POLL_GONE = "Diese Abstimmung gibt es nicht mehr.";

const rateLimit = {
  poll_create:
    "Du hast in der letzten Stunde schon 5 Abstimmungen erstellt. Bitte versuche es später noch einmal.",
  write: "Zu viele Aktionen in kurzer Zeit. Bitte warte einen Moment und versuche es erneut.",
  ai_summary: "Du hast gerade schon mehrere Zusammenfassungen geholt. Bitte warte ein paar Minuten.",
  ai_summary_poll:
    "Für diese Abstimmung ist die Zahl der KI-Zusammenfassungen für heute erreicht. Bitte versuche es in einigen Stunden noch einmal.",
  ai_key_check: "Zu viele Prüfungen in kurzer Zeit. Bitte versuche es später noch einmal.",
  help_question: "Du hast gerade schon mehrere Fragen gestellt. Bitte warte ein paar Minuten.",
  help_question_poll:
    "Für diese Abstimmung ist die Zahl der Hilfe-Fragen für heute erreicht. Bitte versuche es in einigen Stunden noch einmal.",
};

const aiKeyErrors = {
  AI_KEY_INVALID: "Dein OpenAI-Schlüssel wurde abgelehnt – bitte ersetze ihn im Organisator-Bereich.",
  AI_KEY_NO_QUOTA:
    "Dein OpenAI-Guthaben oder Ausgabenlimit ist erschöpft. Lade es auf und klicke danach im Organisator-Bereich auf „Testen“.",
  AI_KEY_MODEL_MISSING: "Das benötigte KI-Modell ist für dein OpenAI-Konto nicht freigeschaltet.",
};

const visibilityChoices = {
  open: { label: "Offen", description: "bei jedem Vorschlag steht, wer dafür gestimmt hat." },
  secret: { label: "Geheim", description: "alle sehen nur die Anzahl der Stimmen." },
};

export const de = {
  meta: {
    title: "Stammtisch-Abstimmung",
    description: "Abstimmung ohne Login – Termin und Ort gemeinsam festlegen.",
    imprintTitle: "Impressum – Stammtisch-Abstimmung",
    privacyTitle: "Datenschutz – Stammtisch-Abstimmung",
    operatorTitle: "Betreiber",
  },

  common: {
    showOriginal: "Automatisch übersetzt · Original anzeigen",
    save: "Speichern",
    saved: "Gespeichert.",
    add: "Hinzufügen",
    remove: "Entfernen",
    cancel: "Abbrechen",
    copied: "Kopiert!",
    saveFailed: SAVE_FAILED,
    pollGone: POLL_GONE,
    pollEyebrow: "Abstimmung",
    titleOriginal: "Automatisch übersetzt. Original:",
    by: (name: string) => `von ${name}`,
    you: " (du)",
    votes: (count: number) => `${count} ${count === 1 ? "Stimme" : "Stimmen"}`,
    noOptions: "Keine Vorschläge.",
    nameRequired: "Bitte setze zuerst deinen Namen.",
    failed: "Das hat nicht geklappt. Bitte versuche es erneut.",
    cannotBlock: "Diesen Verfasser kannst du nicht sperren.",
  },

  header: {
    defaultTitle: "Stammtisch-Abstimmung",
    logoAlt: "Logo: runder Tisch mit Haken",
    language: "Sprache",
  },

  footer: {
    nav: "Rechtliches",
    imprint: "Impressum",
    privacy: "Datenschutz",
  },

  notFound: {
    title: "Seite nicht gefunden",
    createPoll: "Neue Abstimmung erstellen",
  },

  home: {
    title: "Neue Abstimmung erstellen",
    intro:
      "In fünf kurzen Schritten erstellt – danach teilst du den Link, deine Mitglieder können ohne Login teilnehmen.",
  },

  wizard: {
    steps: {
      topic: "Thema",
      options: "Vorschläge",
      rules: "Regeln",
      look: "Aussehen",
      review: "Prüfen",
    },
    defaultOrganizer: "Organisator",
    errors: {
      TITLE_REQUIRED: "Bitte gib einen Titel mit 3–120 Zeichen ein.",
      OPTIONS_REQUIRED: (min: number) => `Bitte gib mindestens ${min} Vorschläge ein.`,
      OPTIONS_DUPLICATE: "Jeder Vorschlag darf nur einmal vorkommen – bitte ändere oder entferne die doppelten.",
      UNKNOWN: "Etwas ist schiefgelaufen. Bitte versuche es erneut.",
    },
    forward: "Weiter",
    toReview: "Zur Prüfung",
    back: "Zurück",
    create: "Erstellen",
    creating: "Wird erstellt…",
    progressLabel: "Schritte",
    stepNumber: (step: number) => `Schritt ${step}: `,
    stepDone: " (erledigt)",
    stepOf: (step: number, total: number) => `Schritt ${step} von ${total}`,
    topic: {
      description: "Worum geht es? Der Titel steht groß über der Abstimmung.",
      titleLabel: "Titel der Abstimmung",
      titlePlaceholder: "Wohin geht der nächste Ausflug?",
      titleHint: "3–120 Zeichen.",
      nameLabel: "Dein Name als Organisator (optional)",
      namePlaceholder: "Dein Name",
      nameHint: "Steht bei deinen Startvorschlägen. Leer lassen = „Organisator“.",
    },
    options: {
      description: "Womit startet die Abstimmung? Teilnehmer können später eigene Vorschläge ergänzen.",
      legend: "Startvorschläge",
      option: (number: number) => `Vorschlag ${number}`,
      removeOption: (number: number) => `Vorschlag ${number} entfernen`,
      duplicate: "Steht schon weiter oben.",
      add: "Vorschlag hinzufügen",
      count: (count: number) => (count === 1 ? "1 Vorschlag" : `${count} Vorschläge`),
      minNeeded: (min: number) => ` – mindestens ${min} nötig`,
    },
    rules: {
      description: "Wann endet die Abstimmung, und wer sieht, wofür abgestimmt wurde?",
      endLabel: "Ende der Abstimmung (optional)",
      presetsLabel: "Schnellwahl für das Ende",
      presets: {
        none: "Kein Ende",
        tomorrow: (time: string) => `Morgen ${time}`,
        in3days: "In 3 Tagen",
        in1week: "In 1 Woche",
      },
      endIncomplete: "Bitte Datum und Uhrzeit vollständig eingeben – oder „Kein Ende“ wählen.",
      endsOn: "Endet am {end}.",
      noEnd: "Kein Ende – die Abstimmung läuft, bis du sie im Organisator-Bereich beendest.",
      endHint:
        "Deutsche Zeit. Danach kann niemand mehr abstimmen oder etwas eintragen, das Ergebnis bleibt sichtbar. Höchstens 6 Monate.",
      visibilityLegend: "Wer sieht, wofür abgestimmt wurde?",
      visibility: visibilityChoices,
      visibilityHint: "Im Organisator-Bereich änderbar, bis die erste Stimme abgegeben ist.",
    },
    look: {
      description: "Optional: So heißt die Seite deiner Abstimmung.",
      label: "Überschrift der Seite (optional)",
      hint: (defaultTitle: string) => `Steht oben in der Kopfzeile und im Browser-Tab. Leer lassen = „${defaultTitle}“.`,
      preview: "Vorschau der Kopfzeile",
      imagesHint: "Logo und Hintergrundbild kannst du danach im Organisator-Bereich austauschen.",
    },
    review: {
      description: "Passt alles? Mit „Ändern“ springst du zum Schritt.",
      edit: "Ändern",
      editSection: (section: string) => `${section} ändern`,
      title: "Titel",
      organizer: "Organisator",
      end: "Ende",
      votes: "Stimmen",
      siteTitle: "Überschrift",
      isDefault: " (Standard)",
      noEnd: "Kein Ende",
      invalidDate: "Ungültiges Datum",
      privacy: (months: number) =>
        `Titel, Überschrift, Optionen und dein Name werden gespeichert und sind für alle mit dem Link sichtbar. Die Abstimmung wird nach ${months} Monaten automatisch gelöscht.`,
    },
  },

  poll: {
    notFoundTitle: "Abstimmung nicht gefunden",
    notFoundText: "Der Link ist ungültig oder die Abstimmung wurde entfernt.",
    adminInvalid: "Dieser Admin-Link ist ungültig.",
    toPoll: "Zur Abstimmung",
    participationLink: "Teilnahme-Link",
    participationHint:
      "Diesen Link schickst du an alle Teilnehmer der Abstimmung, zum Beispiel per WhatsApp. Damit können sie abstimmen, Vorschläge machen und Argumente schreiben.",
    copyLabel: (label: string) => `${label} kopieren`,
    copyLink: "Link kopieren",
    result: "Ergebnis",
  },

  status: {
    ended: "Diese Abstimmung ist beendet.",
    now: "Jetzt:",
    endedAt: "Ende war am {end}",
    endsAt: "Endet am {end}",
    readOnly: "Alles bleibt sichtbar, eintragen ist nicht mehr möglich.",
  },

  pollEnd: {
    END_INVALID: "Bitte gib ein gültiges Datum mit Uhrzeit ein.",
    END_IN_PAST: "Das Ende muss in der Zukunft liegen.",
    END_TOO_FAR: "Das Ende darf höchstens 6 Monate in der Zukunft liegen.",
    POLL_ENDED: "Diese Abstimmung ist beendet – es kann nichts mehr eingetragen werden.",
    BLOCKED:
      "Du wurdest vom Organisator für diese Abstimmung gesperrt. Du kannst alles ansehen, aber nichts mehr eintragen.",
  },

  rateLimit,

  limits: {
    optionsRemaining: (remaining: number) =>
      `Du kannst noch ${remaining} von ${MAX_OPTIONS_PER_MEMBER} Vorschlägen machen.`,
    optionsExhausted: `Du hast alle ${MAX_OPTIONS_PER_MEMBER} Vorschläge gemacht.`,
    optionLimitReached: `Du hast bereits ${MAX_OPTIONS_PER_MEMBER} Vorschläge gemacht – mehr sind nicht möglich.`,
    argumentsRemaining: (contra: number, pro: number) =>
      `Du kannst hier noch ${contra} Contra- und ${pro} Pro-Argumente schreiben.`,
    argumentsExhausted: `Du hast hier alle ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} Contra- und ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} Pro-Argumente geschrieben.`,
    argumentLimitReached: {
      contra: `Du hast hier bereits ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} Contra-Argumente geschrieben – mehr sind nicht möglich.`,
      pro: `Du hast hier bereits ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} Pro-Argumente geschrieben – mehr sind nicht möglich.`,
    },
  },

  nameDialog: {
    label: "Bitte gib zuerst deinen Namen ein",
    introOpen:
      "Erst danach kannst du Vorschläge machen und abstimmen. Dein Name erscheint bei deinen Optionen – und weil die Abstimmung offen ist, auch bei den Vorschlägen, für die du stimmst. Kein Konto nötig.",
    introSecret:
      "Erst danach kannst du Vorschläge machen und abstimmen. Dein Name erscheint bei deinen Optionen. Die Abstimmung ist geheim: Wofür du stimmst, sieht niemand. Kein Konto nötig.",
    placeholder: "Dein Name",
    submit: "Weiter",
    nameRequired: "Bitte gib einen Namen ein.",
    privacy:
      "Dein Name wird gespeichert und ist für alle mit dem Link sichtbar. Der Betreiber erhält eine E-Mail mit deinem Namen und der Uhrzeit. Ein Spitzname ist möglich.",
  },

  addOption: {
    TEXT_REQUIRED: "Bitte gib einen Vorschlag ein.",
    UNKNOWN: "Vorschlag konnte nicht gespeichert werden. Bitte versuche es erneut.",
    placeholder: "Eigenen Vorschlag hinzufügen",
    label: "Eigener Vorschlag",
  },

  options: {
    argumentsTip:
      "💬 Sag, was dafür oder dagegen spricht: Bei jedem Vorschlag kannst du Pro- und Contra-Argumente schreiben und anderen Argumenten zustimmen.",
    confirmDelete: "Diesen Vorschlag wirklich löschen? Seine Stimmen und Argumente gehen dabei verloren.",
    confirmBlock: "Verfasser dieses Vorschlags sperren? Die Person kann dann nichts mehr eintragen.",
    voted: (names: string) => `Gestimmt: ${names}`,
    deleteOption: "Vorschlag löschen",
    blockAuthor: "Verfasser sperren",
    ranking: (total: number) =>
      `Ranking · absteigend nach Stimmen · ${total} ${total === 1 ? "Stimme" : "Stimmen"} gesamt · aktualisiert sich automatisch`,
    saving: "Wird gespeichert…",
    saveVotes: "Stimmen speichern",
  },

  visibility: {
    notice: {
      open: "Offene Abstimmung: Alle sehen, wer wofür gestimmt hat.",
      secret: "Geheime Abstimmung: Angezeigt wird nur die Anzahl der Stimmen.",
    },
    heading: "Offen oder geheim",
    legend: "Wer sieht, wofür abgestimmt wurde?",
    choices: visibilityChoices,
    changeable: "Änderbar, bis die erste Stimme abgegeben ist.",
    locked: "Festgelegt, weil schon abgestimmt wurde – so wird niemand nachträglich sichtbar.",
    VOTES_EXIST: "Es wurde schon abgestimmt – die Einstellung lässt sich nicht mehr ändern.",
    FORBIDDEN: "Nur der Organisator kann das ändern.",
  },

  arguments: {
    write: { pro: "+ Pro-Argument", contra: "− Contra-Argument" },
    noneYetCta: "Noch keine Argumente – schreib das erste!",
    side: { pro: "Pro", contra: "Contra" },
    sideArguments: { pro: "Pro-Argumente", contra: "Contra-Argumente" },
    NAME_REQUIRED: "Bitte gib zuerst deinen Namen ein.",
    GONE: "Dieses Argument wurde inzwischen gelöscht.",
    OPTION_GONE: "Diese Option gibt es nicht mehr. Bitte lade die Seite neu.",
    SIDE_REQUIRED: "Bitte wähle Contra oder Pro.",
    TEXT_REQUIRED: "Bitte gib ein Argument ein.",
    TEXT_TOO_LONG: `Das Argument darf höchstens ${MAX_ARGUMENT_LENGTH} Zeichen lang sein.`,
    confirmDelete: "Dieses Argument wirklich löschen? Zustimmungen gehen dabei verloren.",
    confirmBlock: "Verfasser dieses Arguments sperren? Die Person kann dann nichts mehr eintragen.",
    blocked: (name: string) => `${name} ist jetzt gesperrt.`,
    title: "Argumente",
    counts: (contra: number, pro: number) => `· ${contra} Contra · ${pro} Pro`,
    collapse: "Zuklappen",
    expand: "Aufklappen",
    none: "Noch keine Argumente",
    chooseSide: "Contra oder Pro wählen",
    placeholder: "Dein Argument",
    label: "Argument",
    delete: "Löschen",
    block: "Sperren",
    agreed: "Zugestimmt ✓",
    agree: "Zustimmen",
  },

  organizer: {
    steps: {
      label: "Verwaltung",
      share: { name: "Teilen", description: "Links und aktueller Stand für deine Gruppe." },
      rules: { name: "Ablauf", description: "Geheim oder offen, Ende und Ergebnis-Mail." },
      look: { name: "Aussehen", description: "Überschrift, Logo und Hintergrundbild." },
      moderation: { name: "Moderation", description: "Wörter ausblenden und Teilnehmer sperren." },
      ai: { name: "KI & Hilfe", description: "Eigener OpenAI-Schlüssel und Fragen an die Hilfe." },
    },
    badge: "Du bist Organisator",
    adminLink: "Admin-Link",
    adminHint: "Mit diesem Link bist du auf jedem Gerät Organisator. Teile ihn nicht – nur den Teilnahme-Link oben.",
    ownWordsTitle: "Eigene Filterwörter (optional)",
    ownWordsHint:
      "Zusätzlich zur Grundliste werden diese Wörter in deiner Abstimmung nur mit Sternchen angezeigt. Zum Entfernen auf ein Wort tippen.",
  },

  share: {
    result: "Ergebnis teilen",
    interim: "Zwischenstand teilen",
    hint: "Alle Vorschläge mit ihren Stimmen und dem Link – zum Einfügen in die Gruppe.",
    copyText: "Text kopieren",
    whatsapp: "Per WhatsApp teilen",
    resultHead: (title: string) => `Ergebnis: ${title}`,
    endedAt: (date: string) => `Beendet am ${date}`,
    interimHead: (title: string) => `Zwischenstand: ${title}`,
    asOf: (date: string) => `Stand ${date}`,
  },

  pollEndForm: {
    heading: "Ende der Abstimmung",
    current: (end: string) => `Aktuell: ${end}`,
    currentNone: "Aktuell: kein Ende festgelegt",
    newEnd: "Neues Ende (deutsche Zeit)",
    confirmEndNow: "Abstimmung jetzt beenden? Danach kann niemand mehr etwas eintragen.",
    endNow: "Jetzt beenden",
    clearEnd: "Ende entfernen",
    FORBIDDEN: "Nur der Organisator kann das Ende ändern.",
  },

  mailForm: {
    heading: "Ergebnis per E-Mail (optional)",
    sendsTo: "Ergebnis geht an {email}. Die Adresse sieht niemand sonst.",
    intro:
      "Trag deine Adresse ein, dann bekommst du am Ende das Ergebnis mit allen Stimmen und Argumenten. Die Adresse sieht niemand sonst.",
    needsEnd: "Die Mail wird verschickt, sobald die Abstimmung endet – lege dafür ein Ende fest.",
    sentAt: (date: string) => `Ergebnis-Mail verschickt am ${date}.`,
    mailLanguage: (language: string) => `Sprache der Mail: ${language} – sie folgt der Sprache, die beim Speichern eingestellt ist.`,
    label: "E-Mail-Adresse",
    placeholder: "name@beispiel.de",
    removeAddress: "Adresse entfernen",
    EMAIL_INVALID: "Bitte gib eine gültige E-Mail-Adresse ein.",
    FORBIDDEN: "Nur der Organisator kann die Adresse ändern.",
  },

  aiSummary: {
    heading: "KI-Zusammenfassung",
    writing: "KI schreibt…",
    again: "Neu zusammenfassen",
    request: "✨ Zusammenfassen lassen",
    intro: "Eine KI fasst alle Vorschläge, Stimmen und Argumente in ein paar Sätzen zusammen.",
    wait: "Die KI liest alle Vorschläge und Argumente – das dauert meist etwa 10 Sekunden, manchmal bis zu einer Minute.",
    disclaimer: "Von einer KI erstellt – kann Fehler enthalten. Nur für dich sichtbar.",
    categories: {
      clear_favorite: "Klarer Favorit",
      close_race: "Knappes Rennen",
      controversial: "Umstritten",
      low_participation: "Noch wenig Beteiligung",
      unknown: "Zusammenfassung",
    },
    fixed: {
      low_participation:
        "Für eine Zusammenfassung ist es noch zu früh: Es gibt erst wenige Stimmen. Sobald mehr abgestimmt haben, lohnt sich ein neuer Versuch.",
      unknown: "Die KI konnte diese Abstimmung gerade nicht einordnen. Bitte versuche es später noch einmal.",
    },
    errors: {
      NOT_FOUND: POLL_GONE,
      RATE_LIMITED: rateLimit.ai_summary,
      POLL_LIMIT: rateLimit.ai_summary_poll,
      UNAVAILABLE: "Die KI-Zusammenfassung ist gerade nicht verfügbar. Bitte versuche es später noch einmal.",
      ...aiKeyErrors,
    },
  },

  aiKey: {
    heading: "KI-Zusammenfassung: eigener OpenAI-Schlüssel (optional)",
    hint:
      "Die KI-Zusammenfassung läuft normalerweise über unseren eigenen KI-Dienst. Ist er nicht erreichbar, nutzt die App stattdessen deinen OpenAI-Schlüssel. Die Kosten gehen dann auf dein OpenAI-Konto – auch wenn Teilnehmer auf „Zusammenfassen lassen“ klicken. Pro Abstimmung sind es höchstens 20 Zusammenfassungen in 24 Stunden.",
    dataHint:
      "Wird dein Schlüssel genutzt, gehen Titel, Vorschläge, Stimmenzahlen und Argumente mit den Anzeigenamen der Teilnehmer über dein OpenAI-Konto an OpenAI (USA). Speichere den Schlüssel nur, wenn das für deine Gruppe in Ordnung ist.",
    tip:
      "Tipp: Lege bei OpenAI am besten einen eigenen Projekt-Schlüssel mit Ausgabenlimit an, schalte die Weitergabe von Daten an OpenAI (Data sharing) aus und widerrufe den Schlüssel, wenn die Abstimmung vorbei ist. Der Schlüssel wird verschlüsselt gespeichert und kann auch von dir nicht wieder angezeigt werden.",
    keyLabel: "OpenAI-Schlüssel",
    consent: "Ich habe den Hinweis gelesen und bin für die Nutzung meines OpenAI-Kontos verantwortlich.",
    saveAndCheck: "Speichern und prüfen",
    test: "Testen",
    replace: "Ersetzen",
    confirmRemove: "Schlüssel wirklich entfernen?",
    checking: "Prüfe den Schlüssel bei OpenAI …",
    revoked: "Dein Schlüssel wurde aus Sicherheitsgründen entfernt. Bitte widerrufe ihn in deinem OpenAI-Konto.",
    stored: (hint: string) => `Hinterlegt: ${hint}`,
    unusable: "Schlüssel kann gerade nicht genutzt werden – bitte neu eingeben",
    savedOn: (date: string) => `gespeichert am ${date}`,
    checkedOn: (date: string) => `geprüft am ${date}`,
    status: {
      valid: "funktioniert",
      unchecked: "noch nicht geprüft",
      invalid: "von OpenAI abgelehnt – bitte ersetzen",
      no_quota: "Guthaben oder Ausgabenlimit bei OpenAI erschöpft – nach dem Aufladen „Testen“ klicken",
      model_missing: "benötigtes Modell im Konto nicht verfügbar",
    },
    messages: {
      SAVED_VALID: "Gespeichert und geprüft – der Schlüssel funktioniert.",
      SAVED_UNCHECKED:
        "Gespeichert. OpenAI konnte den Schlüssel gerade nicht prüfen. Teste ihn später mit „Testen“ – genutzt wird er nur, wenn unser KI-Dienst ausfällt.",
      SAVED_MODEL_MISSING: "Gespeichert. Hinweis: Das benötigte KI-Modell ist für dieses OpenAI-Konto nicht freigeschaltet.",
      TEST_VALID:
        "Der Schlüssel funktioniert. Ob dein Guthaben reicht, kann dieser Test nicht prüfen. Das zeigt sich erst, wenn der Schlüssel bei einem Ausfall genutzt wird.",
      TEST_UNCHECKED: "OpenAI ist gerade nicht erreichbar. Bitte teste später noch einmal.",
      TEST_MODEL_MISSING: "Hinweis: Das benötigte KI-Modell ist für dieses OpenAI-Konto nicht freigeschaltet.",
      REMOVED: "Schlüssel entfernt. Widerrufe ihn am besten auch in deinem OpenAI-Konto.",
      CONSENT_MISSING: "Bitte bestätige zuerst den Hinweis zur Nutzung deines OpenAI-Kontos.",
      KEY_FORMAT:
        "Das sieht nicht wie ein OpenAI-Schlüssel aus. Er beginnt mit ‚sk-‘ und enthält keine Leerzeichen. Kopiere ihn am besten noch einmal aus deinem OpenAI-Konto.",
      KEY_ADMIN: "Bitte keinen Admin-Schlüssel verwenden, sondern einen normalen Projekt-Schlüssel.",
      KEY_REJECTED: "OpenAI hat diesen Schlüssel abgelehnt. Bitte prüfe ihn.",
      NO_KEY: "Es ist kein Schlüssel hinterlegt.",
      CHECK_LIMITED: rateLimit.ai_key_check,
      STORAGE_UNAVAILABLE: "Der Schlüssel kann gerade nicht gespeichert werden. Bitte versuche es später noch einmal.",
      FORBIDDEN: "Nur der Organisator kann den Schlüssel ändern.",
      NOT_FOUND: POLL_GONE,
      RATE_LIMITED: rateLimit.write,
      UNKNOWN: SAVE_FAILED,
    },
  },

  help: {
    heading: "Hilfe fragen",
    intro:
      "Frag zur Bedienung der App oder zum Datenschutz – die Antwort kommt aus unserem Handbuch und der Datenschutzerklärung.",
    questionLabel: "Deine Frage",
    placeholder: "z. B. Wie beende ich die Abstimmung vorzeitig?",
    ask: "Fragen",
    yourQuestion: (question: string) => `Deine Frage: ${question}`,
    sources: "Quellen",
    sourcesInGerman: "Handbuch und Datenschutzerklärung im Index sind auf Deutsch.",
    docTitles: { handbuch: "Produkthandbuch", datenschutz: "Datenschutzerklärung" },
    refusal:
      "Dazu steht nichts in der Hilfe der Stammtisch-Abstimmung. Bitte formuliere die Frage anders oder schau ins Impressum bzw. in die Datenschutzerklärung.",
    aiLabel: "Von einer KI erstellt – kann Fehler enthalten.",
    privacyNotice:
      "Deine Frage wird mit deinem OpenAI-Schlüssel an OpenAI übermittelt und kostet dich einen Bruchteil eines Cents. Bitte keine persönlichen Daten eingeben.",
    wait: "Die Hilfe sucht in Handbuch und Datenschutzerklärung …",
    errors: {
      FORBIDDEN: "Nur der Organisator kann die Hilfe nutzen.",
      NOT_FOUND: POLL_GONE,
      QUESTION_EMPTY: "Bitte gib zuerst eine Frage ein.",
      QUESTION_TOO_LONG: `Die Frage ist zu lang – höchstens ${HELP_MAX_QUESTION_LENGTH} Zeichen.`,
      RATE_LIMITED: rateLimit.help_question,
      NO_KEY: "Hinterlege oben deinen OpenAI-Schlüssel, um die Hilfe zu nutzen.",
      ...aiKeyErrors,
      EMBEDDING_MODEL_MISSING:
        "Dein OpenAI-Schlüssel darf das Suchmodell „text-embedding-3-small“ nicht nutzen. Gib es in deinem OpenAI-Projekt frei oder nutze einen anderen Schlüssel.",
      POLL_LIMIT: rateLimit.help_question_poll,
      UNAVAILABLE: "Die Hilfe ist gerade nicht verfügbar. Bitte versuche es später noch einmal.",
    },
  },

  blocked: {
    heading: "Gesperrte Teilnehmer",
    none: "Niemand gesperrt. Sperren kannst du bei jedem fremden Vorschlag oder Argument.",
    unblock: "Freigeben",
  },

  words: {
    WORD_TOO_SHORT: "Das Wort muss mindestens 2 Zeichen haben.",
    WORD_TOO_LONG: "Das Wort darf höchstens 40 Zeichen haben.",
    WORD_EXISTS: "Das Wort steht schon auf der Liste.",
    TOO_MANY_WORDS: "Es sind schon 50 eigene Wörter eingetragen.",
    FORBIDDEN: "Keine Berechtigung.",
    removeWord: (word: string) => `${word} entfernen`,
    placeholder: "Wort hinzufügen",
    label: "Filterwort",
    show: "Gefilterte Wörter anzeigen",
    explain:
      "Diese Wörter werden auf dieser Seite nur mit Sternchen angezeigt – auch in Wortteilen, egal ob groß oder klein geschrieben.",
    global: "Für alle Abstimmungen",
    poll: "Zusätzlich in dieser Abstimmung",
  },

  images: {
    NOT_AN_IMAGE: "Bitte wähle ein Bild (JPG, PNG oder WebP).",
    TOO_LARGE: "Das Bild ist auch verkleinert noch zu groß. Bitte ein anderes wählen.",
    EMPTY: "Bitte wähle ein Bild.",
    FORBIDDEN: "Nur der Organisator kann das Bild ändern.",
    UNKNOWN: "Hochladen fehlgeschlagen. Bitte versuche es erneut.",
    hintergrund: {
      heading: "Hintergrundbild (optional)",
      hint: "Oder lade ein eigenes Bild hoch. Wähle nur Bilder, an denen du die Rechte hast und die für alle passen.",
      saved: "Hintergrundbild gespeichert.",
      removed: "Hintergrundbild entfernt – die Abstimmung hat jetzt keins.",
      choose: "Hintergrundbild auswählen",
      remove: "Eigenes Bild entfernen",
      pickHint: "Wähle ein Motiv oder „Kein Bild“. Die Wahl gilt sofort für alle Teilnehmer.",
      none: "Kein Bild",
      presets: { abendrot: "Abendrot", wald: "Nebelwald", lichter: "Lichterabend", wellen: "Pastellwellen" },
      ownActive: "Gerade aktiv: dein eigenes Bild. Ein Motiv ersetzt es.",
    },
    logo: {
      heading: "Logo (optional)",
      hint: "Ersetzt das Logo oben rechts in dieser Abstimmung für alle Teilnehmer. Am besten ein quadratisches Bild, an dem du die Rechte hast.",
      saved: "Logo gespeichert.",
      removed: "Logo entfernt – das Standard-Logo ist zurück.",
      choose: "Logo auswählen",
      remove: "Logo entfernen",
    },
    uploading: "Wird hochgeladen…",
    other: "Anderes Bild wählen",
    upload: "Bild hochladen",
  },

  siteTitle: {
    heading: "Überschrift und Tab-Titel",
    hint: (defaultTitle: string) =>
      `Steht oben in der Kopfzeile und im Browser-Tab dieser Abstimmung. Leer = „${defaultTitle}“.`,
    label: "Überschrift",
    restore: "Standard wiederherstellen",
    SITE_TITLE_TOO_LONG: (max: number) => `Die Überschrift darf höchstens ${max} Zeichen haben.`,
    FORBIDDEN: "Nur der Organisator kann die Überschrift ändern.",
  },

  operator: {
    noAccess: "Kein Zugang",
    invalidLink: "Dieser Betreiber-Link ist ungültig.",
    onlyViaLink: "Diese Seite ist nur über den Betreiber-Link erreichbar.",
    eyebrow: "Betreiber",
    heading: "Wortfilter",
    globalTitle: (count: number) => `Grundliste für alle Abstimmungen (${count})`,
    globalHint:
      "Diese Wörter werden in allen Abstimmungen mit Sternchen angezeigt, auch in Wortteilen. Zum Entfernen auf ein Wort tippen. Nur eindeutige Wörter eintragen – z. B. „arsch“ würde auch „Barsch“ treffen.",
  },

  mail: {
    subject: (title: string) => `Ergebnis: ${title}`,
    ended: "Die Abstimmung „{title}“ ist beendet ({end}).",
    resultHeading: "Ergebnis",
    votes: (count: number) => `${count} ${count === 1 ? "Stimme" : "Stimmen"}`,
    agreements: (count: number) => `${count} ${count === 1 ? "Zustimmung" : "Zustimmungen"}`,
    by: (name: string) => `(von ${name})`,
    voted: (names: string) => `Gestimmt: ${names}`,
    contra: "− Contra",
    pro: "+ Pro",
    noOptions: "Keine Vorschläge.",
    toPoll: "Zur Abstimmung",
  },

  legal: {
    eyebrow: "Rechtliches",
    backHome: "← Zur Startseite",
    translationNote: "Diese Übersetzung dient der Information. Rechtlich verbindlich ist die deutsche Fassung.",
    aiProviderNotice:
      "Für die KI-Zusammenfassung können Vorschläge und Argumente mit deinem Namen an KI-Anbieter (Anthropic über n8n oder OpenAI) geschickt werden.",
    privacyLink: "Datenschutz",
    imprint: {
      title: "Impressum",
      provider: "Angaben gemäß § 5 DDG",
      contact: "Kontakt",
      email: "E-Mail:",
      contentHeading: "Inhalte der Abstimmungen",
      contentText:
        "Die Inhalte der Abstimmungen (Titel, Optionen, Argumente) stammen von den jeweiligen Teilnehmenden. Hinweise auf rechtswidrige Inhalte bitte an die oben genannte E-Mail-Adresse.",
      privacyPolicy: "Datenschutzerklärung",
    },
  },
};

export type Messages = typeof de;
