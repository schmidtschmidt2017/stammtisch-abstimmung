import Link from "next/link";

import { Card } from "@/components/ui/card";
import { LegalSection as Section, legalLinkClass as linkClass, TranslationNote } from "@/components/legal/parts";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { COOKIE_MAX_AGE_LABELS, legalStandFor, OPERATOR, RETENTION_MONTHS, SUPERVISORY_AUTHORITY } from "@/lib/legal";

const MAX_AGE = COOKIE_MAX_AGE_LABELS.en;

/** 018/FR-010: English translation of the privacy policy - for information; the German version is binding. */
export function PrivacyPolicyEn() {
  return (
    <Card className="space-y-5 break-words text-sm leading-relaxed text-ink">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-accent">Legal</p>
        <h1 className="mt-1 text-2xl font-bold">Privacy policy</h1>
      </div>

      <TranslationNote>
        This translation is provided for information only. The{" "}
        <span lang="de">German</span> version is legally binding.
      </TranslationNote>

      <Section title="1. Controller">
        <address className="not-italic">
          {OPERATOR.name}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.postalCodeCity}
          <br />
          Email:{" "}
          <a href={`mailto:${OPERATOR.email}`} className={`break-all ${linkClass}`}>
            {OPERATOR.email}
          </a>
        </address>
      </Section>

      <Section title="2. Overview">
        <p>
          The Stammtisch Poll lets you create polls, share them via a link and take part without a user account.
          There is no registration, no tracking, no analytics or advertising services and no fonts or content loaded
          from third-party servers.
        </p>
      </Section>

      <Section title="3. Visiting the website">
        <p>
          When you open the pages, our hosting provider processes technically necessary access data: IP address,
          time, requested address, browser and device type. This is required to deliver the pages and to keep the
          service secure. The legal basis is Art. 6(1)(f) GDPR (legitimate interest in a secure, working service).
          The hosting provider stores the access data only briefly and does not combine it with other data.
        </p>
        <p>
          <strong>Protection against abuse:</strong> So that nobody floods the polls with masses of entries, we count
          how many actions (e.g. suggestions, votes, new polls) come from the same IP address within a short time. We
          do not store the IP address itself, only a fingerprint calculated from it that cannot be reversed, together
          with the time of the action. These entries are deleted after 2 hours at the latest. Counters per poll for AI
          summaries, key checks and questions to the help contain no IP address and are deleted after 24 hours. The
          legal basis is Art. 6(1)(f) GDPR (legitimate interest in a working service free of abuse).
        </p>
      </Section>

      <Section title="4. Cookies">
        <p>
          When you join a poll, we store two cookies in your browser, and a third one if you are the organizer of a
          poll. They are technically necessary so that you are recognised and your votes, suggestions and arguments
          stay assigned to you. If you choose a language in the header, we remember it in another cookie. No consent
          is required for this (Section 25(2) no. 2 TDDDG, German Telecommunications Digital Services Data
          Protection Act).
        </p>
        <dl className="space-y-2 rounded-md bg-soft p-3 ring-1 ring-rule">
          <div>
            <dt className="font-mono text-xs font-bold">display_name_&lt;poll&gt;</dt>
            <dd>Your display name for this poll. Lifetime: {MAX_AGE}.</dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">client_id_&lt;poll&gt;</dt>
            <dd>
              A random identifier that assigns your votes, agreements, suggestions and arguments to you. Lifetime:{" "}
              {MAX_AGE}.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">admin_&lt;poll&gt;</dt>
            <dd>
              Only for the organizer: the secret admin key that identifies you as the organizer of this poll.
              Lifetime: {MAX_AGE}.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">{LOCALE_COOKIE}</dt>
            <dd>
              Only if you choose a language yourself: the chosen language (de, en, es or fr). Without this cookie the
              language follows your browser setting. Lifetime: {MAX_AGE}.
            </dd>
          </div>
        </dl>
        <p>
          You can delete the cookies in your browser at any time. After that, the poll treats you as a new person.
          No cookies are set on the legal notice and privacy pages unless you choose a language there.
        </p>
      </Section>

      <Section title="5. Taking part in polls">
        <p>We process the data you enter yourself while using the app:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            when creating a poll: title, options, your name as organizer and a fingerprint of the admin key that
            cannot be reversed (the key itself is not stored);
          </li>
          <li>
            as organizer, if you enter it voluntarily: your email address. We use it only to send you the result
            when the poll ends; nobody but you can see it;
          </li>
          <li>
            as organizer, if you set them voluntarily: your own heading as well as a background image and a logo.
            They are visible to everyone with the link – only upload images that show no people or for which you
            have permission;
          </li>
          <li>
            as organizer, if you store it voluntarily: your OpenAI key (encrypted), its last four characters, its
            check status and timestamps. We use it only to create summaries for your poll if our AI service fails
            and to answer your questions to the help in the organizer area. The legal basis is Art. 6(1)(b) GDPR
            (providing the feature you requested);
          </li>
          <li>when joining: your display name and the random identifier;</li>
          <li>
            when taking part: options and con/pro arguments you added (each with your display name and your
            identifier), your votes (with identifier and display name) and your agreements with arguments (with
            identifier).
          </li>
        </ul>
        <p>
          <strong>Who sees what:</strong> Everyone who has the link to the poll sees the title, options and
          arguments with the display name of the person who wrote them. For agreements with arguments only the
          number is shown. For votes, the organizer decides whether the poll is open or secret; this is stated above
          the list before you vote. In an open poll, each option shows the display names of everyone who voted for
          it, and the organizer also receives these names in the result email if they stored an address. In a
          secret poll only the number is shown, not who voted.
        </p>
        <p>
          The purpose is to run the poll. The legal basis is Art. 6(1)(f) GDPR (legitimate interest in a simple poll
          without a user account). You do not have to use your real name – a nickname is fine.
        </p>
      </Section>

      <Section title="6. Notification to the operator, AI summary and help">
        <p>
          When someone joins a poll with a name, the operator receives an email with the name, the time, the title
          of the poll and the link to it. This way they keep track of who takes part in a poll. The legal basis is
          Art. 6(1)(f) GDPR. We use an email service for sending (see section 7).
        </p>
        <p>
          <strong>AI summary:</strong> When you click “Summarize” on a poll, we send the title, options, vote counts
          and con/pro arguments of this poll – each with the display name of the person who wrote it – to our
          automation service n8n. There an AI model from Anthropic (Claude) writes a summary, which is shown only to
          you and stored nowhere. Identifiers, votes of individual people or your IP address are not passed on. The
          legal basis is Art. 6(1)(f) GDPR (legitimate interest in a quick overview of the poll).
        </p>
        <p>
          If our AI service (n8n) cannot be reached and the organizer of the poll has stored their own OpenAI key,
          our server sends the same data (title, suggestions, vote counts, con and pro arguments each with display
          name; no identifiers, no IP address) directly to OpenAI. The request runs through the organizer&apos;s
          OpenAI account. We technically instruct OpenAI not to store the request permanently. How long OpenAI keeps
          the data for abuse detection and whether it is used for other purposes depends on OpenAI&apos;s terms and
          the settings in the organizer&apos;s account. The page does not show which of the two routes was used. The
          summary is shown only to you and is not stored by us. The legal basis is Art. 6(1)(f) GDPR.
        </p>
        <p>
          <strong>Help in the organizer area:</strong> If you as organizer ask the help a question, our server sends
          your question to OpenAI using your OpenAI key: first to find matching sections of our product manual and of
          this privacy policy, then together with these sections to write the answer. Identifiers, cookies and your
          IP address are not passed on. The question and answer are shown only to you and are not stored by us; we
          log only technical details such as the length of the question, the sections found and the duration. Please
          do not enter personal data in the question. The legal basis is Art. 6(1)(b) GDPR (providing the feature
          you requested).
        </p>
        <p>
          <strong>Translation of texts:</strong> If you view a poll in another language, our server sends the texts of the poll – title (main question), custom heading, suggestions and arguments – to OpenAI once per text and language to translate them. Display names, identifiers, cookies and IP addresses are not transmitted. The request runs through the operator’s OpenAI account; we instruct OpenAI technically not to store it permanently. We store the translations with the poll. The legal basis is Art. 6(1)(f) GDPR (legitimate interest in showing the poll in the chosen language).
        </p>
      </Section>

      <Section title="7. Recipients and transfers to third countries">
        <p>We use the following service providers as processors (Art. 28 GDPR):</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Vercel Inc.</strong> (USA) – hosting. Server-side processing takes place in Frankfurt am Main.
          </li>
          <li>
            <strong>Supabase Inc.</strong> (USA) – database. The poll data is stored in London (United Kingdom).
            There is an adequacy decision of the EU Commission for the United Kingdom.
          </li>
          <li>
            <strong>Resend</strong> (USA) – sending the notification emails to the operator and the result emails to
            organizers.
          </li>
          <li>
            <strong>n8n GmbH</strong> (Germany) – automation of the AI summary (n8n Cloud).
          </li>
          <li>
            <strong>Anthropic PBC</strong> (USA) – AI model Claude for the AI summary.
          </li>
          <li>
            <strong>OpenAI Ireland Ltd.</strong> (Ireland) or <strong>OpenAI OpCo, LLC</strong> (USA) – translation of the texts of a poll via the operator’s account.
          </li>
        </ul>
        <p>
          Where data is transferred to or accessed from the USA, this is based on the EU-U.S. Data Privacy Framework
          where the provider is certified under it, and otherwise on the EU standard contractual clauses (Art. 46
          GDPR).
        </p>
        <p>
          <strong>Other recipients:</strong> If the organizer of a poll has stored their own OpenAI key, we transfer
          the data named in section 6 to OpenAI when our AI service cannot be reached or when the organizer asks the
          help a question (OpenAI Ireland Ltd., Ireland, or OpenAI OpCo, LLC, USA). OpenAI then processes it on
          behalf of the organizer on the basis of their contract with OpenAI, not on our behalf. Processing may take
          place in the USA (EU-U.S. Data Privacy Framework or OpenAI&apos;s standard contractual clauses). The data
          is not passed on to any other third parties.
        </p>
      </Section>

      <Section title="8. Storage period">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Polls are deleted automatically {RETENTION_MONTHS} months after they were created – with all options,
            votes, arguments, agreements and the organizer&apos;s email address. You can remove the address in the
            organizer area at any time before that. Images uploaded by the organizer (background, logo) are deleted
            together with the poll.
          </li>
          <li>The cookies expire after {MAX_AGE} unless you delete them earlier.</li>
          <li>The operator deletes notification emails after {RETENTION_MONTHS} months at the latest.</li>
          <li>
            The entries for protection against abuse (fingerprint of the IP address) are deleted after 2 hours at the
            latest, the counters per poll for AI summaries, key checks and help questions after 24 hours.
          </li>
          <li>
            A stored OpenAI key is deleted when the organizer removes it, at the latest together with the poll. Our
            database plan does not create backups of the database.
          </li>
          <li>
            Translations of the title, heading, suggestions and arguments are deleted together with the poll.
          </li>
        </ul>
      </Section>

      <Section title="9. Obligation to provide data, automated decisions">
        <p>
          You are not obliged to provide any data. Without a display name, however, you cannot take part in a poll.
          There is no automated decision-making or profiling.
        </p>
      </Section>

      <Section title="10. Your rights">
        <p>
          You have the right of access (Art. 15 GDPR), rectification (Art. 16), erasure (Art. 17), restriction of
          processing (Art. 18) and data portability (Art. 20).
        </p>
        <p>
          <strong>Right to object (Art. 21 GDPR):</strong> As we process your data on the basis of legitimate
          interests, you can object to the processing at any time on grounds relating to your particular situation.
        </p>
        <p>
          As there are no user accounts, please send an email to{" "}
          <a href={`mailto:${OPERATOR.email}`} className={`break-all ${linkClass}`}>
            {OPERATOR.email}
          </a>{" "}
          and state the link to the poll and the name you used.
        </p>
      </Section>

      <Section title="11. Right to lodge a complaint">
        <p>You can lodge a complaint with a data protection supervisory authority. The authority responsible for us is:</p>
        <address className="not-italic" lang="de">
          {SUPERVISORY_AUTHORITY.name}
          <br />
          {SUPERVISORY_AUTHORITY.street}
          <br />
          {SUPERVISORY_AUTHORITY.postalCodeCity}
          <br />
          <a href={SUPERVISORY_AUTHORITY.url} target="_blank" rel="noopener noreferrer" className={linkClass}>
            {SUPERVISORY_AUTHORITY.url.replace("https://", "")}
          </a>
        </address>
      </Section>

      <p className="text-xs text-inkmute">Last updated: {legalStandFor("en-GB")}</p>

      <nav className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule pt-3">
        <Link href="/impressum" className={linkClass}>
          Legal notice
        </Link>
        <Link href="/" className={linkClass}>
          ← Back to home
        </Link>
      </nav>
    </Card>
  );
}
