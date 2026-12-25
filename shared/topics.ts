/** Who you play when there's nobody about. An AI, and the screen says so. */
export const RIVAL = { name: "Roxy" } as const;

/** Ready to go. Tricky on purpose, and each was put through the real search three times to check it always comes out the same way. */
export const TOPICS = [
  { question: "Which came first, the fax machine or the telephone?", a: "Fax machine", b: "Telephone" },
  { question: "Which are there more of, trees on Earth or stars in the Milky Way?", a: "Trees", b: "Stars" },
  { question: "Which is older, Oxford University or the Aztec Empire?", a: "Oxford", b: "The Aztecs" },
  { question: "Did Cleopatra live closer in time to the Moon landing or to the building of the Great Pyramid?", a: "Moon landing", b: "Great Pyramid" },
  { question: "Which was invented first, the lighter or the match?", a: "The lighter", b: "The match" },
  { question: "Which is further west, Reno or Los Angeles?", a: "Reno", b: "Los Angeles" },
  { question: "What colour is a polar bear’s skin?", a: "Black", b: "White" },
  { question: "Is a strawberry really a berry?", a: "Yes", b: "No" },
  { question: "Was Nintendo founded before 1900?", a: "Yes", b: "No" },
  { question: "Does the Eiffel Tower get taller in summer?", a: "Yes", b: "No" },
  { question: "Which is hotter, a bolt of lightning or the surface of the Sun?", a: "Lightning", b: "The Sun" },
  { question: "Which is further west, Edinburgh or Bristol?", a: "Edinburgh", b: "Bristol" },
] as const;
