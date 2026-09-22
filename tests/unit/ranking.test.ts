import { sortByVoteCountDescending } from "@/lib/ranking";

describe("sortByVoteCountDescending (US-E1/FR-013)", () => {
  it("sortiert Optionen absteigend nach Stimmenzahl", () => {
    const options = [
      { id: "a", voteCount: 1 },
      { id: "b", voteCount: 3 },
      { id: "c", voteCount: 0 },
      { id: "d", voteCount: 2 },
    ];

    expect(sortByVoteCountDescending(options).map((o) => o.id)).toEqual([
      "b",
      "d",
      "a",
      "c",
    ]);
  });

  it("veraendert das Original-Array nicht (reine Funktion)", () => {
    const options = [
      { id: "a", voteCount: 1 },
      { id: "b", voteCount: 2 },
    ];
    const original = [...options];

    sortByVoteCountDescending(options);

    expect(options).toEqual(original);
  });
});
