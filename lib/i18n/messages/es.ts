import { MAX_ARGUMENT_LENGTH } from "@/lib/arguments";
import { HELP_MAX_QUESTION_LENGTH } from "@/lib/help/messages";
import { MAX_ARGUMENTS_PER_SIDE_PER_MEMBER, MAX_OPTIONS_PER_MEMBER } from "@/lib/limits";

import type { Messages } from "./de";

/* 018: Español (specs/018-sprachumschaltung). Mismas claves que de.ts. */

const SAVE_FAILED = "No se pudo guardar. Inténtalo de nuevo.";
const POLL_GONE = "Esta votación ya no existe.";

const rateLimit = {
  poll_create: "Ya has creado 5 votaciones en la última hora. Inténtalo de nuevo más tarde.",
  write: "Demasiadas acciones en poco tiempo. Espera un momento e inténtalo de nuevo.",
  ai_summary: "Acabas de pedir varios resúmenes. Espera unos minutos.",
  ai_summary_poll:
    "Esta votación ha alcanzado el límite de resúmenes con IA por hoy. Inténtalo de nuevo dentro de unas horas.",
  ai_key_check: "Demasiadas comprobaciones en poco tiempo. Inténtalo de nuevo más tarde.",
  help_question: "Acabas de hacer varias preguntas. Espera unos minutos.",
  help_question_poll:
    "Esta votación ha alcanzado el límite de preguntas a la ayuda por hoy. Inténtalo de nuevo dentro de unas horas.",
};

const aiKeyErrors = {
  AI_KEY_INVALID: "Tu clave de OpenAI ha sido rechazada; sustitúyela en el área del organizador.",
  AI_KEY_NO_QUOTA:
    "Tu saldo o límite de gasto de OpenAI se ha agotado. Recárgalo y después pulsa «Probar» en el área del organizador.",
  AI_KEY_MODEL_MISSING: "El modelo de IA necesario no está habilitado para tu cuenta de OpenAI.",
};

const visibilityChoices = {
  open: { label: "Abierta", description: "en cada propuesta se ve quién la ha votado." },
  secret: { label: "Secreta", description: "todos ven solo el número de votos." },
};

