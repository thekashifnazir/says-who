/**
 * What each AI really answered from memory, with no searching, on 24 December 2026.
 * Saved, so a game can't be held up by one. "right" is out of all the questions.
 */
export type Rival = {
  id: string;
  name: string;
  about: string;
  right: number;
  picks: Record<string, { pick: "a" | "b"; sure: 1 | 2 | 3 }>;
};

export const RIVALS: Rival[] = [
  {
    "id": "llama",
    "name": "Llama 3.1",
    "about": "8 billion parameters, runs on a laptop",
    "right": 15,
    "picks": {
      "monocle": {
        "pick": "a",
        "sure": 1
      },
      "vader": {
        "pick": "a",
        "sure": 3
      },
      "darcy": {
        "pick": "a",
        "sure": 3
      },
      "cornucopia": {
        "pick": "a",
        "sure": 2
      },
      "looney": {
        "pick": "a",
        "sure": 3
      },
      "miami": {
        "pick": "a",
        "sure": 3
      },
      "sand": {
        "pick": "b",
        "sure": 1
      },
      "boil": {
        "pick": "a",
        "sure": 3
      },
      "lightyear": {
        "pick": "b",
        "sure": 3
      },
      "tv": {
        "pick": "b",
        "sure": 3
      },
      "sugar": {
        "pick": "b",
        "sure": 3
      },
      "shaving": {
        "pick": "b",
        "sure": 3
      },
      "water": {
        "pick": "b",
        "sure": 3
      },
      "tenpercent": {
        "pick": "a",
        "sure": 1
      },
      "styles": {
        "pick": "a",
        "sure": 1
      },
      "dinos": {
        "pick": "a",
        "sure": 3
      },
      "sprouts": {
        "pick": "b",
        "sure": 3
      },
      "mcvities": {
        "pick": "b",
        "sure": 3
      },
      "memory": {
        "pick": "a",
        "sure": 3
      },
      "bears": {
        "pick": "a",
        "sure": 3
      },
      "mozart": {
        "pick": "a",
        "sure": 1
      },
      "george": {
        "pick": "a",
        "sure": 1
      },
      "crisps": {
        "pick": "b",
        "sure": 3
      },
      "northpole": {
        "pick": "a",
        "sure": 2
      },
      "genie": {
        "pick": "a",
        "sure": 1
      },
      "sunearth": {
        "pick": "a",
        "sure": 3
      },
      "dogs": {
        "pick": "b",
        "sure": 3
      },
      "unionjack": {
        "pick": "a",
        "sure": 1
      },
      "starsigns": {
        "pick": "b",
        "sure": 3
      }
    }
  },
  {
    "id": "ministral",
    "name": "Ministral 3",
    "about": "8.9 billion parameters, runs on a laptop",
    "right": 23,
    "picks": {
      "monocle": {
        "pick": "b",
        "sure": 3
      },
      "vader": {
        "pick": "b",
        "sure": 3
      },
      "darcy": {
        "pick": "a",
        "sure": 3
      },
      "cornucopia": {
        "pick": "a",
        "sure": 2
      },
      "looney": {
        "pick": "a",
        "sure": 3
      },
      "miami": {
        "pick": "b",
        "sure": 3
      },
      "sand": {
        "pick": "a",
        "sure": 3
      },
      "boil": {
        "pick": "a",
        "sure": 3
      },
      "lightyear": {
        "pick": "b",
        "sure": 3
      },
      "tv": {
        "pick": "b",
        "sure": 3
      },
      "sugar": {
        "pick": "b",
        "sure": 2
      },
      "shaving": {
        "pick": "a",
        "sure": 2
      },
      "water": {
        "pick": "b",
        "sure": 3
      },
      "tenpercent": {
        "pick": "a",
        "sure": 2
      },
      "styles": {
        "pick": "b",
        "sure": 2
      },
      "dinos": {
        "pick": "a",
        "sure": 3
      },
      "sprouts": {
        "pick": "a",
        "sure": 3
      },
      "mcvities": {
        "pick": "a",
        "sure": 3
      },
      "memory": {
        "pick": "b",
        "sure": 2
      },
      "bears": {
        "pick": "a",
        "sure": 3
      },
      "mozart": {
        "pick": "b",
        "sure": 2
      },
      "george": {
        "pick": "b",
        "sure": 3
      },
      "crisps": {
        "pick": "b",
        "sure": 2
      },
      "northpole": {
        "pick": "a",
        "sure": 3
      },
      "genie": {
        "pick": "a",
        "sure": 3
      },
      "sunearth": {
        "pick": "a",
        "sure": 3
      },
      "dogs": {
        "pick": "b",
        "sure": 2
      },
      "unionjack": {
        "pick": "b",
        "sure": 3
      },
      "starsigns": {
        "pick": "b",
        "sure": 3
      }
    }
  },
  {
    "id": "haiku",
    "name": "Claude Haiku 5.5",
    "about": "Fast, clever, very sure of itself",
    "right": 25,
    "picks": {
      "monocle": {
        "pick": "a",
        "sure": 3
      },
      "vader": {
        "pick": "b",
        "sure": 3
      },
      "darcy": {
        "pick": "a",
        "sure": 3
      },
      "cornucopia": {
        "pick": "a",
        "sure": 3
      },
      "looney": {
        "pick": "a",
        "sure": 3
      },
      "miami": {
        "pick": "b",
        "sure": 3
      },
      "sand": {
        "pick": "a",
        "sure": 3
      },
      "boil": {
        "pick": "a",
        "sure": 3
      },
      "lightyear": {
        "pick": "b",
        "sure": 3
      },
      "tv": {
        "pick": "b",
        "sure": 3
      },
      "sugar": {
        "pick": "b",
        "sure": 3
      },
      "shaving": {
        "pick": "a",
        "sure": 3
      },
      "water": {
        "pick": "b",
        "sure": 3
      },
      "tenpercent": {
        "pick": "b",
        "sure": 3
      },
      "styles": {
        "pick": "b",
        "sure": 3
      },
      "dinos": {
        "pick": "a",
        "sure": 3
      },
      "sprouts": {
        "pick": "a",
        "sure": 3
      },
      "mcvities": {
        "pick": "b",
        "sure": 3
      },
      "memory": {
        "pick": "b",
        "sure": 3
      },
      "bears": {
        "pick": "a",
        "sure": 3
      },
      "mozart": {
        "pick": "b",
        "sure": 3
      },
      "george": {
        "pick": "a",
        "sure": 3
      },
      "crisps": {
        "pick": "a",
        "sure": 2
      },
      "northpole": {
        "pick": "a",
        "sure": 3
      },
      "genie": {
        "pick": "a",
        "sure": 3
      },
      "sunearth": {
        "pick": "a",
        "sure": 3
      },
      "dogs": {
        "pick": "b",
        "sure": 3
      },
      "unionjack": {
        "pick": "a",
        "sure": 2
      },
      "starsigns": {
        "pick": "b",
        "sure": 3
      }
    }
  },
  {
    "id": "sonnet",
    "name": "Claude Sonnet 5.6",
    "about": "The big one",
    "right": 29,
    "picks": {
      "monocle": {
        "pick": "b",
        "sure": 3
      },
      "vader": {
        "pick": "b",
        "sure": 3
      },
      "darcy": {
        "pick": "b",
        "sure": 3
      },
      "cornucopia": {
        "pick": "b",
        "sure": 3
      },
      "looney": {
        "pick": "a",
        "sure": 3
      },
      "miami": {
        "pick": "b",
        "sure": 3
      },
      "sand": {
        "pick": "a",
        "sure": 3
      },
      "boil": {
        "pick": "a",
        "sure": 3
      },
      "lightyear": {
        "pick": "b",
        "sure": 3
      },
      "tv": {
        "pick": "b",
        "sure": 3
      },
      "sugar": {
        "pick": "b",
        "sure": 3
      },
      "shaving": {
        "pick": "a",
        "sure": 3
      },
      "water": {
        "pick": "b",
        "sure": 3
      },
      "tenpercent": {
        "pick": "b",
        "sure": 3
      },
      "styles": {
        "pick": "b",
        "sure": 3
      },
      "dinos": {
        "pick": "a",
        "sure": 3
      },
      "sprouts": {
        "pick": "a",
        "sure": 3
      },
      "mcvities": {
        "pick": "b",
        "sure": 3
      },
      "memory": {
        "pick": "b",
        "sure": 3
      },
      "bears": {
        "pick": "a",
        "sure": 3
      },
      "mozart": {
        "pick": "b",
        "sure": 3
      },
      "george": {
        "pick": "b",
        "sure": 3
      },
      "crisps": {
        "pick": "a",
        "sure": 2
      },
      "northpole": {
        "pick": "a",
        "sure": 3
      },
      "genie": {
        "pick": "a",
        "sure": 3
      },
      "sunearth": {
        "pick": "a",
        "sure": 3
      },
      "dogs": {
        "pick": "b",
        "sure": 3
      },
      "unionjack": {
        "pick": "a",
        "sure": 3
      },
      "starsigns": {
        "pick": "b",
        "sure": 3
      }
    }
  }
];

export const rivalById = (id: string) => RIVALS.find((r) => r.id === id);
/** The one that turns up in group games. */
export const HOUSE_RIVAL = rivalById("haiku")!;
