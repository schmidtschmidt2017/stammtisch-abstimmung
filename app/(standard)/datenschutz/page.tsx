import type { Metadata } from "next";

import { PrivacyPolicyDe } from "@/components/legal/privacy-de";
import { PrivacyPolicyEn } from "@/components/legal/privacy-en";
import { PrivacyPolicyEs } from "@/components/legal/privacy-es";
import { PrivacyPolicyFr } from "@/components/legal/privacy-fr";
import type { Locale } from "@/lib/i18n/config";
import { getMessages } from "@/lib/i18n/messages";
import { getLocale } from "@/lib/i18n/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: getMessages(await getLocale()).meta.privacyTitle };
}

/** 018/FR-010: verbindlich ist die deutsche Fassung, die anderen dienen der Information. */
const POLICIES: Record<Locale, () => React.ReactElement> = {
  de: PrivacyPolicyDe,
  en: PrivacyPolicyEn,
  es: PrivacyPolicyEs,
  fr: PrivacyPolicyFr,
};

/** 003/FR-005 bis FR-013: Datenschutzerklaerung in der Sprache des Besuchers. */
export default async function DatenschutzPage() {
  const Policy = POLICIES[await getLocale()];
  return <Policy />;
}
