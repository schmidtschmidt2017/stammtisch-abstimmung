import { revalidatePath } from "next/cache";
import { NextResponse, type NextRequest } from "next/server";

import { validateBackground } from "@/lib/background";
import { resolveViewerRole } from "@/lib/organizer";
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

  async function requireOrganizer(token: string) {
    const { supabase, poll } = await loadPoll(token);
    if (!poll || (await resolveViewerRole(token, poll.admin_key_hash)) !== "organizer") {
      return null;
    }
    return { supabase, pollId: poll.id as string };
  }

  const errorResponse = (error: string, status: number) => NextResponse.json({ error }, { status });

  async function POST(request: NextRequest, { params }: Params) {
    const { token } = await params;
    const context = await requireOrganizer(token);
    if (!context) return errorResponse("FORBIDDEN", 403);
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

    revalidatePath(`/poll/${token}`, "layout");
    return NextResponse.json({ ok: true });
  }

  async function DELETE(_request: NextRequest, { params }: Params) {
    const { token } = await params;
    const context = await requireOrganizer(token);
    if (!context) return errorResponse("FORBIDDEN", 403);
    if (!(await consumeRateLimit("write"))) return errorResponse("RATE_LIMITED", 429);

    const { error } = await context.supabase.from(table).delete().eq("poll_id", context.pollId);
    if (error) return errorResponse("UNKNOWN", 500);

    revalidatePath(`/poll/${token}`, "layout");
    return NextResponse.json({ ok: true });
  }

  return { GET, POST, DELETE };
}
