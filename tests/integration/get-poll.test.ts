import { createTestClient } from "./supabase-test-client";

/**
 * US-B1/US-B3: Poll per Token laden, Optionen sehen; Edge Case: ungueltiges
 * Token. Voraussetzung: laufende lokale Supabase-Instanz (siehe quickstart.md).
 */
describe("getPoll (DB-Ebene)", () => {
  const supabase = createTestClient();

  it("liefert keinen Poll fuer ein unbekanntes Token (Edge Case)", async () => {
    const { data } = await supabase
      .from("polls")
      .select("id")
      .eq("token", "00000000-0000-0000-0000-000000000000")
      .maybeSingle();

    expect(data).toBeNull();
  });

  it("liefert Titel und Optionen fuer ein gueltiges Token", async () => {
    const { data: poll } = await supabase
      .from("polls")
      .insert({ title: "Poll fuer getPoll Test" })
      .select("id, token, title")
      .single();

    await supabase
      .from("options")
      .insert([{ poll_id: poll!.id, text: "Option 1", created_by_name: "A" }]);

    const { data: fetchedPoll } = await supabase
      .from("polls")
      .select("id, title")
      .eq("token", poll!.token)
      .maybeSingle();

    const { data: options } = await supabase
      .from("options")
      .select("text, created_by_name")
      .eq("poll_id", poll!.id);

    expect(fetchedPoll?.title).toBe("Poll fuer getPoll Test");
    expect(options).toHaveLength(1);
    expect(options?.[0].created_by_name).toBe("A");
  });
});
