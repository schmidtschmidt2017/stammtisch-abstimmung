import { Fragment, type ReactNode } from "react";

/*
 * 018: Texte mit {platzhalter} fuellen. fill() fuer reinen Text (z. B. mit
 * maskierten Werten fuer HTML-Mails), rich() fuer React, wenn ein Wert
 * hervorgehoben wird (fett, Link). Unbekannte Platzhalter bleiben stehen.
 */

const PLACEHOLDER = /\{(\w+)\}/g;

export function fill(template: string, values: Record<string, string>): string {
  return template.replace(PLACEHOLDER, (match, name: string) => values[name] ?? match);
}

export function rich(template: string, values: Record<string, ReactNode>): ReactNode {
  const parts = template.split(PLACEHOLDER);
  // split mit Gruppe: gerade Stellen = Text, ungerade = Name des Platzhalters.
  return parts.map((part, index) => {
    if (index % 2 === 0) return part ? <Fragment key={index}>{part}</Fragment> : null;
    return <Fragment key={index}>{part in values ? values[part] : `{${part}}`}</Fragment>;
  });
}