export const es: Messages = {
  meta: {
    title: "Votación del Stammtisch",
    description: "Votaciones sin registro: decidid juntos la fecha y el lugar.",
    imprintTitle: "Aviso legal – Votación del Stammtisch",
    privacyTitle: "Privacidad – Votación del Stammtisch",
    operatorTitle: "Operador",
  },

  common: {
    showOriginal: "Traducido automáticamente · Ver original",
    save: "Guardar",
    saved: "Guardado.",
    add: "Añadir",
    remove: "Quitar",
    cancel: "Cancelar",
    copied: "¡Copiado!",
    saveFailed: SAVE_FAILED,
    pollGone: POLL_GONE,
    pollEyebrow: "Votación",
    titleOriginal: "Traducido automáticamente. Original:",
    by: (name: string) => `de ${name}`,
    you: " (tú)",
    votes: (count: number) => `${count} ${count === 1 ? "voto" : "votos"}`,
    noOptions: "No hay propuestas.",
    nameRequired: "Primero indica tu nombre.",
    failed: "No ha funcionado. Inténtalo de nuevo.",
    cannotBlock: "No puedes bloquear a este autor.",
  },

  header: {
    defaultTitle: "Votación del Stammtisch",
    logoAlt: "Logo: mesa redonda con una marca de verificación",
    language: "Idioma",
  },

  footer: {
    nav: "Información legal",
    imprint: "Aviso legal",
    privacy: "Privacidad",
  },

  notFound: {
    title: "Página no encontrada",
    createPoll: "Crear una votación nueva",
  },

  home: {
    title: "Crear una votación nueva",
    intro:
      "Lista en cinco pasos cortos; después compartes el enlace y tus miembros pueden participar sin registrarse.",
  },

  wizard: {
    steps: {
      topic: "Tema",
      options: "Propuestas",
      rules: "Reglas",
      look: "Aspecto",
      review: "Revisar",
    },
    defaultOrganizer: "Organizador",
    errors: {
      TITLE_REQUIRED: "Escribe un título de 3 a 120 caracteres.",
      OPTIONS_REQUIRED: (min: number) => `Escribe al menos ${min} propuestas.`,
      OPTIONS_DUPLICATE: "Cada propuesta solo puede aparecer una vez; cambia o quita las repetidas.",
      UNKNOWN: "Algo ha salido mal. Inténtalo de nuevo.",
    },
    forward: "Siguiente",
    toReview: "Volver a revisar",
    back: "Atrás",
    create: "Crear",
    creating: "Creando…",
    progressLabel: "Pasos",
    stepNumber: (step: number) => `Paso ${step}: `,
    stepDone: " (hecho)",
    stepOf: (step: number, total: number) => `Paso ${step} de ${total}`,
    topic: {
      description: "¿De qué se trata? El título aparece en grande encima de la votación.",
      titleLabel: "Título de la votación",
      titlePlaceholder: "¿Adónde vamos en la próxima excursión?",
      titleHint: "De 3 a 120 caracteres.",
      nameLabel: "Tu nombre como organizador (opcional)",
      namePlaceholder: "Tu nombre",
      nameHint: "Aparece junto a tus propuestas iniciales. Si lo dejas vacío: «Organizador».",
    },
    options: {
      description: "¿Con qué empieza la votación? Los participantes pueden añadir sus propias propuestas después.",
      legend: "Propuestas iniciales",
      option: (number: number) => `Propuesta ${number}`,
      removeOption: (number: number) => `Quitar la propuesta ${number}`,
      duplicate: "Ya está más arriba.",
      add: "Añadir propuesta",
      count: (count: number) => (count === 1 ? "1 propuesta" : `${count} propuestas`),
      minNeeded: (min: number) => ` – se necesitan al menos ${min}`,
    },
    rules: {
      description: "¿Cuándo termina la votación y quién ve qué se ha votado?",
      endLabel: "Fin de la votación (opcional)",
      presetsLabel: "Elección rápida del fin",
      presets: {
        none: "Sin fin",
        tomorrow: (time: string) => `Mañana ${time}`,
        in3days: "En 3 días",
        in1week: "En 1 semana",
      },
      endIncomplete: "Introduce la fecha y la hora completas, o elige «Sin fin».",
      endsOn: "Termina el {end}.",
      noEnd: "Sin fin: la votación sigue abierta hasta que la termines en el área del organizador.",
      endHint:
        "Hora de Alemania. Después nadie podrá votar ni añadir nada; el resultado sigue visible. Como máximo 6 meses.",
      visibilityLegend: "¿Quién ve qué se ha votado?",
      visibility: visibilityChoices,
      visibilityHint: "Se puede cambiar en el área del organizador hasta que se emita el primer voto.",
    },
    look: {
      description: "Opcional: así se llama la página de tu votación.",
      label: "Título de la página (opcional)",
      hint: (defaultTitle: string) =>
        `Aparece en la cabecera y en la pestaña del navegador. Si lo dejas vacío: «${defaultTitle}».`,
      preview: "Vista previa de la cabecera",
      imagesHint: "El logo y la imagen de fondo los puedes cambiar después en el área del organizador.",
    },
    review: {
      description: "¿Está todo bien? Con «Cambiar» vas directamente a ese paso.",
      edit: "Cambiar",
      editSection: (section: string) => `Cambiar ${section}`,
      title: "Título",
      organizer: "Organizador",
      end: "Fin",
      votes: "Votos",
      siteTitle: "Título de la página",
      isDefault: " (predeterminado)",
      noEnd: "Sin fin",
      invalidDate: "Fecha no válida",
      privacy: (months: number) =>
        `El título, el título de la página, las opciones y tu nombre se guardan y los ve cualquiera que tenga el enlace. La votación se borra automáticamente pasados ${months} meses.`,
    },
  },

  poll: {
    notFoundTitle: "Votación no encontrada",
    notFoundText: "El enlace no es válido o la votación se ha eliminado.",
    adminInvalid: "Este enlace de administración no es válido.",
    toPoll: "Ir a la votación",
    participationLink: "Enlace de participación",
    participationHint:
      "Envía este enlace a todas las personas que participan en la votación, por ejemplo por WhatsApp. Con él pueden votar, hacer propuestas y escribir argumentos.",
    copyLabel: (label: string) => `Copiar ${label}`,
    copyLink: "Copiar enlace",
    result: "Resultado",
  },

  status: {
    ended: "Esta votación ha terminado.",
    now: "Ahora:",
    endedAt: "Terminó el {end}",
    endsAt: "Termina el {end}",
    readOnly: "Todo sigue visible, pero ya no se puede añadir nada.",
  },

  pollEnd: {
    END_INVALID: "Introduce una fecha y una hora válidas.",
    END_IN_PAST: "El fin tiene que estar en el futuro.",
    END_TOO_FAR: "El fin puede estar como máximo a 6 meses vista.",
    POLL_ENDED: "Esta votación ha terminado: ya no se puede añadir nada.",
    BLOCKED: "El organizador te ha bloqueado en esta votación. Puedes verlo todo, pero ya no puedes añadir nada.",
  },

  rateLimit,

  limits: {
    optionsRemaining: (remaining: number) =>
      `Todavía puedes hacer ${remaining} de ${MAX_OPTIONS_PER_MEMBER} propuestas.`,
    optionsExhausted: `Ya has hecho las ${MAX_OPTIONS_PER_MEMBER} propuestas.`,
    optionLimitReached: `Ya has hecho ${MAX_OPTIONS_PER_MEMBER} propuestas; no puedes hacer más.`,
    argumentsRemaining: (contra: number, pro: number) =>
      `Aquí todavía puedes escribir ${contra} argumentos en contra y ${pro} a favor.`,
    argumentsExhausted: `Aquí ya has escrito los ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} argumentos en contra y los ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} a favor.`,
    argumentLimitReached: {
      contra: `Aquí ya has escrito ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} argumentos en contra; no puedes escribir más.`,
      pro: `Aquí ya has escrito ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} argumentos a favor; no puedes escribir más.`,
    },
  },

  nameDialog: {
    label: "Primero escribe tu nombre",
    introOpen:
      "Después podrás hacer propuestas y votar. Tu nombre aparece junto a tus opciones y, como la votación es abierta, también junto a las propuestas que votes. No hace falta cuenta.",
    introSecret:
      "Después podrás hacer propuestas y votar. Tu nombre aparece junto a tus opciones. La votación es secreta: nadie ve qué votas. No hace falta cuenta.",
    placeholder: "Tu nombre",
    submit: "Continuar",
    nameRequired: "Escribe un nombre.",
    privacy:
      "Tu nombre se guarda y lo ve cualquiera que tenga el enlace. El operador recibe un correo con tu nombre y la hora. Puedes usar un apodo.",
  },

  addOption: {
    TEXT_REQUIRED: "Escribe una propuesta.",
    UNKNOWN: "No se pudo guardar la propuesta. Inténtalo de nuevo.",
    placeholder: "Añadir tu propia propuesta",
    label: "Tu propia propuesta",
  },

  options: {
    argumentsTip:
      "💬 Di qué habla a favor o en contra: en cada propuesta puedes escribir argumentos a favor y en contra, y apoyar otros argumentos.",
    confirmDelete: "¿Seguro que quieres borrar esta propuesta? Se perderán sus votos y argumentos.",
    confirmBlock: "¿Bloquear al autor de esta propuesta? Ya no podrá añadir nada.",
    voted: (names: string) => `Han votado: ${names}`,
    deleteOption: "Borrar propuesta",
    blockAuthor: "Bloquear al autor",
    ranking: (total: number) =>
      `Clasificación · por número de votos · ${total} ${total === 1 ? "voto" : "votos"} en total · se actualiza sola`,
    saving: "Guardando…",
    saveVotes: "Guardar votos",
  },

  visibility: {
    notice: {
      open: "Votación abierta: todos ven quién ha votado qué.",
      secret: "Votación secreta: solo se muestra el número de votos.",
    },
    heading: "Abierta o secreta",
    legend: "¿Quién ve qué se ha votado?",
    choices: visibilityChoices,
    changeable: "Se puede cambiar hasta que se emita el primer voto.",
    locked: "Fijado porque ya se ha votado; así nadie pasa a ser visible a posteriori.",
    VOTES_EXIST: "Ya se ha votado: este ajuste ya no se puede cambiar.",
    FORBIDDEN: "Solo el organizador puede cambiar esto.",
  },

  arguments: {
    write: { pro: "+ Argumento a favor", contra: "− Argumento en contra" },
    noneYetCta: "Todavía no hay argumentos: ¡escribe el primero!",
    side: { pro: "A favor", contra: "En contra" },
    sideArguments: { pro: "Argumentos a favor", contra: "Argumentos en contra" },
    NAME_REQUIRED: "Primero escribe tu nombre.",
    GONE: "Este argumento se ha borrado mientras tanto.",
    OPTION_GONE: "Esta opción ya no existe. Vuelve a cargar la página.",
    SIDE_REQUIRED: "Elige En contra o A favor.",
    TEXT_REQUIRED: "Escribe un argumento.",
    TEXT_TOO_LONG: `El argumento puede tener como máximo ${MAX_ARGUMENT_LENGTH} caracteres.`,
    confirmDelete: "¿Seguro que quieres borrar este argumento? Se perderán sus apoyos.",
    confirmBlock: "¿Bloquear al autor de este argumento? Ya no podrá añadir nada.",
    blocked: (name: string) => `${name} está bloqueado ahora.`,
    title: "Argumentos",
    counts: (contra: number, pro: number) => `· ${contra} en contra · ${pro} a favor`,
    collapse: "Plegar",
    expand: "Desplegar",
    none: "Todavía no hay argumentos",
    chooseSide: "Elegir En contra o A favor",
    placeholder: "Tu argumento",
    label: "Argumento",
    delete: "Borrar",
    block: "Bloquear",
    agreed: "De acuerdo ✓",
    agree: "Estoy de acuerdo",
  },

  organizer: {
    steps: {
      label: "Gestión",
      share: { name: "Compartir", description: "Enlaces y resultados actuales para tu grupo." },
      rules: { name: "Desarrollo", description: "Secreta o abierta, final y correo con el resultado." },
      look: { name: "Aspecto", description: "Título, logotipo e imagen de fondo." },
      moderation: { name: "Moderación", description: "Ocultar palabras y bloquear participantes." },
      ai: { name: "IA y ayuda", description: "Tu propia clave de OpenAI y preguntas a la ayuda." },
    },
    badge: "Eres el organizador",
    adminLink: "Enlace de administración",
    adminHint:
      "Con este enlace eres el organizador en cualquier dispositivo. No lo compartas; comparte solo el enlace de participación de arriba.",
    ownWordsTitle: "Tus propias palabras filtradas (opcional)",
    ownWordsHint:
      "Además de la lista base, estas palabras se muestran en tu votación solo con asteriscos. Toca una palabra para quitarla.",
  },

  share: {
    result: "Compartir el resultado",
    interim: "Compartir el estado actual",
    hint: "Todas las propuestas con sus votos y el enlace, para pegarlo en el grupo.",
    copyText: "Copiar texto",
    whatsapp: "Compartir por WhatsApp",
    resultHead: (title: string) => `Resultado: ${title}`,
    endedAt: (date: string) => `Terminó el ${date}`,
    interimHead: (title: string) => `Estado actual: ${title}`,
    asOf: (date: string) => `A fecha de ${date}`,
  },

  pollEndForm: {
    heading: "Fin de la votación",
    current: (end: string) => `Ahora mismo: ${end}`,
    currentNone: "Ahora mismo: sin fin fijado",
    newEnd: "Nuevo fin (hora de Alemania)",
    confirmEndNow: "¿Terminar la votación ahora? Después nadie podrá añadir nada.",
    endNow: "Terminar ahora",
    clearEnd: "Quitar el fin",
    FORBIDDEN: "Solo el organizador puede cambiar el fin.",
  },

  mailForm: {
    heading: "Resultado por correo (opcional)",
    sendsTo: "El resultado se envía a {email}. Nadie más ve la dirección.",
    intro:
      "Escribe tu dirección y al final recibirás el resultado con todos los votos y argumentos. Nadie más ve la dirección.",
    needsEnd: "El correo se envía en cuanto termina la votación; para ello fija un fin.",
    sentAt: (date: string) => `Correo con el resultado enviado el ${date}.`,
    mailLanguage: (language: string) =>
      `Idioma del correo: ${language}; sigue el idioma ajustado al guardar la dirección.`,
    label: "Dirección de correo",
    placeholder: "nombre@ejemplo.es",
    removeAddress: "Quitar la dirección",
    EMAIL_INVALID: "Escribe una dirección de correo válida.",
    FORBIDDEN: "Solo el organizador puede cambiar la dirección.",
  },

  aiSummary: {
    heading: "Resumen con IA",
    writing: "La IA está escribiendo…",
    again: "Resumir de nuevo",
    request: "✨ Resumir",
    intro: "Una IA resume en unas pocas frases todas las propuestas, votos y argumentos.",
    wait: "La IA está leyendo todas las propuestas y argumentos; suele tardar unos 10 segundos, a veces hasta un minuto.",
    disclaimer: "Creado por una IA; puede contener errores. Solo lo ves tú.",
    categories: {
      clear_favorite: "Favorito claro",
      close_race: "Carrera ajustada",
      controversial: "Polémica",
      low_participation: "Todavía poca participación",
      unknown: "Resumen",
    },
    fixed: {
      low_participation:
        "Todavía es pronto para un resumen: solo hay unos pocos votos. Cuando hayan votado más personas, merece la pena volver a intentarlo.",
      unknown: "La IA no ha podido clasificar esta votación ahora mismo. Inténtalo de nuevo más tarde.",
    },
    errors: {
      NOT_FOUND: POLL_GONE,
      RATE_LIMITED: rateLimit.ai_summary,
      POLL_LIMIT: rateLimit.ai_summary_poll,
      UNAVAILABLE: "El resumen con IA no está disponible ahora mismo. Inténtalo de nuevo más tarde.",
      ...aiKeyErrors,
    },
  },

  aiKey: {
    heading: "Resumen con IA: tu propia clave de OpenAI (opcional)",
    hint:
      "Normalmente el resumen con IA funciona con nuestro propio servicio de IA. Si no está disponible, la app usa tu clave de OpenAI. Los costes van entonces a tu cuenta de OpenAI, también cuando los participantes pulsan «Resumir». Cada votación tiene como máximo 20 resúmenes en 24 horas.",
    dataHint:
      "Si se usa tu clave, el título, las propuestas, el número de votos y los argumentos con los nombres visibles de los participantes se envían a OpenAI (EE. UU.) a través de tu cuenta de OpenAI. Guarda la clave solo si a tu grupo le parece bien.",
    tip:
      "Consejo: crea en OpenAI una clave de proyecto propia con límite de gasto, desactiva el intercambio de datos con OpenAI (Data sharing) y revoca la clave cuando termine la votación. La clave se guarda cifrada y no se puede volver a mostrar, ni siquiera a ti.",
    keyLabel: "Clave de OpenAI",
    consent: "He leído el aviso y soy responsable del uso de mi cuenta de OpenAI.",
    saveAndCheck: "Guardar y comprobar",
    test: "Probar",
    replace: "Sustituir",
    confirmRemove: "¿Seguro que quieres quitar la clave?",
    checking: "Comprobando la clave con OpenAI…",
    revoked: "Tu clave se ha quitado por motivos de seguridad. Revócala en tu cuenta de OpenAI.",
    stored: (hint: string) => `Guardada: ${hint}`,
    unusable: "Ahora mismo no se puede usar la clave; vuelve a introducirla",
    savedOn: (date: string) => `guardada el ${date}`,
    checkedOn: (date: string) => `comprobada el ${date}`,
    status: {
      valid: "funciona",
      unchecked: "sin comprobar todavía",
      invalid: "rechazada por OpenAI; sustitúyela",
      no_quota: "saldo o límite de gasto de OpenAI agotado; pulsa «Probar» después de recargar",
      model_missing: "el modelo necesario no está disponible en la cuenta",
    },
    messages: {
      SAVED_VALID: "Guardada y comprobada: la clave funciona.",
      SAVED_UNCHECKED:
        "Guardada. OpenAI no ha podido comprobar la clave ahora mismo. Pruébala más tarde con «Probar»; solo se usa si falla nuestro servicio de IA.",
      SAVED_MODEL_MISSING: "Guardada. Aviso: el modelo de IA necesario no está habilitado para esta cuenta de OpenAI.",
      TEST_VALID:
        "La clave funciona. Esta prueba no puede comprobar si tu saldo es suficiente. Eso solo se ve cuando la clave se usa durante una caída.",
      TEST_UNCHECKED: "Ahora mismo no se puede contactar con OpenAI. Vuelve a probar más tarde.",
      TEST_MODEL_MISSING: "Aviso: el modelo de IA necesario no está habilitado para esta cuenta de OpenAI.",
      REMOVED: "Clave quitada. Lo mejor es revocarla también en tu cuenta de OpenAI.",
      CONSENT_MISSING: "Primero confirma el aviso sobre el uso de tu cuenta de OpenAI.",
      KEY_FORMAT:
        "Eso no parece una clave de OpenAI. Empieza por 'sk-' y no contiene espacios. Lo mejor es copiarla de nuevo desde tu cuenta de OpenAI.",
      KEY_ADMIN: "No uses una clave de administrador, sino una clave de proyecto normal.",
      KEY_REJECTED: "OpenAI ha rechazado esta clave. Compruébala.",
      NO_KEY: "No hay ninguna clave guardada.",
      CHECK_LIMITED: rateLimit.ai_key_check,
      STORAGE_UNAVAILABLE: "Ahora mismo no se puede guardar la clave. Inténtalo de nuevo más tarde.",
      FORBIDDEN: "Solo el organizador puede cambiar la clave.",
      NOT_FOUND: POLL_GONE,
      RATE_LIMITED: rateLimit.write,
      UNKNOWN: SAVE_FAILED,
    },
  },

  help: {
    heading: "Preguntar a la ayuda",
    intro:
      "Pregunta sobre el uso de la app o sobre la privacidad; la respuesta sale de nuestro manual y de la política de privacidad.",
    questionLabel: "Tu pregunta",
    placeholder: "p. ej. ¿Cómo termino la votación antes de tiempo?",
    ask: "Preguntar",
    yourQuestion: (question: string) => `Tu pregunta: ${question}`,
    sources: "Fuentes",
    sourcesInGerman: "El manual y la política de privacidad en los que se basa la ayuda están en alemán.",
    docTitles: { handbuch: "Manual del producto", datenschutz: "Política de privacidad" },
    refusal:
      "La ayuda de la Votación del Stammtisch no dice nada sobre esto. Formula la pregunta de otra manera o consulta el aviso legal o la política de privacidad.",
    aiLabel: "Creado por una IA; puede contener errores.",
    privacyNotice:
      "Tu pregunta se envía a OpenAI con tu clave de OpenAI y te cuesta una fracción de céntimo. No introduzcas datos personales.",
    wait: "La ayuda está buscando en el manual y en la política de privacidad…",
    errors: {
      FORBIDDEN: "Solo el organizador puede usar la ayuda.",
      NOT_FOUND: POLL_GONE,
      QUESTION_EMPTY: "Primero escribe una pregunta.",
      QUESTION_TOO_LONG: `La pregunta es demasiado larga: como máximo ${HELP_MAX_QUESTION_LENGTH} caracteres.`,
      RATE_LIMITED: rateLimit.help_question,
      NO_KEY: "Guarda arriba tu clave de OpenAI para usar la ayuda.",
      ...aiKeyErrors,
      EMBEDDING_MODEL_MISSING:
        "Tu clave de OpenAI no puede usar el modelo de búsqueda «text-embedding-3-small». Habilítalo en tu proyecto de OpenAI o usa otra clave.",
      POLL_LIMIT: rateLimit.help_question_poll,
      UNAVAILABLE: "La ayuda no está disponible ahora mismo. Inténtalo de nuevo más tarde.",
    },
  },

  blocked: {
    heading: "Participantes bloqueados",
    none: "No hay nadie bloqueado. Puedes bloquear desde cualquier propuesta o argumento que no sea tuyo.",
    unblock: "Desbloquear",
  },

  words: {
    WORD_TOO_SHORT: "La palabra debe tener al menos 2 caracteres.",
    WORD_TOO_LONG: "La palabra puede tener como máximo 40 caracteres.",
    WORD_EXISTS: "La palabra ya está en la lista.",
    TOO_MANY_WORDS: "Ya hay 50 palabras propias en la lista.",
    FORBIDDEN: "Sin permiso.",
    removeWord: (word: string) => `Quitar ${word}`,
    placeholder: "Añadir palabra",
    label: "Palabra filtrada",
    show: "Mostrar las palabras filtradas",
    explain:
      "Estas palabras se muestran en esta página solo con asteriscos, también dentro de otras palabras y sin importar mayúsculas o minúsculas.",
    global: "Para todas las votaciones",
    poll: "Además, en esta votación",
  },

  images: {
    NOT_AN_IMAGE: "Elige una imagen (JPG, PNG o WebP).",
    TOO_LARGE: "La imagen sigue siendo demasiado grande incluso reducida. Elige otra.",
    EMPTY: "Elige una imagen.",
    FORBIDDEN: "Solo el organizador puede cambiar la imagen.",
    UNKNOWN: "No se pudo subir. Inténtalo de nuevo.",
    hintergrund: {
      heading: "Imagen de fondo (opcional)",
      hint: "O sube una imagen propia. Elige solo imágenes sobre las que tengas los derechos y que sean adecuadas para todos.",
      saved: "Imagen de fondo guardada.",
      removed: "Imagen de fondo quitada: la votación ya no tiene ninguna.",
      choose: "Elegir imagen de fondo",
      remove: "Quitar imagen propia",
      pickHint: "Elige un motivo o «Sin imagen». La elección vale al instante para todos los participantes.",
      none: "Sin imagen",
      presets: { abendrot: "Atardecer", wald: "Bosque con niebla", lichter: "Luces de noche", wellen: "Olas pastel" },
      ownActive: "Activa ahora: tu propia imagen. Un motivo la sustituye.",
    },
    logo: {
      heading: "Logo (opcional)",
      hint: "Sustituye el logo de arriba a la derecha en esta votación para todos los participantes. Mejor una imagen cuadrada sobre la que tengas los derechos.",
      saved: "Logo guardado.",
      removed: "Logo quitado: vuelve el logo predeterminado.",
      choose: "Elegir logo",
      remove: "Quitar logo",
    },
    uploading: "Subiendo…",
    other: "Elegir otra imagen",
    upload: "Subir imagen",
  },

  siteTitle: {
    heading: "Título de la página y de la pestaña",
    hint: (defaultTitle: string) =>
      `Aparece en la cabecera y en la pestaña del navegador de esta votación. Vacío: «${defaultTitle}».`,
    label: "Título de la página",
    restore: "Restablecer el predeterminado",
    SITE_TITLE_TOO_LONG: (max: number) => `El título de la página puede tener como máximo ${max} caracteres.`,
    FORBIDDEN: "Solo el organizador puede cambiar el título de la página.",
  },

  operator: {
    noAccess: "Sin acceso",
    invalidLink: "Este enlace de operador no es válido.",
    onlyViaLink: "Solo se puede acceder a esta página con el enlace de operador.",
    eyebrow: "Operador",
    heading: "Filtro de palabras",
    globalTitle: (count: number) => `Lista base para todas las votaciones (${count})`,
    globalHint:
      "Estas palabras se muestran con asteriscos en todas las votaciones, también dentro de otras palabras. Toca una palabra para quitarla. Añade solo palabras inequívocas.",
  },

  mail: {
    subject: (title: string) => `Resultado: ${title}`,
    ended: "La votación «{title}» ha terminado ({end}).",
    resultHeading: "Resultado",
    votes: (count: number) => `${count} ${count === 1 ? "voto" : "votos"}`,
    agreements: (count: number) => `${count} ${count === 1 ? "apoyo" : "apoyos"}`,
    by: (name: string) => `(de ${name})`,
    voted: (names: string) => `Han votado: ${names}`,
    contra: "− En contra",
    pro: "+ A favor",
    noOptions: "No hay propuestas.",
    toPoll: "Ir a la votación",
  },

  legal: {
    eyebrow: "Información legal",
    backHome: "← Volver a la página de inicio",
    translationNote: "Esta traducción es solo informativa. La versión alemana es la jurídicamente vinculante.",
    aiProviderNotice:
      "Para el resumen con IA, las propuestas y los argumentos con tu nombre pueden enviarse a proveedores de IA (Anthropic a través de n8n, u OpenAI).",
    privacyLink: "Privacidad",
    imprint: {
      title: "Aviso legal",
      provider: "Datos según el § 5 DDG (ley alemana de servicios digitales)",
      contact: "Contacto",
      email: "Correo:",
      contentHeading: "Contenido de las votaciones",
      contentText:
        "El contenido de las votaciones (títulos, opciones, argumentos) procede de los respectivos participantes. Comunica los contenidos ilícitos a la dirección de correo indicada arriba.",
      privacyPolicy: "Política de privacidad",
    },
  },
};
