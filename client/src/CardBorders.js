export const CARD_BORDER_DEFINITIONS = Object.freeze({
  classic: { id: "classic", name: "Classic Frame", description: "The standard Gauntlet frame.", colors: ["#4d3828", "#c8a66a"], motif: "plain" },
  rumin: { id: "rumin", name: "Rumin Triumph", description: "Gilded scales, imperial roads, and a disciplined laurel edge.", colors: ["#5b1e18", "#d8a84f"], motif: "laurel" },
  sheen: { id: "sheen", name: "Sheen Living Bough", description: "A living green frame threaded with roots and new growth.", colors: ["#173d2a", "#8bcf77"], motif: "roots" },
  frumo: { id: "frumo", name: "Frumo High Tide", description: "Deep-water blue with silver currents and command pennants.", colors: ["#153b5a", "#78c8df"], motif: "waves" },
  bizi: { id: "bizi", name: "Bizi Conduit", description: "A precise violet circuit frame carrying organized energy.", colors: ["#38224f", "#c18ee8"], motif: "circuit" },
  mekan: { id: "mekan", name: "Mekan Eternal Festival", description: "A celebratory frame of lantern gold, rhythm, and remembered guests.", colors: ["#5c291f", "#f3b84f"], motif: "festival" },
  jali: { id: "jali", name: "Jali Revenant Guard", description: "Obsidian ranks bound by ancestral crimson and returned honor.", colors: ["#241d2c", "#d76b79"], motif: "chevron" },
  gracus: { id: "gracus", name: "Gracus Arena Laurels", description: "Sunlit stone, champion bronze, and the geometry of the arena.", colors: ["#57331f", "#e6b866"], motif: "arena" },
  indela: { id: "indela", name: "Indela Twin Omen", description: "Fire and frost meet along a frame written like a theorem.", colors: ["#284d72", "#f08b5d"], motif: "omen" },
  zynarth: { id: "zynarth", name: "Zynarth Broodframe", description: "Layered chitin and bioluminescent growth from a living ecology.", colors: ["#23361f", "#9ed05d"], motif: "chitin" },
  "astral-vanguard": { id: "astral-vanguard", name: "Vanguard Orbital", description: "A modular human frame combining signals, armor, and hybrid systems.", colors: ["#173553", "#71bdf2"], motif: "orbital" },
  xendra: { id: "xendra", name: "Xen’Dra Aspect", description: "An unstable edge whose geometry seems to change when unobserved.", colors: ["#241438", "#d789ee"], motif: "fracture" }
});

export function getCardBorderDefinition(borderId = "classic") {
  return CARD_BORDER_DEFINITIONS[borderId] || CARD_BORDER_DEFINITIONS.classic;
}

export function cardBorderStyle(borderId = "classic") {
  const definition = getCardBorderDefinition(borderId);
  return {
    "--card-border-dark": definition.colors[0],
    "--card-border-light": definition.colors[1]
  };
}
