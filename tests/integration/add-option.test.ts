import { createTestClient } from "./supabase-test-client";

/**
 * US-B4: Eigene Option hinzufuegen (FR-009/FR-010).
 * Voraussetzung: laufende lokale Supabase-Instanz (siehe quickstart.md).
 */
describe("addOption (DB-Ebene)", () => {
  const supabase = createTestClient();

  async function createTestPoll() {
    const { data: poll } = await supabase
      .from("polls")
      .insert({ title: "Poll fuer addOption Test" })
      .select("id")
      .single();
    return poll!;
  }

  it("fuegt eine Option mit Ersteller-Name hinzu", async () => {
    const poll = await createTestPoll();

    const { data: option, error } = await supabase
      .from("options")
      .insert({ poll_id: poll.id, text: "Klettern", created_by_name: "Alex" })
      .select("text, created_by_name")
      .single();

    expect(error).toBeNull();
    expect(option?.created_by_name).toBe("Alex");
  });

  it("lehnt leeren Optionstext per DB-Constraint ab (FR-010)", async () => {
    const poll = await createTestPoll();

    const { error } = await supabase
      .from("options")
      .insert({ poll_id: poll.id, text: "   ", created_by_name: "Alex" });

    expect(error).not.toBeNull();
  });
});
