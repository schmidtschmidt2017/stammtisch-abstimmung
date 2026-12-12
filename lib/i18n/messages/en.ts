import { MAX_ARGUMENT_LENGTH } from "@/lib/arguments";
import { HELP_MAX_QUESTION_LENGTH } from "@/lib/help/messages";
import { MAX_ARGUMENTS_PER_SIDE_PER_MEMBER, MAX_OPTIONS_PER_MEMBER } from "@/lib/limits";

import type { Messages } from "./de";

/* 018: English (specs/018-sprachumschaltung). Same keys as de.ts. */

const SAVE_FAILED = "Saving failed. Please try again.";
const POLL_GONE = "This poll no longer exists.";

const rateLimit = {
  poll_create: "You have already created 5 polls in the last hour. Please try again later.",
  write: "Too many actions in a short time. Please wait a moment and try again.",
  ai_summary: "You have just requested several summaries. Please wait a few minutes.",
  ai_summary_poll: "This poll has reached today's limit of AI summaries. Please try again in a few hours.",
  ai_key_check: "Too many checks in a short time. Please try again later.",
  help_question: "You have just asked several questions. Please wait a few minutes.",
  help_question_poll: "This poll has reached today's limit of help questions. Please try again in a few hours.",
};

const aiKeyErrors = {
  AI_KEY_INVALID: "Your OpenAI key was rejected – please replace it in the organizer area.",
  AI_KEY_NO_QUOTA:
    "Your OpenAI credit or spending limit is used up. Top it up, then click “Test” in the organizer area.",
  AI_KEY_MODEL_MISSING: "The required AI model is not enabled for your OpenAI account.",
};

const visibilityChoices = {
  open: { label: "Open", description: "every suggestion shows who voted for it." },
  secret: { label: "Secret", description: "everyone only sees the number of votes." },
};

