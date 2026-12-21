import { cardBorderStyle, getCardBorderDefinition } from "./CardBorders";

test("resolves faction border identities and safely falls back to classic", () => {
  expect(getCardBorderDefinition("rumin")).toMatchObject({ id: "rumin", motif: "laurel" });
  expect(getCardBorderDefinition("zynarth")).toMatchObject({ id: "zynarth", motif: "chitin" });
  expect(getCardBorderDefinition("missing")).toMatchObject({ id: "classic" });
});

test("exposes the selected border palette as CSS variables", () => {
  expect(cardBorderStyle("xendra")).toEqual({
    "--card-border-dark": "#241438",
    "--card-border-light": "#d789ee"
  });
});
