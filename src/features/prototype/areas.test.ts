import { describe, expect, it } from "vitest";
import { draftOffer, fragmentsForArea, proposeAreas, splitSentences } from "./areas";

describe("E01 fragments", () => {
  const sources = {
    answer:
      "Wprowadziłam zmianę w pracy zespołu obsługi. Wybór modelu należał do inżyniera. Lubię góry.",
    cv: "2022–2026: badania z użytkownikami i wdrożenia.",
    profile: "",
  };
  it("returns only verbatim sentences with their source", () => {
    const fragments = fragmentsForArea({ name: "Zmiana procesu w zespole", ask: "" }, sources);
    expect(fragments.length).toBeGreaterThan(0);
    for (const f of fragments) expect(sources[f.source]).toContain(f.quote);
  });
  it("adds the neighbouring division-of-work sentence as context", () => {
    const [first] = fragmentsForArea({ name: "Zmiana w zespole", ask: "" }, sources);
    expect(first.context).toBe("Wybór modelu należał do inżyniera.");
  });
  it("returns nothing rather than padding unrelated text", () => {
    expect(fragmentsForArea({ name: "Budżet sponsora", ask: "" }, sources)).toEqual([]);
  });
});

describe("E01 drafting", () => {
  it("never invents a project and keeps only recruiter text", () => {
    const draft = draftOffer("Rola", "detailed", "", { scope: "Wdrażanie automatyzacji." });
    expect(draft.description).toContain("Wdrażanie automatyzacji.");
    expect(draft.description).not.toContain("projekt");
  });
  it("proposes a project area only when a project is given", () => {
    expect(proposeAreas("apply", "")).toHaveLength(3);
    expect(proposeAreas("apply", "Uporządkujesz odpowiedzi. Potem więcej.")).toHaveLength(4);
  });
  it("splits Polish sentences", () => {
    expect(splitSentences("Ala ma kota. Żaba skacze.")).toEqual(["Ala ma kota.", "Żaba skacze."]);
  });
});
