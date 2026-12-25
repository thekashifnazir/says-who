/** The game on the home page. Its proof is a real check, saved on 24 December 2026. */
export const OPENER = {
  question: "Which have been around longer, sharks or trees?",
  a: "Sharks", b: "Trees", rival: "Mo", right: "a",
  clue: "The earliest species that we could classify as “tree,” the now-extinct Archaeopteris, lived around 350 million years ago", // smithsonianmag.com, word for word
  proof: {
    url: "https://www.nhm.ac.uk/discover/shark-evolution-a-450-million-year-timeline.html",
    site: "nhm.ac.uk",
    quote: "Sharks have been around for hundreds of millions of years, appearing in the fossil record before trees even existed",
  },
} as const;
