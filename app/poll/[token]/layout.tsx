import type { Metadata } from "next";

import { SiteHeader } from "@/components/site-header";
import { getPollBranding } from "@/lib/poll-branding";

type Params = { params: Promise<{ token: string }> };

/** 012/FR-002: Tab-Titel = Ueberschrift dieser Abstimmung. */
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { token } = await params;
  const branding = await getPollBranding(token);
  return { title: branding.title };
}

/** 012: eigene Ueberschrift und eigenes Logo dieser Abstimmung. */
export default async function PollLayout({
  children,
  params,
}: Params & { children: React.ReactNode }) {
  const { token } = await params;
  const branding = await getPollBranding(token);
  return (
    <>
      <SiteHeader
        title={branding.title}
        logoUrl={branding.logoVersion ? `/poll/${token}/logo?v=${branding.logoVersion}` : null}
      />
      <main className="relative z-10 mx-auto max-w-2xl px-4 py-8">{children}</main>
    </>
  );
}
