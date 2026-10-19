/**
 * Ergebnis-Mail an den Organisator (specs/007-ergebnis-mail, FR-005). Rein:
 * baut Betreff, Text und HTML aus dem Ergebnis.
 */

import { escapeHtml, singleLine } from "@/lib/email";
import { formatBerlin } from "@/lib/poll-end";

export interface ResultArgument {
  side: "pro" | "contra";
  text: string;
  createdByName: string;
  agreementCount: number;
}

export interface ResultOption {
  text: string;
  createdByName: string;
  voteCount: number;
  arguments: ResultArgument[];
  /** 016/FR-006: nur bei offenen Abstimmungen - Namen der Abstimmenden. */
  voters?: string[];
}

export interface PollResult {
  title: string;
  endsAt: Date;
  url: string;
  options: ResultOption[];
}

const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

/** FR-002: plausible Adresse, hoechstens 254 Zeichen (wie der DB-Check). */
export function isValidEmail(value: string): boolean {
  return value.length <= 254 && EMAIL_PATTERN.test(value);
}

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** Ranking absteigend nach Stimmen, stabil; Argumente Contra vor Pro, nach Zustimmungen. */
function ordered(result: PollResult) {
  return [...result.options]
    .sort((a, b) => b.voteCount - a.voteCount)
    .map((option) => ({
      ...option,
      arguments: [...option.arguments].sort(
        (a, b) =>
          (a.side === "contra" ? 0 : 1) - (b.side === "contra" ? 0 : 1) ||
          b.agreementCount - a.agreementCount,
      ),
    }));
}

export function buildResultEmail(result: PollResult) {
  const title = singleLine(result.title);
  const end = formatBerlin(result.endsAt);
  const options = ordered(result);

  const textLines = [`Die Abstimmung „${title}“ ist beendet (${end}).`, "", "Ergebnis:"];
  options.forEach((option, index) => {
    textLines.push(
      `${index + 1}. ${singleLine(option.text)} – ${plural(option.voteCount, "Stimme", "Stimmen")} (von ${singleLine(option.createdByName)})`,
    );
    if (option.voters?.length) {
      textLines.push(`   Gestimmt: ${option.voters.map(singleLine).join(", ")}`);
    }
    for (const argument of option.arguments) {
      textLines.push(
        `   ${argument.side === "contra" ? "− Contra" : "+ Pro"}: ${singleLine(argument.text)} – ${plural(argument.agreementCount, "Zustimmung", "Zustimmungen")} (von ${singleLine(argument.createdByName)})`,
      );
    }
  });
  if (options.length === 0) {
    textLines.push("Keine Vorschläge.");
  }
  textLines.push("", `Zur Abstimmung: ${result.url}`);

  const htmlOptions = options
    .map((option) => {
      const args = option.arguments.length
        ? `<ul style="margin:4px 0 0 0;padding-left:18px">${option.arguments
            .map(
              (argument) =>
                `<li><strong style="color:${argument.side === "contra" ? "#b91c1c" : "#4d7c0f"}">${
                  argument.side === "contra" ? "− Contra" : "+ Pro"
                }</strong>: ${escapeHtml(argument.text)} – ${plural(argument.agreementCount, "Zustimmung", "Zustimmungen")} <span style="color:#666">(von ${escapeHtml(argument.createdByName)})</span></li>`,
            )
            .join("")}</ul>`
        : "";
      const voters = option.voters?.length
        ? `<div style="color:#444;font-size:13px">Gestimmt: ${option.voters.map(escapeHtml).join(", ")}</div>`
        : "";
      return `<li style="margin-bottom:10px"><strong>${escapeHtml(option.text)}</strong> – ${plural(
        option.voteCount,
        "Stimme",
        "Stimmen",
      )} <span style="color:#666">(von ${escapeHtml(option.createdByName)})</span>${voters}${args}</li>`;
    })
    .join("");

  const html = `<p>Die Abstimmung „<strong>${escapeHtml(title)}</strong>“ ist beendet (${escapeHtml(end)}).</p>
<h3 style="margin:16px 0 8px 0">Ergebnis</h3>
${options.length ? `<ol style="padding-left:20px">${htmlOptions}</ol>` : "<p>Keine Vorschläge.</p>"}
<p><a href="${escapeHtml(result.url)}">Zur Abstimmung</a></p>`;

  return { subject: `Ergebnis: ${title}`, text: textLines.join("\n"), html };
}
