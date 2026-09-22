import { createTestClient } from "./supabase-test-client";

/**
 * US-A1/US-A2: Poll + Startoptionen anlegen (data-model.md Constraints).
 * Voraussetzung: `npx supabase start` + `npx supabase db reset` lokal
 * ausgefuehrt (siehe quickstart.md).
 */
describe("createPoll (DB-Ebene)", () => {
  const supabase = createTestClient();

  it("legt einen Poll mit gueltigem Titel und Optionen an", async () => {
    const { data: poll, error } = await supabase
      .from("polls")
      .insert({ title: "Testabstimmung Integration" })
      .select("id, token, title")
      .single();

    expect(error).toBeNull();
    expect(poll?.token).toBeTruthy();

    const { error: optionsError } = await supabase.from("options").insert([
      { poll_id: poll!.id, text: "Option A", created_by_name: "Tester" },
      { poll_id: poll!.id, text: "Option B", created_by_name: "Tester" },
    ]);

    expect(optionsError).toBeNull();
  });

  it("lehnt einen zu kurzen Titel per DB-Constraint ab (FR-001/FR-002)", async () => {
    const { error } = await supabase.from("polls").insert({ title: "ab" });
    expect(error).not.toBeNull();
  });
});
