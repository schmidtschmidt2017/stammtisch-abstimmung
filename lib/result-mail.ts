/**
 * Ergebnis-Mail an den Organisator (specs/007-ergebnis-mail, FR-005). Rein:
 * baut Betreff, Text und HTML aus dem Ergebnis.
 */

import { escapeHtml, singleLine } from "@/lib/email";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { fill } from "@/lib/i18n/rich";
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

/** 018/FR-007: in der Sprache des Organisators (polls.locale), Standard Deutsch. */
export function buildResultEmail(result: PollResult, locale: Locale = "de") {
  const t = getMessages(locale).mail;
  const title = singleLine(result.title);
  const end = formatBerlin(result.endsAt, false, locale);
  const options = ordered(result);
  const sideLabel = (side: ResultArgument["side"]) => (side === "contra" ? t.contra : t.pro);

  const textLines = [fill(t.ended, { title, end }), "", `${t.resultHeading}:`];
  options.forEach((option, index) => {
    textLines.push(
      `${index + 1}. ${singleLine(option.text)} – ${t.votes(option.voteCount)} ${t.by(singleLine(option.createdByName))}`,
    );
    if (option.voters?.length) {
      textLines.push(`   ${t.voted(option.voters.map(singleLine).join(", "))}`);
    }
    for (const argument of option.arguments) {
      textLines.push(
        `   ${sideLabel(argument.side)}: ${singleLine(argument.text)} – ${t.agreements(argument.agreementCount)} ${t.by(singleLine(argument.createdByName))}`,
      );
    }
  });
  if (options.length === 0) {
    textLines.push(t.noOptions);
  }
  textLines.push("", `${t.toPoll}: ${result.url}`);

  const htmlOptions = options
    .map((option) => {
      const args = option.arguments.length
        ? `<ul style="margin:4px 0 0 0;padding-left:18px">${option.arguments
            .map(
              (argument) =>
                `<li><strong style="color:${argument.side === "contra" ? "#b91c1c" : "#4d7c0f"}">${escapeHtml(
                  sideLabel(argument.side),
                )}</strong>: ${escapeHtml(argument.text)} – ${escapeHtml(t.agreements(argument.agreementCount))} <span style="color:#666">${escapeHtml(t.by(argument.createdByName))}</span></li>`,
            )
            .join("")}</ul>`
        : "";
      const voters = option.voters?.length
        ? `<div style="color:#444;font-size:13px">${escapeHtml(t.voted(option.voters.join(", ")))}</div>`
        : "";
      return `<li style="margin-bottom:10px"><strong>${escapeHtml(option.text)}</strong> – ${escapeHtml(
        t.votes(option.voteCount),
      )} <span style="color:#666">${escapeHtml(t.by(option.createdByName))}</span>${voters}${args}</li>`;
    })
    .join("");

  // Platzhalter erst nach dem Maskieren fuellen: der Titel kommt fett, aber maskiert hinein.
  const endedHtml = fill(escapeHtml(t.ended), {
    title: `<strong>${escapeHtml(title)}</strong>`,
    end: escapeHtml(end),
  });
  const html = `<p>${endedHtml}</p>
<h3 style="margin:16px 0 8px 0">${escapeHtml(t.resultHeading)}</h3>
${options.length ? `<ol style="padding-left:20px">${htmlOptions}</ol>` : `<p>${escapeHtml(t.noOptions)}</p>`}
<p><a href="${escapeHtml(result.url)}">${escapeHtml(t.toPoll)}</a></p>`;

  return { subject: t.subject(title), text: textLines.join("\n"), html };
}
