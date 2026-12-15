// Category vocabulary shared by the landing and browse filters.
const related = new Map<string, string[]>([
  [
    "books",
    [
      "book",
      "textbook",
      "notebook",
      "workbook",
      "study guide",
      "stationery",
      "pen",
      "pencil",
      "calculator",
      "ruler",
      "highlighter",
      "binder",
      "notepad",
      "folder",
      "backpack",
      "school supplies",
    ],
  ],
  [
    "clothes",
    [
      "clothes",
      "shirt",
      "t-shirt",
      "pants",
      "jeans",
      "shorts",
      "dress",
      "skirt",
      "jacket",
      "coat",
      "hoodie",
      "sweater",
      "socks",
      "underwear",
    ],
  ],
  [
    "accessories",
    [
      "accessories",
      "belt",
      "hat",
      "cap",
      "scarf",
      "gloves",
      "wallet",
      "sunglasses",
      "watch",
      "jewelry",
    ],
  ],
  [
    "self care",
    [
      "self care",
      "skincare",
      "cosmetics",
      "makeup",
      "toiletries",
      "soap",
      "shampoo",
      "conditioner",
      "perfume",
      "deodorant",
      "razor",
      "grooming",
    ],
  ],
  [
    "gadgets",
    [
      "laptop",
      "computer",
      "desktop",
      "pc",
      "macbook",
      "tablet",
      "ipad",
      "phone",
      "mobile",
      "smartphone",
      "charger",
      "powerbank",
      "usb cable",
      "adapter",
      "monitor",
      "keyboard",
      "mouse",
      "headphones",
      "earphones",
      "speaker",
      "camera",
      "dslr",
      "action camera",
      "smartwatch",
      "router",
      "console",
    ],
  ],
  [
    "electronics",
    [
      "electronics",
      "tv",
      "monitor",
      "speaker",
      "projector",
      "printer",
      "scanner",
      "router",
      "modem",
      "hard drive",
      "ssd",
      "usb",
      "hdmi",
    ],
  ],
  [
    "instruments",
    [
      "guitar",
      "piano",
      "keyboard (instrument)",
      "ukulele",
      "violin",
      "drums",
      "flute",
      "saxophone",
      "trumpet",
      "instrument",
      "amp",
      "microphone",
    ],
  ],
  [
    "recreation",
    [
      "recreation",
      "board game",
      "card game",
      "puzzle",
      "drone",
      "skateboard",
      "scooter",
      "bicycle",
      "bike",
      "rollerblades",
      "fishing rod",
    ],
  ],
  [
    "crafted",
    [
      "handmade",
      "crafted",
      "handicraft",
      "art",
      "painting",
      "drawing",
      "ceramic",
      "knitted",
      "sewn",
      "handmade jewelry",
    ],
  ],
  [
    "collectibles",
    [
      "collectible",
      "trading cards",
      "pokemon",
      "baseball cards",
      "stamps",
      "coins",
      "figurine",
      "vintage",
      "antique",
    ],
  ],
  [
    "sports",
    [
      "sports",
      "fitness",
      "gym",
      "dumbbell",
      "barbell",
      "treadmill",
      "yoga mat",
      "resistance band",
      "basketball",
      "football",
      "soccer ball",
      "tennis racket",
      "badminton",
      "helmet",
      "cleats",
      "jersey",
    ],
  ],
  [
    "outdoor",
    [
      "outdoor",
      "camping",
      "tent",
      "sleeping bag",
      "backpacking",
      "hiking",
      "kayak",
      "bicycle",
      "bike pump",
      "camp stove",
    ],
  ],
]);

function nearWord(word: string, query: string) {
  if (Math.abs(word.length - query.length) > 1) return false;
  let i = 0;
  while (i < word.length && word[i] === query[i]) i++;
  if (word.length === query.length) {
    return (
      word.slice(i + 1) === query.slice(i + 1) ||
      (word[i] === query[i + 1] &&
        word[i + 1] === query[i] &&
        word.slice(i + 2) === query.slice(i + 2))
    );
  }
  return word.length > query.length
    ? word.slice(i + 1) === query.slice(i)
    : word.slice(i) === query.slice(i + 1);
}

export function searchRank(query: string, fields: string[]) {
  if (!query) return 0;
  const text = fields.join(" ").toLowerCase();
  if (text.includes(query)) return 0;
  const words = text.split(/[^\p{L}\p{N}]+/u);
  const terms = related.get(query);
  if (terms?.some((term) => (term.length <= 3 ? words.includes(term) : text.includes(term))))
    return 1;
  if (
    !terms &&
    query.length >= 5 &&
    !query.includes(" ") &&
    words.some((word) => nearWord(word, query))
  )
    return 2;
  return -1;
}
