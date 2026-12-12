import Link from "next/link";

import { Card } from "@/components/ui/card";
import { LegalSection as Section, legalLinkClass as linkClass } from "@/components/legal/parts";
import { LOCALE_COOKIE } from "@/lib/i18n/config";
import {
  COOKIE_MAX_AGE_LABEL,
  LEGAL_STAND,
  OPERATOR,
  RETENTION_MONTHS,
  SUPERVISORY_AUTHORITY,
} from "@/lib/legal";

/**
 * 003/FR-005 bis FR-013: Datenschutzerklaerung nach Art. 13 DSGVO,
 * passend zur tatsaechlichen Verarbeitung der App
 * (specs/003-rechtliches/research.md Punkt 1). Die deutsche Fassung ist
 * verbindlich (018/FR-010) und Quelle des Hilfe-Index (015/FR-003) - darum
 * synchron und ohne Hooks, damit das Index-Skript sie rendern kann.
 */
export function PrivacyPolicyDe() {
  return (
    <Card className="space-y-5 break-words text-sm leading-relaxed text-ink">
      <div>
        <p className="text-xs font-bold uppercase tracking-wide text-accent">
          Rechtliches
        </p>
        <h1 className="mt-1 text-2xl font-bold">Datenschutzerklärung</h1>
      </div>

      <Section title="1. Verantwortlicher">
        <address className="not-italic">
          {OPERATOR.name}
          <br />
          {OPERATOR.street}
          <br />
          {OPERATOR.postalCodeCity}
          <br />
          E-Mail:{" "}
          <a href={`mailto:${OPERATOR.email}`} className={`break-all ${linkClass}`}>
            {OPERATOR.email}
          </a>
        </address>
      </Section>

      <Section title="2. Überblick">
        <p>
          Mit der Stammtisch-Abstimmung kann man Abstimmungen erstellen, über
          einen Link teilen und ohne Benutzerkonto teilnehmen. Es gibt keine
          Registrierung, kein Tracking, keine Analyse- oder Werbedienste und
          keine von fremden Servern geladenen Schriften oder Inhalte.
        </p>
      </Section>

      <Section title="3. Aufruf der Website">
        <p>
          Beim Aufruf der Seiten verarbeitet unser Hosting-Anbieter technisch
          notwendige Zugriffsdaten: IP-Adresse, Zeitpunkt, aufgerufene Adresse,
          Browser- und Gerätetyp. Das ist erforderlich, um die Seiten
          auszuliefern und den Betrieb abzusichern. Rechtsgrundlage ist Art. 6
          Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem sicheren,
          funktionsfähigen Angebot). Die Zugriffsdaten werden vom
          Hosting-Anbieter nur kurzzeitig gespeichert und nicht mit anderen
          Daten zusammengeführt.
        </p>
        <p>
          <strong>Schutz vor Missbrauch:</strong> Damit niemand die Abstimmungen
          mit massenhaft Einträgen überflutet, zählen wir, wie viele Aktionen
          (z. B. Vorschläge, Stimmen, neue Abstimmungen) in kurzer Zeit von
          derselben IP-Adresse kommen. Dafür speichern wir nicht die IP-Adresse
          selbst, sondern nur einen daraus berechneten, nicht umkehrbaren
          Fingerabdruck mit dem Zeitpunkt der Aktion. Diese Einträge werden
          spätestens nach 2 Stunden gelöscht. Zähler für KI-Zusammenfassungen,
          Schlüssel-Prüfungen und Fragen an die Hilfe je Abstimmung enthalten
          keine IP-Adresse und werden nach 24 Stunden gelöscht. Rechtsgrundlage ist Art. 6 Abs. 1
          lit. f DSGVO (berechtigtes Interesse an einem funktionsfähigen,
          missbrauchsfreien Angebot).
        </p>
      </Section>

      <Section title="4. Cookies">
        <p>
          Wenn du dich in eine Abstimmung einträgst, speichern wir zwei
          Cookies in deinem Browser, als Organisator einer Abstimmung einen
          dritten. Sie sind technisch notwendig, damit du wiedererkannt wirst
          und deine Stimmen, Vorschläge und Argumente dir zugeordnet bleiben.
          Wählst du oben in der Kopfzeile eine Sprache, merken wir sie in
          einem weiteren Cookie. Eine Einwilligung ist dafür nicht
          erforderlich (§ 25 Abs. 2 Nr. 2 TDDDG).
        </p>
        <dl className="space-y-2 rounded-md bg-soft p-3 ring-1 ring-rule">
          <div>
            <dt className="font-mono text-xs font-bold">
              display_name_&lt;Abstimmung&gt;
            </dt>
            <dd>
              Dein Anzeigename für diese Abstimmung. Laufzeit:{" "}
              {COOKIE_MAX_AGE_LABEL}.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">
              client_id_&lt;Abstimmung&gt;
            </dt>
            <dd>
              Eine zufällige Kennung, die deine Stimmen, Zustimmungen,
              Vorschläge und Argumente dir zuordnet. Laufzeit:{" "}
              {COOKIE_MAX_AGE_LABEL}.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">
              admin_&lt;Abstimmung&gt;
            </dt>
            <dd>
              Nur beim Organisator: der geheime Admin-Schlüssel, der dich als
              Organisator dieser Abstimmung erkennt. Laufzeit:{" "}
              {COOKIE_MAX_AGE_LABEL}.
            </dd>
          </div>
          <div>
            <dt className="font-mono text-xs font-bold">{LOCALE_COOKIE}</dt>
            <dd>
              Nur wenn du selbst eine Sprache wählst: die gewählte Sprache
              (de, en, es oder fr). Ohne dieses Cookie richtet sich die
              Sprache nach der Einstellung deines Browsers. Laufzeit:{" "}
              {COOKIE_MAX_AGE_LABEL}.
            </dd>
          </div>
        </dl>
        <p>
          Du kannst die Cookies jederzeit in deinem Browser löschen. Danach
          wirst du bei der Abstimmung wie eine neue Person behandelt. Auf den
          Seiten Impressum und Datenschutz werden keine Cookies gesetzt, außer
          du wählst dort eine Sprache.
        </p>
      </Section>

      <Section title="5. Teilnahme an Abstimmungen">
        <p>Wir verarbeiten die Daten, die du bei der Nutzung selbst eingibst:</p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            beim Erstellen einer Abstimmung: Titel, Optionen, deinen Namen als
            Organisator und einen nicht umkehrbaren Fingerabdruck des
            Admin-Schlüssels (der Schlüssel selbst wird nicht gespeichert);
          </li>
          <li>
            als Organisator, wenn du sie freiwillig einträgst: deine
            E-Mail-Adresse. Wir nutzen sie nur, um dir am Ende der Abstimmung
            das Ergebnis zu schicken; außer dir sieht sie niemand;
          </li>
          <li>
            als Organisator, wenn du sie freiwillig festlegst: eine eigene
            Überschrift sowie ein Hintergrundbild und ein Logo. Sie sind für
            alle mit dem Link sichtbar – lade nur Bilder hoch, die keine
            Personen zeigen oder für die du die Erlaubnis hast;
          </li>
          <li>
            als Organisator, wenn du ihn freiwillig hinterlegst: deinen
            OpenAI-Schlüssel (verschlüsselt), seine letzten vier Zeichen, seinen
            Prüfstatus und Zeitpunkte. Wir nutzen ihn nur, um bei einem Ausfall
            unseres KI-Dienstes Zusammenfassungen für deine Abstimmung zu
            erstellen und um deine Fragen an die Hilfe im Organisator-Bereich
            zu beantworten. Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO
            (Bereitstellung der von dir gewünschten Funktion);
          </li>
          <li>
            beim Eintragen: deinen Anzeigenamen und die zufällige Kennung;
          </li>
          <li>
            beim Mitmachen: von dir ergänzte Optionen und Contra-/Pro-Argumente
            (jeweils mit deinem Anzeigenamen und deiner Kennung), deine Stimmen (mit Kennung und
            Anzeigenamen) und deine Zustimmungen zu Argumenten (mit Kennung).
          </li>
        </ul>
        <p>
          <strong>Wer sieht was:</strong> Alle, die den Link der Abstimmung
          haben, sehen Titel, Optionen und Argumente mit dem Anzeigenamen der
          Person, die sie geschrieben hat. Bei Zustimmungen zu Argumenten wird
          nur die Anzahl angezeigt. Bei Stimmen legt der Organisator fest, ob
          die Abstimmung offen oder geheim ist; das steht vor dem Abstimmen
          über der Liste. Bei einer offenen Abstimmung steht bei jeder Option
          der Anzeigename aller, die dafür gestimmt haben, und der Organisator
          bekommt diese Namen auch in der Ergebnis-Mail, falls er eine Adresse
          hinterlegt hat. Bei einer geheimen Abstimmung wird nur die Anzahl
          angezeigt, nicht wer abgestimmt hat.
        </p>
        <p>
          Zweck ist die Durchführung der Abstimmung. Rechtsgrundlage ist Art. 6
          Abs. 1 lit. f DSGVO (berechtigtes Interesse an einer einfachen
          Abstimmung ohne Benutzerkonto). Du musst nicht deinen echten Namen
          verwenden – ein Spitzname ist möglich.
        </p>
      </Section>

      <Section title="6. Benachrichtigung an den Betreiber, KI-Zusammenfassung und Hilfe">
        <p>
          Wenn sich jemand mit einem Namen in eine Abstimmung einträgt, erhält
          der Betreiber eine E-Mail mit dem Namen, der Uhrzeit, dem Titel der
          Abstimmung und dem Link dazu. So behält er den Überblick, wer an
          einer Abstimmung teilnimmt. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f
          DSGVO. Für den Versand nutzen wir einen E-Mail-Dienst (siehe
          Abschnitt 7).
        </p>
        <p>
          <strong>KI-Zusammenfassung:</strong> Wenn du auf einer Abstimmung
          „Zusammenfassen lassen“ klickst, schicken wir Titel, Optionen,
          Stimmenzahlen und Contra-/Pro-Argumente dieser Abstimmung – jeweils
          mit dem Anzeigenamen der Person, die sie geschrieben hat – an unseren
          Automatisierungsdienst n8n. Dort schreibt ein KI-Modell von Anthropic
          (Claude) daraus eine Zusammenfassung, die nur dir angezeigt und
          nirgends gespeichert wird. Kennungen, Stimmen einzelner Personen oder
          deine IP-Adresse werden dabei nicht weitergegeben. Rechtsgrundlage ist
          Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse an einem schnellen
          Überblick über die Abstimmung).
        </p>
        <p>
          Ist unser KI-Dienst (n8n) nicht erreichbar und hat der Organisator
          der Abstimmung einen eigenen OpenAI-Schlüssel hinterlegt, schickt
          unser Server dieselben Daten (Titel, Vorschläge, Stimmenzahlen,
          Contra- und Pro-Argumente jeweils mit Anzeigenamen; keine Kennungen,
          keine IP-Adresse) direkt an OpenAI. Die Anfrage läuft über das
          OpenAI-Konto des Organisators. Wir weisen OpenAI technisch an, die
          Anfrage nicht dauerhaft zu speichern. Wie lange OpenAI die Daten zur
          Missbrauchserkennung aufbewahrt und ob sie für andere Zwecke genutzt
          werden, richtet sich nach den Bedingungen von OpenAI und den
          Einstellungen im Konto des Organisators. Welcher der beiden Wege
          genutzt wurde, zeigt die Seite nicht an. Die Zusammenfassung wird nur
          dir angezeigt und von uns nicht gespeichert. Rechtsgrundlage ist
          Art. 6 Abs. 1 lit. f DSGVO.
        </p>
        <p>
          <strong>Hilfe im Organisator-Bereich:</strong> Stellst du als
          Organisator eine Frage an die Hilfe, schickt unser Server deine Frage
          über deinen OpenAI-Schlüssel an OpenAI: zuerst, um passende
          Abschnitte aus unserem Produkthandbuch und dieser
          Datenschutzerklärung zu finden, dann zusammen mit diesen Abschnitten,
          um die Antwort zu schreiben. Kennungen, Cookies und deine IP-Adresse
          werden dabei nicht weitergegeben. Frage und Antwort werden nur dir
          angezeigt und von uns nicht gespeichert; wir protokollieren nur
          technische Angaben wie die Länge der Frage, die gefundenen Abschnitte
          und die Dauer. Bitte gib keine persönlichen Daten in die Frage ein.
          Rechtsgrundlage ist Art. 6 Abs. 1 lit. b DSGVO (Bereitstellung der
          von dir gewünschten Funktion).
        </p>
        <p>
          <strong>Übersetzung von Texten:</strong> Schaust du eine Abstimmung in einer anderen Sprache an, schickt unser Server die Texte der Abstimmung – Titel (Hauptfrage), eigene Überschrift, Vorschläge und Argumente – einmal je Text und Sprache an OpenAI, um sie zu übersetzen. Anzeigenamen, Kennungen, Cookies und IP-Adressen werden dabei nicht übermittelt. Die Anfrage läuft über das OpenAI-Konto des Betreibers; wir weisen OpenAI technisch an, sie nicht dauerhaft zu speichern. Die Übersetzungen speichern wir bei der Abstimmung. Rechtsgrundlage ist Art. 6 Abs. 1 lit. f DSGVO (berechtigtes Interesse, die Abstimmung in der gewählten Sprache anzuzeigen).
        </p>
      </Section>

      <Section title="7. Empfänger und Übermittlung in Drittländer">
        <p>
          Wir setzen folgende Dienstleister als Auftragsverarbeiter ein
          (Art. 28 DSGVO):
        </p>
        <ul className="list-disc space-y-1 pl-5">
          <li>
            <strong>Vercel Inc.</strong> (USA) – Hosting. Die
            serverseitige Verarbeitung findet in Frankfurt am Main statt.
          </li>
          <li>
            <strong>Supabase Inc.</strong> (USA) – Datenbank. Die Daten der
            Abstimmungen werden in London (Vereinigtes Königreich) gespeichert.
            Für das Vereinigte Königreich besteht ein Angemessenheitsbeschluss
            der EU-Kommission.
          </li>
          <li>
            <strong>Resend</strong> (USA) – Versand der
            Benachrichtigungs-E-Mails an den Betreiber und der Ergebnis-Mails
            an Organisatoren.
          </li>
          <li>
            <strong>n8n GmbH</strong> (Deutschland) – Automatisierung der
            KI-Zusammenfassung (n8n Cloud).
          </li>
          <li>
            <strong>Anthropic PBC</strong> (USA) – KI-Modell Claude für die
            KI-Zusammenfassung.
          </li>
          <li>
            <strong>OpenAI Ireland Ltd.</strong> (Irland) bzw. <strong>OpenAI OpCo, LLC</strong> (USA) – Übersetzung der Texte einer Abstimmung über das Konto des Betreibers.
          </li>
        </ul>
        <p>
          Soweit dabei Daten in die USA übermittelt oder von dort aus
          zugegriffen werden, erfolgt dies auf Grundlage des EU-U.S. Data
          Privacy Framework, soweit der Anbieter danach zertifiziert ist, und
          im Übrigen auf Grundlage der EU-Standardvertragsklauseln (Art. 46
          DSGVO).
        </p>
        <p>
          <strong>Sonstige Empfänger:</strong> Hat der Organisator einer
          Abstimmung einen eigenen OpenAI-Schlüssel hinterlegt, übermitteln wir
          die in Abschnitt 6 genannten Daten an OpenAI, wenn unser KI-Dienst
          nicht erreichbar ist oder wenn der Organisator eine Frage an die
          Hilfe stellt (OpenAI Ireland Ltd., Irland, bzw. OpenAI
          OpCo, LLC, USA). OpenAI verarbeitet sie dann im Auftrag des
          Organisators auf Grundlage von dessen Vertrag mit OpenAI, nicht in
          unserem Auftrag. Die Verarbeitung kann in den USA stattfinden (EU-U.S.
          Data Privacy Framework bzw. Standardvertragsklauseln von OpenAI).
          Eine Weitergabe an sonstige Dritte findet nicht statt.
        </p>
      </Section>

      <Section title="8. Speicherdauer">
        <ul className="list-disc space-y-1 pl-5">
          <li>
            Abstimmungen werden {RETENTION_MONTHS} Monate nach ihrer
            Erstellung automatisch gelöscht – mit allen Optionen, Stimmen,
            Argumenten, Zustimmungen und der E-Mail-Adresse des Organisators.
            Die Adresse kannst du im Organisator-Bereich jederzeit vorher
            entfernen. Vom Organisator hochgeladene Bilder (Hintergrund, Logo)
            werden ebenfalls mit der Abstimmung gelöscht.
          </li>
          <li>
            Die Cookies laufen nach {COOKIE_MAX_AGE_LABEL} ab, sofern du sie
            nicht vorher löschst.
          </li>
          <li>
            Benachrichtigungs-E-Mails löscht der Betreiber spätestens nach{" "}
            {RETENTION_MONTHS} Monaten.
          </li>
          <li>
            Die Einträge zum Schutz vor Missbrauch (Fingerabdruck der
            IP-Adresse) werden spätestens nach 2 Stunden gelöscht, die Zähler
            je Abstimmung für KI-Zusammenfassungen, Schlüssel-Prüfungen und
            Hilfe-Fragen nach 24 Stunden.
          </li>
          <li>
            Ein hinterlegter OpenAI-Schlüssel wird gelöscht, wenn der
            Organisator ihn entfernt, spätestens mit der Abstimmung.
            Sicherungskopien der Datenbank legt unser Datenbank-Tarif nicht an.
          </li>
          <li>
            Übersetzungen von Titel, Überschrift, Vorschlägen und Argumenten werden mit der Abstimmung gelöscht.
          </li>
        </ul>
      </Section>

      <Section title="9. Pflicht zur Bereitstellung, automatisierte Entscheidungen">
        <p>
          Du bist nicht verpflichtet, Daten anzugeben. Ohne Anzeigenamen
          kannst du allerdings nicht an einer Abstimmung teilnehmen. Eine
          automatisierte Entscheidungsfindung oder ein Profiling findet nicht
          statt.
        </p>
      </Section>

      <Section title="10. Deine Rechte">
        <p>
          Du hast das Recht auf Auskunft (Art. 15 DSGVO), Berichtigung
          (Art. 16), Löschung (Art. 17), Einschränkung der Verarbeitung
          (Art. 18) und Datenübertragbarkeit (Art. 20).
        </p>
        <p>
          <strong>Widerspruchsrecht (Art. 21 DSGVO):</strong> Da wir deine
          Daten auf Grundlage berechtigter Interessen verarbeiten, kannst du
          der Verarbeitung aus Gründen, die sich aus deiner besonderen
          Situation ergeben, jederzeit widersprechen.
        </p>
        <p>
          Weil es keine Benutzerkonten gibt, schreib dafür eine E-Mail an{" "}
          <a href={`mailto:${OPERATOR.email}`} className={`break-all ${linkClass}`}>
            {OPERATOR.email}
          </a>{" "}
          und nenne den Link der Abstimmung und den Namen, den du verwendet
          hast.
        </p>
      </Section>

      <Section title="11. Beschwerderecht">
        <p>
          Du kannst dich bei einer Datenschutz-Aufsichtsbehörde beschweren.
          Zuständig für uns ist:
        </p>
        <address className="not-italic">
          {SUPERVISORY_AUTHORITY.name}
          <br />
          {SUPERVISORY_AUTHORITY.street}
          <br />
          {SUPERVISORY_AUTHORITY.postalCodeCity}
          <br />
          <a
            href={SUPERVISORY_AUTHORITY.url}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
          >
            {SUPERVISORY_AUTHORITY.url.replace("https://", "")}
          </a>
        </address>
      </Section>

      <p className="text-xs text-inkmute">Stand: {LEGAL_STAND}</p>

      <nav className="flex flex-wrap gap-x-4 gap-y-1 border-t border-rule pt-3">
        <Link href="/impressum" className={linkClass}>
          Impressum
        </Link>
        <Link href="/" className={linkClass}>
          ← Zur Startseite
        </Link>
      </nav>
    </Card>
  );
}