export const en: Messages = {
  meta: {
    title: "Stammtisch Poll",
    description: "Polls without login – choose the date and place together.",
    imprintTitle: "Legal notice – Stammtisch Poll",
    privacyTitle: "Privacy – Stammtisch Poll",
    operatorTitle: "Operator",
  },

  common: {
    showOriginal: "Translated automatically · Show original",
    save: "Save",
    saved: "Saved.",
    add: "Add",
    remove: "Remove",
    cancel: "Cancel",
    copied: "Copied!",
    saveFailed: SAVE_FAILED,
    pollGone: POLL_GONE,
    pollEyebrow: "Poll",
    titleOriginal: "Translated automatically. Original:",
    by: (name: string) => `by ${name}`,
    you: " (you)",
    votes: (count: number) => `${count} ${count === 1 ? "vote" : "votes"}`,
    noOptions: "No suggestions.",
    nameRequired: "Please set your name first.",
    failed: "That didn't work. Please try again.",
    cannotBlock: "You can't block this author.",
  },

  header: {
    defaultTitle: "Stammtisch Poll",
    logoAlt: "Logo: round table with a check mark",
    language: "Language",
  },

  footer: {
    nav: "Legal",
    imprint: "Legal notice",
    privacy: "Privacy",
  },

  notFound: {
    title: "Page not found",
    createPoll: "Create a new poll",
  },

  home: {
    title: "Create a new poll",
    intro: "Done in five short steps – then share the link, and your members can join without logging in.",
  },

  wizard: {
    steps: {
      topic: "Topic",
      options: "Suggestions",
      rules: "Rules",
      look: "Look",
      review: "Review",
    },
    defaultOrganizer: "Organizer",
    errors: {
      TITLE_REQUIRED: "Please enter a title with 3–120 characters.",
      OPTIONS_REQUIRED: (min: number) => `Please enter at least ${min} suggestions.`,
      OPTIONS_DUPLICATE: "Each suggestion may only appear once – please change or remove the duplicates.",
      UNKNOWN: "Something went wrong. Please try again.",
    },
    forward: "Next",
    toReview: "Back to review",
    back: "Back",
    create: "Create",
    creating: "Creating…",
    progressLabel: "Steps",
    stepNumber: (step: number) => `Step ${step}: `,
    stepDone: " (done)",
    stepOf: (step: number, total: number) => `Step ${step} of ${total}`,
    topic: {
      description: "What is it about? The title appears in large letters above the poll.",
      titleLabel: "Poll title",
      titlePlaceholder: "Where should our next outing go?",
      titleHint: "3–120 characters.",
      nameLabel: "Your name as organizer (optional)",
      namePlaceholder: "Your name",
      nameHint: "Shown next to your starting suggestions. Leave empty = “Organizer”.",
    },
    options: {
      description: "What does the poll start with? Participants can add their own suggestions later.",
      legend: "Starting suggestions",
      option: (number: number) => `Suggestion ${number}`,
      removeOption: (number: number) => `Remove suggestion ${number}`,
      duplicate: "Already listed above.",
      add: "Add suggestion",
      count: (count: number) => (count === 1 ? "1 suggestion" : `${count} suggestions`),
      minNeeded: (min: number) => ` – at least ${min} needed`,
    },
    rules: {
      description: "When does the poll end, and who sees what people voted for?",
      endLabel: "End of the poll (optional)",
      presetsLabel: "Quick choice for the end",
      presets: {
        none: "No end",
        tomorrow: (time: string) => `Tomorrow ${time}`,
        in3days: "In 3 days",
        in1week: "In 1 week",
      },
      endIncomplete: "Please enter the full date and time – or choose “No end”.",
      endsOn: "Ends on {end}.",
      noEnd: "No end – the poll runs until you end it in the organizer area.",
      endHint:
        "German time. After that, nobody can vote or add anything; the result stays visible. At most 6 months.",
      visibilityLegend: "Who sees what people voted for?",
      visibility: visibilityChoices,
      visibilityHint: "Can be changed in the organizer area until the first vote is cast.",
    },
    look: {
      description: "Optional: this is what your poll's page is called.",
      label: "Page heading (optional)",
      hint: (defaultTitle: string) => `Shown in the header and the browser tab. Leave empty = “${defaultTitle}”.`,
      preview: "Header preview",
      imagesHint: "You can change the logo and background image later in the organizer area.",
    },
    review: {
      description: "All good? Use “Edit” to jump to a step.",
      edit: "Edit",
      editSection: (section: string) => `Edit ${section}`,
      title: "Title",
      organizer: "Organizer",
      end: "End",
      votes: "Votes",
      siteTitle: "Heading",
      isDefault: " (default)",
      noEnd: "No end",
      invalidDate: "Invalid date",
      privacy: (months: number) =>
        `The title, heading, options and your name are stored and visible to everyone with the link. The poll is deleted automatically after ${months} months.`,
    },
  },

  poll: {
    notFoundTitle: "Poll not found",
    notFoundText: "The link is invalid or the poll has been removed.",
    adminInvalid: "This admin link is invalid.",
    toPoll: "Go to the poll",
    participationLink: "Participation link",
    participationHint:
      "Send this link to everyone taking part in the poll, for example via WhatsApp. With it they can vote, make suggestions and write arguments.",
    copyLabel: (label: string) => `Copy ${label}`,
    copyLink: "Copy link",
    result: "Result",
  },

  status: {
    ended: "This poll has ended.",
    now: "Now:",
    endedAt: "Ended on {end}",
    endsAt: "Ends on {end}",
    readOnly: "Everything stays visible, but nothing can be added any more.",
  },

  pollEnd: {
    END_INVALID: "Please enter a valid date and time.",
    END_IN_PAST: "The end must be in the future.",
    END_TOO_FAR: "The end may be at most 6 months in the future.",
    POLL_ENDED: "This poll has ended – nothing can be added any more.",
    BLOCKED: "The organizer has blocked you from this poll. You can see everything but can't add anything.",
  },

  rateLimit,

  limits: {
    optionsRemaining: (remaining: number) =>
      `You can make ${remaining} more of ${MAX_OPTIONS_PER_MEMBER} suggestions.`,
    optionsExhausted: `You have made all ${MAX_OPTIONS_PER_MEMBER} suggestions.`,
    optionLimitReached: `You have already made ${MAX_OPTIONS_PER_MEMBER} suggestions – no more are possible.`,
    argumentsRemaining: (contra: number, pro: number) =>
      `You can still write ${contra} con and ${pro} pro arguments here.`,
    argumentsExhausted: `You have written all ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} con and ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} pro arguments here.`,
    argumentLimitReached: {
      contra: `You have already written ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} con arguments here – no more are possible.`,
      pro: `You have already written ${MAX_ARGUMENTS_PER_SIDE_PER_MEMBER} pro arguments here – no more are possible.`,
    },
  },

  nameDialog: {
    label: "Please enter your name first",
    introOpen:
      "Then you can make suggestions and vote. Your name appears next to your options – and because the poll is open, also next to the suggestions you vote for. No account needed.",
    introSecret:
      "Then you can make suggestions and vote. Your name appears next to your options. The poll is secret: nobody sees what you vote for. No account needed.",
    placeholder: "Your name",
    submit: "Continue",
    nameRequired: "Please enter a name.",
    privacy:
      "Your name is stored and visible to everyone with the link. The operator receives an email with your name and the time. A nickname is fine.",
  },

  addOption: {
    TEXT_REQUIRED: "Please enter a suggestion.",
    UNKNOWN: "The suggestion could not be saved. Please try again.",
    placeholder: "Add your own suggestion",
    label: "Your own suggestion",
  },

  options: {
    argumentsTip:
      "💬 Say what speaks for or against it: for every suggestion you can write pro and contra arguments and agree with other arguments.",
    confirmDelete: "Really delete this suggestion? Its votes and arguments will be lost.",
    confirmBlock: "Block the author of this suggestion? They won't be able to add anything any more.",
    voted: (names: string) => `Voted: ${names}`,
    deleteOption: "Delete suggestion",
    blockAuthor: "Block author",
    ranking: (total: number) =>
      `Ranking · by number of votes · ${total} ${total === 1 ? "vote" : "votes"} in total · updates automatically`,
    saving: "Saving…",
    saveVotes: "Save votes",
  },

  visibility: {
    notice: {
      open: "Open poll: everyone sees who voted for what.",
      secret: "Secret poll: only the number of votes is shown.",
    },
    heading: "Open or secret",
    legend: "Who sees what people voted for?",
    choices: visibilityChoices,
    changeable: "Can be changed until the first vote is cast.",
    locked: "Fixed because votes have already been cast – this way nobody becomes visible afterwards.",
    VOTES_EXIST: "Votes have already been cast – this setting can no longer be changed.",
    FORBIDDEN: "Only the organizer can change this.",
  },

  arguments: {
    write: { pro: "+ Pro argument", contra: "− Contra argument" },
    noneYetCta: "No arguments yet – write the first one!",
    side: { pro: "Pro", contra: "Con" },
    sideArguments: { pro: "Pro arguments", contra: "Con arguments" },
    NAME_REQUIRED: "Please enter your name first.",
    GONE: "This argument has been deleted in the meantime.",
    OPTION_GONE: "This option no longer exists. Please reload the page.",
    SIDE_REQUIRED: "Please choose Con or Pro.",
    TEXT_REQUIRED: "Please enter an argument.",
    TEXT_TOO_LONG: `The argument may be at most ${MAX_ARGUMENT_LENGTH} characters long.`,
    confirmDelete: "Really delete this argument? Its agreements will be lost.",
    confirmBlock: "Block the author of this argument? They won't be able to add anything any more.",
    blocked: (name: string) => `${name} is now blocked.`,
    title: "Arguments",
    counts: (contra: number, pro: number) => `· ${contra} Con · ${pro} Pro`,
    collapse: "Collapse",
    expand: "Expand",
    none: "No arguments yet",
    chooseSide: "Choose Con or Pro",
    placeholder: "Your argument",
    label: "Argument",
    delete: "Delete",
    block: "Block",
    agreed: "Agreed ✓",
    agree: "Agree",
  },

  organizer: {
    steps: {
      label: "Manage",
      share: { name: "Share", description: "Links and the current standings for your group." },
      rules: { name: "Process", description: "Secret or open, end and result email." },
      look: { name: "Look", description: "Heading, logo and background image." },
      moderation: { name: "Moderation", description: "Hide words and block participants." },
      ai: { name: "AI & help", description: "Your own OpenAI key and questions to the help." },
    },
    badge: "You are the organizer",
    adminLink: "Admin link",
    adminHint: "With this link you are the organizer on any device. Don't share it – only the participation link above.",
    ownWordsTitle: "Your own filter words (optional)",
    ownWordsHint:
      "In addition to the base list, these words are shown only as asterisks in your poll. Tap a word to remove it.",
  },

  share: {
    result: "Share result",
    interim: "Share current standings",
    hint: "All suggestions with their votes and the link – to paste into your group.",
    copyText: "Copy text",
    whatsapp: "Share via WhatsApp",
    resultHead: (title: string) => `Result: ${title}`,
    endedAt: (date: string) => `Ended on ${date}`,
    interimHead: (title: string) => `Current standings: ${title}`,
    asOf: (date: string) => `As of ${date}`,
  },

  pollEndForm: {
    heading: "End of the poll",
    current: (end: string) => `Currently: ${end}`,
    currentNone: "Currently: no end set",
    newEnd: "New end (German time)",
    confirmEndNow: "End the poll now? Afterwards nobody can add anything.",
    endNow: "End now",
    clearEnd: "Remove end",
    FORBIDDEN: "Only the organizer can change the end.",
  },

  mailForm: {
    heading: "Result by email (optional)",
    sendsTo: "The result goes to {email}. Nobody else sees the address.",
    intro:
      "Enter your address and you'll receive the result with all votes and arguments at the end. Nobody else sees the address.",
    needsEnd: "The email is sent as soon as the poll ends – set an end for that.",
    sentAt: (date: string) => `Result email sent on ${date}.`,
    mailLanguage: (language: string) => `Email language: ${language} – it follows the language set when saving.`,
    label: "Email address",
    placeholder: "name@example.com",
    removeAddress: "Remove address",
    EMAIL_INVALID: "Please enter a valid email address.",
    FORBIDDEN: "Only the organizer can change the address.",
  },

  aiSummary: {
    heading: "AI summary",
    writing: "AI is writing…",
    again: "Summarize again",
    request: "✨ Summarize",
    intro: "An AI sums up all suggestions, votes and arguments in a few sentences.",
    wait: "The AI is reading all suggestions and arguments – this usually takes about 10 seconds, sometimes up to a minute.",
    disclaimer: "Created by an AI – may contain mistakes. Only visible to you.",
    categories: {
      clear_favorite: "Clear favorite",
      close_race: "Close race",
      controversial: "Controversial",
      low_participation: "Little participation so far",
      unknown: "Summary",
    },
    fixed: {
      low_participation:
        "It's too early for a summary: there are only a few votes so far. Once more people have voted, it's worth trying again.",
      unknown: "The AI couldn't classify this poll right now. Please try again later.",
    },
    errors: {
      NOT_FOUND: POLL_GONE,
      RATE_LIMITED: rateLimit.ai_summary,
      POLL_LIMIT: rateLimit.ai_summary_poll,
      UNAVAILABLE: "The AI summary is not available right now. Please try again later.",
      ...aiKeyErrors,
    },
  },

  aiKey: {
    heading: "AI summary: your own OpenAI key (optional)",
    hint:
      "The AI summary normally runs on our own AI service. If it can't be reached, the app uses your OpenAI key instead. The costs then go to your OpenAI account – even when participants click “Summarize”. Each poll is limited to 20 summaries in 24 hours.",
    dataHint:
      "If your key is used, the title, suggestions, vote counts and arguments with the participants' display names go to OpenAI (USA) via your OpenAI account. Only save the key if that's fine for your group.",
    tip:
      "Tip: Best create a separate project key with a spending limit at OpenAI, turn off data sharing with OpenAI and revoke the key when the poll is over. The key is stored encrypted and can't be shown again, not even to you.",
    keyLabel: "OpenAI key",
    consent: "I have read the notice and I am responsible for the use of my OpenAI account.",
    saveAndCheck: "Save and check",
    test: "Test",
    replace: "Replace",
    confirmRemove: "Really remove the key?",
    checking: "Checking the key with OpenAI …",
    revoked: "Your key was removed for security reasons. Please revoke it in your OpenAI account.",
    stored: (hint: string) => `Stored: ${hint}`,
    unusable: "The key can't be used right now – please enter it again",
    savedOn: (date: string) => `saved on ${date}`,
    checkedOn: (date: string) => `checked on ${date}`,
    status: {
      valid: "works",
      unchecked: "not checked yet",
      invalid: "rejected by OpenAI – please replace",
      no_quota: "OpenAI credit or spending limit used up – click “Test” after topping up",
      model_missing: "required model not available in the account",
    },
    messages: {
      SAVED_VALID: "Saved and checked – the key works.",
      SAVED_UNCHECKED:
        "Saved. OpenAI couldn't check the key just now. Test it later with “Test” – it is only used if our AI service fails.",
      SAVED_MODEL_MISSING: "Saved. Note: the required AI model is not enabled for this OpenAI account.",
      TEST_VALID:
        "The key works. This test can't check whether your credit is sufficient. That only shows when the key is used during an outage.",
      TEST_UNCHECKED: "OpenAI can't be reached right now. Please test again later.",
      TEST_MODEL_MISSING: "Note: the required AI model is not enabled for this OpenAI account.",
      REMOVED: "Key removed. Best revoke it in your OpenAI account as well.",
      CONSENT_MISSING: "Please confirm the notice about using your OpenAI account first.",
      KEY_FORMAT:
        "That doesn't look like an OpenAI key. It starts with 'sk-' and contains no spaces. Best copy it again from your OpenAI account.",
      KEY_ADMIN: "Please don't use an admin key, use a normal project key instead.",
      KEY_REJECTED: "OpenAI rejected this key. Please check it.",
      NO_KEY: "No key is stored.",
      CHECK_LIMITED: rateLimit.ai_key_check,
      STORAGE_UNAVAILABLE: "The key can't be saved right now. Please try again later.",
      FORBIDDEN: "Only the organizer can change the key.",
      NOT_FOUND: POLL_GONE,
      RATE_LIMITED: rateLimit.write,
      UNKNOWN: SAVE_FAILED,
    },
  },

  help: {
    heading: "Ask for help",
    intro:
      "Ask about using the app or about privacy – the answer comes from our manual and the privacy policy.",
    questionLabel: "Your question",
    placeholder: "e.g. How do I end the poll early?",
    ask: "Ask",
    yourQuestion: (question: string) => `Your question: ${question}`,
    sources: "Sources",
    sourcesInGerman: "The manual and privacy policy behind the help are in German.",
    docTitles: { handbuch: "Product manual", datenschutz: "Privacy policy" },
    refusal:
      "The help of the Stammtisch Poll doesn't cover this. Please rephrase the question or have a look at the legal notice or the privacy policy.",
    aiLabel: "Created by an AI – may contain mistakes.",
    privacyNotice:
      "Your question is sent to OpenAI with your OpenAI key and costs you a fraction of a cent. Please don't enter any personal data.",
    wait: "The help is searching the manual and the privacy policy …",
    errors: {
      FORBIDDEN: "Only the organizer can use the help.",
      NOT_FOUND: POLL_GONE,
      QUESTION_EMPTY: "Please enter a question first.",
      QUESTION_TOO_LONG: `The question is too long – at most ${HELP_MAX_QUESTION_LENGTH} characters.`,
      RATE_LIMITED: rateLimit.help_question,
      NO_KEY: "Store your OpenAI key above to use the help.",
      ...aiKeyErrors,
      EMBEDDING_MODEL_MISSING:
        "Your OpenAI key may not use the search model “text-embedding-3-small”. Enable it in your OpenAI project or use another key.",
      POLL_LIMIT: rateLimit.help_question_poll,
      UNAVAILABLE: "The help is not available right now. Please try again later.",
    },
  },

  blocked: {
    heading: "Blocked participants",
    none: "Nobody blocked. You can block people at any suggestion or argument that isn't yours.",
    unblock: "Unblock",
  },

  words: {
    WORD_TOO_SHORT: "The word must have at least 2 characters.",
    WORD_TOO_LONG: "The word may have at most 40 characters.",
    WORD_EXISTS: "The word is already on the list.",
    TOO_MANY_WORDS: "50 words of your own are already listed.",
    FORBIDDEN: "Not allowed.",
    removeWord: (word: string) => `Remove ${word}`,
    placeholder: "Add a word",
    label: "Filter word",
    show: "Show filtered words",
    explain:
      "These words are shown only as asterisks on this page – also inside other words, whether upper or lower case.",
    global: "For all polls",
    poll: "Additionally in this poll",
  },

  images: {
    NOT_AN_IMAGE: "Please choose an image (JPG, PNG or WebP).",
    TOO_LARGE: "The image is still too large even after shrinking. Please choose another one.",
    EMPTY: "Please choose an image.",
    FORBIDDEN: "Only the organizer can change the image.",
    UNKNOWN: "Upload failed. Please try again.",
    hintergrund: {
      heading: "Background image (optional)",
      hint: "Or upload your own image. Only choose images you hold the rights to and that suit everyone.",
      saved: "Background image saved.",
      removed: "Background image removed – the poll has none now.",
      choose: "Choose background image",
      remove: "Remove own image",
      pickHint: "Pick a motif or “No image”. Your choice applies to all participants right away.",
      none: "No image",
      presets: { abendrot: "Sunset", wald: "Misty forest", lichter: "Evening lights", wellen: "Pastel waves" },
      ownActive: "Currently active: your own image. A motif replaces it.",
    },
    logo: {
      heading: "Logo (optional)",
      hint: "Replaces the logo at the top right of this poll for all participants. Ideally a square image you hold the rights to.",
      saved: "Logo saved.",
      removed: "Logo removed – the default logo is back.",
      choose: "Choose logo",
      remove: "Remove logo",
    },
    uploading: "Uploading…",
    other: "Choose another image",
    upload: "Upload image",
  },

  siteTitle: {
    heading: "Heading and tab title",
    hint: (defaultTitle: string) =>
      `Shown in the header and the browser tab of this poll. Empty = “${defaultTitle}”.`,
    label: "Heading",
    restore: "Restore default",
    SITE_TITLE_TOO_LONG: (max: number) => `The heading may have at most ${max} characters.`,
    FORBIDDEN: "Only the organizer can change the heading.",
  },

  operator: {
    noAccess: "No access",
    invalidLink: "This operator link is invalid.",
    onlyViaLink: "This page can only be reached via the operator link.",
    eyebrow: "Operator",
    heading: "Word filter",
    globalTitle: (count: number) => `Base list for all polls (${count})`,
    globalHint:
      "These words are shown as asterisks in all polls, also inside other words. Tap a word to remove it. Only add unambiguous words – e.g. “ass” would also match “class”.",
  },

  mail: {
    subject: (title: string) => `Result: ${title}`,
    ended: "The poll “{title}” has ended ({end}).",
    resultHeading: "Result",
    votes: (count: number) => `${count} ${count === 1 ? "vote" : "votes"}`,
    agreements: (count: number) => `${count} ${count === 1 ? "agreement" : "agreements"}`,
    by: (name: string) => `(by ${name})`,
    voted: (names: string) => `Voted: ${names}`,
    contra: "− Con",
    pro: "+ Pro",
    noOptions: "No suggestions.",
    toPoll: "Go to the poll",
  },

  legal: {
    eyebrow: "Legal",
    backHome: "← Back to the start page",
    translationNote: "This translation is provided for information only. The German version is legally binding.",
    aiProviderNotice:
      "For the AI summary, suggestions and arguments with your name may be sent to AI providers (Anthropic via n8n, or OpenAI).",
    privacyLink: "Privacy",
    imprint: {
      title: "Legal notice",
      provider: "Information pursuant to § 5 DDG (German Digital Services Act)",
      contact: "Contact",
      email: "Email:",
      contentHeading: "Content of the polls",
      contentText:
        "The content of the polls (titles, options, arguments) comes from the respective participants. Please report unlawful content to the email address above.",
      privacyPolicy: "Privacy policy",
    },
  },
};
