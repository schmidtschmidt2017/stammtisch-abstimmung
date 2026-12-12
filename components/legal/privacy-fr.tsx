import Link from "next/link";

import { Card } from "@/components/ui/card";
import { LegalSection as Section, legalLinkClass as linkClass, TranslationNote } from "@/components/legal/parts";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import { COOKIE_MAX_AGE_LABELS, legalStandFor, OPERATOR, RETENTION_MONTHS, SUPERVISORY_AUTHORITY } from "@/lib/legal";

const MAX_AGE = COOKIE_MAX_AGE_LABELS.fr;

/** 018/FR-010: traduction francaise de la politique de confidentialite - a titre informatif ; seule la version allemande fait foi. */
export function PrivacyPolicyFr() {
  return (
    <Card className="space-y-5 break-words text-sm leading-relaxed text-ink">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-accent">Informations légales</p>
        <h1 className="mt-1 text-2xl font-bold">Politique de confidentialité</h1>
      </div>

      <TranslationNote>
        Cette traduction est fournie à titre informatif. Seule la version allemande fait foi juridiquement.
      </TranslationNote>

      <Section title="1. Responsable du traitement">
        <address className="not-italic">
          {OPERATOR.name}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.postalCodeCity}
          <br />
          E-mail :{" "}
          <a href={`mailto:${OPERATOR.email}`} className={`break-all ${linkClass}`}>
            {OPERATOR.email}
          </a>
        </address>
      </Section>

      <Section title="2. Aperçu">
        <p>
          Le Vote du Stammtisch permet de créer des votes, de les partager par un lien et d’y participer sans compte
          utilisateur. Il n’y a ni inscription, ni suivi, ni services d’analyse ou de publicité, ni polices ou
          contenus chargés depuis des serveurs tiers.
        </p>
      </Section>

      <Section title="3. Consultation du site">
        <p>
          Lors de l’ouverture des pages, notre hébergeur traite les données d’accès techniquement nécessaires :
          adresse IP, heure, adresse demandée, type de navigateur et d’appareil. Cela est nécessaire pour afficher
          les pages et sécuriser le fonctionnement. La base juridique est l’art. 6, par. 1, point f du RGPD (intérêt
          légitime à un service sûr et fonctionnel). L’hébergeur ne conserve les données d’accès que brièvement et
          ne les combine pas avec d’autres données.
        </p>
        <p>
          <strong>Protection contre les abus :</strong> Pour que personne ne submerge les votes d’entrées en masse,
          nous comptons combien d’actions (p. ex. propositions, voix, nouveaux votes) proviennent de la même adresse
          IP en peu de temps. Nous n’enregistrons pas l’adresse IP elle-même, mais seulement une empreinte calculée à
          partir d’elle et non réversible, avec l’heure de l’action. Ces entrées sont supprimées au plus tard au bout
          de 2 heures. Les compteurs par vote pour les résumés par IA, les vérifications de clé et les questions à
          l’aide ne contiennent pas d’adresse IP et sont supprimés au bout de 24 heures. La base juridique est
          l’art. 6, par. 1, point f du RGPD (intérêt légitime à un service fonctionnel et exempt d’abus).
        </p>
      </Section>

      <Section title="4. Cookies">
        <p>
          Lorsque tu t’inscris à un vote, nous enregistrons deux cookies dans ton navigateur, et un troisième si tu
          es l’organisateur d’un vote. Ils sont techniquement nécessaires pour te reconnaître et pour que tes voix,
          propositions et arguments te restent attribués. Si tu choisis une langue dans l’en-tête, nous la retenons
          dans un autre cookie. Aucun consentement n’est requis pour cela (art. 25, par. 2, n° 2 de la TDDDG, loi
          allemande sur la protection des données dans les télécommunications et les services numériques).
        </p>
        <dl className="space-y-2 rounded-md bg-soft p-3 ring-1 ring-rule">
          <div>
            <dt className="font-mono text-xs font-bold">display_name_&lt;vote&gt;</dt>
            <dd>Ton nom affiché pour ce vote. Durée : {MAX_AGE}.</dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">client_id_&lt;vote&gt;</dt>
            <dd>
              Un identifiant aléatoire qui t’attribue tes voix, approbations, propositions et arguments. Durée :{" "}
              {MAX_AGE}.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">admin_&lt;vote&gt;</dt>
            <dd>
              Uniquement pour l’organisateur : la clé d’administration secrète qui t’identifie comme organisateur de
              ce vote. Durée : {MAX_AGE}.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">{LOCALE_COOKIE}</dt>
            <dd>
              Uniquement si tu choisis toi-même une langue : la langue choisie (de, en, es ou fr). Sans ce cookie, la
              langue suit le réglage de ton navigateur. Durée : {MAX_AGE}.
            </dd>
          </div>
        </dl>
        <p>
          Tu peux supprimer les cookies dans ton navigateur à tout moment. Ensuite, le vote te traite comme une
          nouvelle personne. Aucun cookie n’est déposé sur les pages Mentions légales et Confidentialité, sauf si tu
          y choisis une langue.
        </p>
      </Section>

      <Section title="5. Participation aux votes">
        <p>Nous traitons les données que tu saisis toi-même en utilisant l’application :</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            lors de la création d’un vote : titre, options, ton nom en tant qu’organisateur et une empreinte non
            réversible de la clé d’administration (la clé elle-même n’est pas enregistrée) ;
          </li>
          <li>
            en tant qu’organisateur, si tu la saisis volontairement : ton adresse e-mail. Nous l’utilisons
            uniquement pour t’envoyer le résultat à la fin du vote ; personne d’autre que toi ne la voit ;
          </li>
          <li>
            en tant qu’organisateur, si tu les définis volontairement : un titre personnalisé ainsi qu’une image de
            fond et un logo. Ils sont visibles par toutes les personnes qui ont le lien – ne télécharge que des
            images qui ne montrent personne ou pour lesquelles tu as l’autorisation ;
          </li>
          <li>
            en tant qu’organisateur, si tu l’enregistres volontairement : ta clé OpenAI (chiffrée), ses quatre
            derniers caractères, son état de vérification et des horodatages. Nous l’utilisons uniquement pour créer
            des résumés de ton vote en cas de panne de notre service d’IA et pour répondre à tes questions à l’aide
            dans l’espace organisateur. La base juridique est l’art. 6, par. 1, point b du RGPD (fourniture de la
            fonction que tu as demandée) ;
          </li>
          <li>lors de l’inscription : ton nom affiché et l’identifiant aléatoire ;</li>
          <li>
            lors de la participation : les options et arguments contre ou pour que tu as ajoutés (chacun avec ton nom
            affiché et ton identifiant), tes voix (avec identifiant et nom affiché) et tes approbations d’arguments
            (avec identifiant).
          </li>
        </ul>
        <p>
          <strong>Qui voit quoi :</strong> Toutes les personnes qui ont le lien du vote voient le titre, les options
          et les arguments avec le nom affiché de la personne qui les a écrits. Pour les approbations d’arguments,
          seul le nombre est affiché. Pour les voix, l’organisateur décide si le vote est ouvert ou secret ; cela est
          indiqué au-dessus de la liste avant de voter. Dans un vote ouvert, chaque option affiche le nom de toutes
          les personnes qui ont voté pour elle, et l’organisateur reçoit aussi ces noms dans l’e-mail de résultat
          s’il a enregistré une adresse. Dans un vote secret, seul le nombre est affiché, pas qui a voté.
        </p>
        <p>
          La finalité est le déroulement du vote. La base juridique est l’art. 6, par. 1, point f du RGPD (intérêt
          légitime à un vote simple sans compte utilisateur). Tu n’es pas obligé d’utiliser ton vrai nom – un
          surnom convient.
        </p>
      </Section>

      <Section title="6. Notification à l’exploitant, résumé par IA et aide">
        <p>
          Lorsque quelqu’un s’inscrit à un vote avec un nom, l’exploitant reçoit un e-mail avec le nom, l’heure, le
          titre du vote et le lien correspondant. Il garde ainsi une vue d’ensemble des participants. La base
          juridique est l’art. 6, par. 1, point f du RGPD. Pour l’envoi, nous utilisons un service d’e-mail (voir la
          section 7).
        </p>
        <p>
          <strong>Résumé par IA :</strong> Lorsque tu cliques sur « Résumer » dans un vote, nous envoyons le titre,
          les options, le nombre de voix et les arguments contre et pour de ce vote – chacun avec le nom affiché de
          la personne qui l’a écrit – à notre service d’automatisation n8n. Un modèle d’IA d’Anthropic (Claude) en
          rédige un résumé qui n’est affiché qu’à toi et n’est enregistré nulle part. Les identifiants, les voix de
          personnes individuelles et ton adresse IP ne sont pas transmis. La base juridique est l’art. 6, par. 1,
          point f du RGPD (intérêt légitime à un aperçu rapide du vote).
        </p>
        <p>
          Si notre service d’IA (n8n) est injoignable et que l’organisateur du vote a enregistré sa propre clé
          OpenAI, notre serveur envoie les mêmes données (titre, propositions, nombre de voix, arguments contre et
          pour avec nom affiché ; aucun identifiant, aucune adresse IP) directement à OpenAI. La requête passe par le
          compte OpenAI de l’organisateur. Nous demandons techniquement à OpenAI de ne pas enregistrer la requête
          durablement. La durée pendant laquelle OpenAI conserve les données pour détecter les abus et leur
          éventuelle utilisation à d’autres fins dépendent des conditions d’OpenAI et des réglages du compte de
          l’organisateur. La page n’indique pas laquelle des deux voies a été utilisée. Le résumé n’est affiché qu’à
          toi et nous ne l’enregistrons pas. La base juridique est l’art. 6, par. 1, point f du RGPD.
        </p>
        <p>
          <strong>Aide dans l’espace organisateur :</strong> Si, en tant qu’organisateur, tu poses une question à
          l’aide, notre serveur envoie ta question à OpenAI avec ta clé OpenAI : d’abord pour trouver les passages
          pertinents de notre manuel du produit et de cette politique de confidentialité, puis avec ces passages pour
          rédiger la réponse. Les identifiants, les cookies et ton adresse IP ne sont pas transmis. La question et la
          réponse ne sont affichées qu’à toi et nous ne les enregistrons pas ; nous ne journalisons que des
          informations techniques comme la longueur de la question, les passages trouvés et la durée. Merci de ne pas
          saisir de données personnelles dans la question. La base juridique est l’art. 6, par. 1, point b du RGPD
          (fourniture de la fonction que tu as demandée).
        </p>
        <p>
          <strong>Traduction des textes :</strong> si tu consultes un vote dans une autre langue, notre serveur envoie les textes du vote – titre (question principale), titre personnalisé, propositions et arguments – à OpenAI une fois par texte et par langue pour les traduire. Les pseudonymes, identifiants, cookies et adresses IP ne sont pas transmis. La demande passe par le compte OpenAI de l’exploitant ; nous demandons techniquement à OpenAI de ne pas la conserver durablement. Nous enregistrons les traductions avec le vote. La base juridique est l’art. 6, par. 1, point f du RGPD (intérêt légitime à afficher le vote dans la langue choisie).
        </p>
      </Section>

      <Section title="7. Destinataires et transferts vers des pays tiers">
        <p>Nous faisons appel aux prestataires suivants en tant que sous-traitants (art. 28 du RGPD) :</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Vercel Inc.</strong> (États-Unis) – hébergement. Le traitement côté serveur a lieu à
            Francfort-sur-le-Main.
          </li>
          <li>
            <strong>Supabase Inc.</strong> (États-Unis) – base de données. Les données des votes sont stockées à
            Londres (Royaume-Uni). Il existe une décision d’adéquation de la Commission européenne pour le
            Royaume-Uni.
          </li>
          <li>
            <strong>Resend</strong> (États-Unis) – envoi des e-mails de notification à l’exploitant et des e-mails
            de résultat aux organisateurs.
          </li>
          <li>
            <strong>n8n GmbH</strong> (Allemagne) – automatisation du résumé par IA (n8n Cloud).
          </li>
          <li>
            <strong>Anthropic PBC</strong> (États-Unis) – modèle d’IA Claude pour le résumé par IA.
          </li>
          <li>
            <strong>OpenAI Ireland Ltd.</strong> (Irlande) ou <strong>OpenAI OpCo, LLC</strong> (États-Unis) – traduction des textes d’un vote via le compte de l’exploitant.
          </li>
        </ul>
        <p>
          Lorsque des données sont transférées vers les États-Unis ou consultées depuis ce pays, cela repose sur le
          cadre de protection des données UE–États-Unis (Data Privacy Framework) si le prestataire est certifié, et
          sinon sur les clauses contractuelles types de l’UE (art. 46 du RGPD).
        </p>
        <p>
          <strong>Autres destinataires :</strong> Si l’organisateur d’un vote a enregistré sa propre clé OpenAI, nous
          transmettons les données mentionnées à la section 6 à OpenAI lorsque notre service d’IA est injoignable ou
          lorsque l’organisateur pose une question à l’aide (OpenAI Ireland Ltd., Irlande, ou OpenAI OpCo, LLC,
          États-Unis). OpenAI les traite alors pour le compte de l’organisateur, sur la base de son contrat avec
          OpenAI, et non pour notre compte. Le traitement peut avoir lieu aux États-Unis (Data Privacy Framework ou
          clauses contractuelles types d’OpenAI). Aucune transmission à d’autres tiers n’a lieu.
        </p>
      </Section>

      <Section title="8. Durée de conservation">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Les votes sont supprimés automatiquement {RETENTION_MONTHS} mois après leur création – avec toutes les
            options, voix, arguments, approbations et l’adresse e-mail de l’organisateur. Tu peux retirer l’adresse
            à tout moment avant dans l’espace organisateur. Les images téléchargées par l’organisateur (fond, logo)
            sont également supprimées avec le vote.
          </li>
          <li>Les cookies expirent au bout de {MAX_AGE}, sauf si tu les supprimes avant.</li>
          <li>L’exploitant supprime les e-mails de notification au plus tard au bout de {RETENTION_MONTHS} mois.</li>
          <li>
            Les entrées de protection contre les abus (empreinte de l’adresse IP) sont supprimées au plus tard au bout
            de 2 heures, les compteurs par vote pour les résumés par IA, les vérifications de clé et les questions à
            l’aide au bout de 24 heures.
          </li>
          <li>
            Une clé OpenAI enregistrée est supprimée lorsque l’organisateur la retire, au plus tard avec le vote.
            Notre offre de base de données ne crée pas de sauvegardes.
          </li>
          <li>
            Les traductions du titre, du titre personnalisé, des propositions et des arguments sont supprimées avec le vote.
          </li>
        </ul>
      </Section>

      <Section title="9. Obligation de fournir des données, décisions automatisées">
        <p>
          Tu n’es pas obligé de fournir des données. Sans nom affiché, tu ne peux toutefois pas participer à un
          vote. Il n’y a ni prise de décision automatisée ni profilage.
        </p>
      </Section>

      <Section title="10. Tes droits">
        <p>
          Tu as un droit d’accès (art. 15 du RGPD), de rectification (art. 16), d’effacement (art. 17), de
          limitation du traitement (art. 18) et à la portabilité des données (art. 20).
        </p>
        <p>
          <strong>Droit d’opposition (art. 21 du RGPD) :</strong> Comme nous traitons tes données sur la base
          d’intérêts légitimes, tu peux t’opposer à tout moment au traitement pour des raisons tenant à ta situation
          particulière.
        </p>
        <p>
          Comme il n’y a pas de comptes utilisateur, écris pour cela un e-mail à{" "}
          <a href={`mailto:${OPERATOR.email}`} className={`break-all ${linkClass}`}>
            {OPERATOR.email}
          </a>{" "}
          en indiquant le lien du vote et le nom que tu as utilisé.
        </p>
      </Section>

      <Section title="11. Droit de réclamation">
        <p>Tu peux introduire une réclamation auprès d’une autorité de contrôle de la protection des données. L’autorité compétente pour nous est :</p>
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

      <p className="text-xs text-inkmute">Dernière mise à jour : {legalStandFor("fr-FR")}</p>

      <nav className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule pt-3">
        <Link href="/impressum" className={linkClass}>
          Mentions légales
        </Link>
        <Link href="/" className={linkClass}>
          ← Retour à l’accueil
        </Link>
      </nav>
    </Card>
  );
}
