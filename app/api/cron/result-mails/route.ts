import { timingSafeEqual } from "node:crypto";

import { NextResponse, type NextRequest } from "next/server";

import { sendDueResultMails } from "@/lib/result-mail-send";

export const dynamic = "force-dynamic";

function authorized(header: string | null): boolean {
  const secret = process.env.RESULT_MAIL_CRON_SECRET;
  if (!secret || !header) {
    return false;
  }
  const expected = Buffer.from(`Bearer ${secret}`);
  const actual = Buffer.from(header);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

/**
 * 007/FR-008: Ausloeser fuer faellige Ergebnis-Mails. Aufgerufen von pg_cron
 * (private.trigger_result_mails) mit dem Geheimnis aus dem Vault.
 */
export async function POST(request: NextRequest) {
  if (!authorized(request.headers.get("authorization"))) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  const result = await sendDueResultMails();
  return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
}
