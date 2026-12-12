import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

import { validateBackground } from "@/lib/background";
import { requireOrganizer } from "@/lib/poll-access";
import { consumeRateLimit } from "@/lib/rate-limit";
import { createClient } from "@/lib/supabase/server";

/*
 * 011/012: Bild einer Abstimmung (Hintergrund oder Logo). GET liefert es aus
 * (fuer alle mit dem Link), POST/DELETE nur fuer den Organisator.
 */

export type PollImageTable = "poll_backgrounds" | "poll_logos";

export function createPollImageRoutes(table: PollImageTable) {
  type Params = { params: Promise<{ token: string }> };

  async function loadPoll(token: string) {
    const supabase = await createClient();
    const { data: poll } = await supabase
      .from("polls")
      .select("id, admin_key_hash")
      .eq("token", token)
      .maybeSingle();
    return { supabase, poll };
  }

  async function GET(_request: NextRequest, { params }: Params) {
    const { token } = await params;
    const { supabase, poll } = await loadPoll(token);
    if (!poll) {
      return new NextResponse(null, { status: 404 });
    }
    const { data } = await supabase
      .from(table)
      .select("mime, data")
      .eq("poll_id", poll.id)
      .maybeSingle();
    if (!data) {
      return new NextResponse(null, { status: 404 });
    }
    return new NextResponse(Buffer.from(data.data, "base64"), {
      headers: {
        "Content-Type": data.mime,
        // Die Seite haengt ?v=<Stand> an - ein neues Bild hat eine neue Adresse.
        "Cache-Control": "public, max-age=31536000, immutable",
        "X-Content-Type-Options": "nosniff",
      },
    });
  }

  const errorResponse = (error: string, status: number) => NextResponse.json({ error }, { status });

  /** Nur der Organisator; NOT_FOUND = 404, FORBIDDEN = 403. */
  async function organizerContext(token: string, action: string) {
    const access = await requireOrganizer(token, action);
    if (!access.ok) {
      return { response: errorResponse(access.error, access.error === "NOT_FOUND" ? 404 : 403) };
    }
    return { supabase: access.supabase, pollId: access.poll.id };
  }

  async function POST(request: NextRequest, { params }: Params) {
    const { token } = await params;
    const context = await organizerContext(token, `${table}.upload`);
    if ("response" in context) return context.response;
    if (!(await consumeRateLimit("write"))) return errorResponse("RATE_LIMITED", 429);

    let bytes: Uint8Array;
    try {
      const form = await request.formData();
      const file = form.get("image");
      if (!(file instanceof Blob)) return errorResponse("EMPTY", 400);
      bytes = new Uint8Array(await file.arrayBuffer());
    } catch {
      return errorResponse("EMPTY", 400);
    }

    const checked = validateBackground(bytes);
    if ("error" in checked) return errorResponse(checked.error, 400);

    const { error } = await context.supabase.from(table).upsert({
      poll_id: context.pollId,
      mime: checked.mime,
      data: Buffer.from(bytes).toString("base64"),
      bytes: bytes.length,
      updated_at: new Date().toISOString(),
    });
    if (error) return errorResponse("UNKNOWN", 500);

    // 022: ein eigenes Hintergrundbild ersetzt das gewaehlte Motiv.
    if (table === "poll_backgrounds") {
      const { error: presetError } = await context.supabase
        .from("polls")
        .update({ background_preset: null })
        .eq("id", context.pollId);
      if (presetError) return errorResponse("UNKNOWN", 500);
    }

    revalidatePath(`/poll/${token}`, "layout");
    return NextResponse.json({ ok: true });
  }

  async function DELETE(_request: NextRequest, { params }: Params) {
    const { token } = await params;
    const context = await organizerContext(token, `${table}.delete`);
    if ("response" in context) return context.response;
    if (!(await consumeRateLimit("write"))) return errorResponse("RATE_LIMITED", 429);

    const { error } = await context.supabase.from(table).delete().eq("poll_id", context.pollId);
    if (error) return errorResponse("UNKNOWN", 500);

    revalidatePath(`/poll/${token}`, "layout");
    return NextResponse.json({ ok: true });
  }

  return { GET, POST, DELETE };
}
