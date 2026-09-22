import { createTestClient } from "./supabase-test-client";

/**
 * US-D1/US-D2: Mehrfachauswahl + Stimme entfernen (FR-011/FR-012).
 * Voraussetzung: laufende lokale Supabase-Instanz (siehe quickstart.md).
 */
describe("votes (DB-Ebene)", () => {
  const supabase = createTestClient();

  async function createPollWithOptions(count: number) {
    const { data: poll } = await supabase
      .from("polls")
      .insert({ title: "Poll fuer Vote Test" })
      .select("id")
      .single();

    const { data: options } = await supabase
      .from("options")
      .insert(
        Array.from({ length: count }, (_, i) => ({
          poll_id: poll!.id,
          text: `Option ${i + 1}`,
          created_by_name: "Setup",
        })),
      )
      .select("id");

    return { poll: poll!, options: options! };
  }

  it("erlaubt Mehrfachauswahl (Stimme fuer mehrere Optionen gleichzeitig)", async () => {
    const { options } = await createPollWithOptions(2);
    const clientId = crypto.randomUUID();

    const { error } = await supabase.from("votes").insert([
      { option_id: options[0].id, client_id: clientId, display_name: "Alex" },
      { option_id: options[1].id, client_id: clientId, display_name: "Alex" },
    ]);

    expect(error).toBeNull();

    const { data: votes } = await supabase
      .from("votes")
      .select("option_id")
      .eq("client_id", clientId);

    expect(votes).toHaveLength(2);
  });

  it("verhindert doppelte Stimmen pro (option_id, client_id) (Unique-Constraint)", async () => {
    const { options } = await createPollWithOptions(1);
    const clientId = crypto.randomUUID();

    await supabase
      .from("votes")
      .insert({ option_id: options[0].id, client_id: clientId, display_name: "Alex" });

    const { error } = await supabase
      .from("votes")
      .insert({ option_id: options[0].id, client_id: clientId, display_name: "Alex" });

    expect(error).not.toBeNull();
  });

  it("entfernt eine Stimme wieder (US-D2)", async () => {
    const { options } = await createPollWithOptions(1);
    const clientId = crypto.randomUUID();

    await supabase
      .from("votes")
      .insert({ option_id: options[0].id, client_id: clientId, display_name: "Alex" });

    const { error } = await supabase
      .from("votes")
      .delete()
      .eq("option_id", options[0].id)
      .eq("client_id", clientId);

    expect(error).toBeNull();

    const { data: remaining } = await supabase
      .from("votes")
      .select("id")
      .eq("option_id", options[0].id)
      .eq("client_id", clientId);

    expect(remaining).toHaveLength(0);
  });
});
