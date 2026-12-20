import type { DepartmentCode } from "./department.ts";

export type DepartmentKeywordRule = {
  /** Normalized phrase or single keyword matched on word boundaries. */
  term: string;
  /** Relative signal strength (0.4 = supporting, 0.7 = strong, 1.0 = unambiguous). */
  weight: number;
};

/**
 * Curated keyword rules for inferring department-related listings from title,
 * description, and category without requiring extra fields on the create form.
 */
export const DEPARTMENT_KEYWORD_RULES: Record<DepartmentCode, readonly DepartmentKeywordRule[]> = {
  ccs: [
    { term: "programming", weight: 1.0 },
    { term: "algorithm", weight: 1.0 },
    { term: "algorithms", weight: 1.0 },
    { term: "data structures", weight: 1.0 },
    { term: "database", weight: 0.9 },
    { term: "sql", weight: 1.0 },
    { term: "python", weight: 1.0 },
    { term: "java", weight: 1.0 },
    { term: "javascript", weight: 1.0 },
    { term: "typescript", weight: 1.0 },
    { term: "software engineering", weight: 1.0 },
    { term: "web development", weight: 1.0 },
    { term: "computer science", weight: 1.0 },
    { term: "information technology", weight: 1.0 },
    { term: "information systems", weight: 1.0 },
    { term: "multimedia computing", weight: 1.0 },
    { term: "cybersecurity", weight: 1.0 },
    { term: "compiler", weight: 1.0 },
    { term: "operating system", weight: 0.9 },
    { term: "networking", weight: 0.9 },
    { term: "linux", weight: 0.9 },
    { term: "arduino", weight: 1.0 },
    { term: "raspberry pi", weight: 1.0 },
    { term: "microcontroller", weight: 1.0 },
    { term: "breadboard", weight: 0.9 },
    { term: "mechanical keyboard", weight: 0.8 },
    { term: "keyboard", weight: 0.6 },
    { term: "laptop", weight: 0.65 },
    { term: "monitor", weight: 0.6 },
    { term: "ssd", weight: 0.85 },
    { term: "nvme", weight: 0.9 },
    { term: "ram", weight: 0.75 },
    { term: "gpu", weight: 0.85 },
    { term: "router", weight: 0.8 },
    { term: "ethernet", weight: 0.85 },
    { term: "usb hub", weight: 0.65 },
    { term: "mouse", weight: 0.5 },
    { term: "webcam", weight: 0.55 },
    { term: "coding", weight: 0.95 },
    { term: "ccs", weight: 1.0 },
    { term: "bscs", weight: 1.0 },
    { term: "bsit", weight: 1.0 },
    { term: "bsis", weight: 1.0 },
    { term: "bsemc", weight: 1.0 },
  ],
  cba: [
    { term: "accounting", weight: 1.0 },
    { term: "accountancy", weight: 1.0 },
    { term: "auditing", weight: 1.0 },
    { term: "taxation", weight: 1.0 },
    { term: "bookkeeping", weight: 1.0 },
    { term: "ledger", weight: 0.9 },
    { term: "financial accounting", weight: 1.0 },
    { term: "managerial accounting", weight: 1.0 },
    { term: "cost accounting", weight: 1.0 },
    { term: "business administration", weight: 1.0 },
    { term: "business law", weight: 1.0 },
    { term: "customs administration", weight: 1.0 },
    { term: "tariff", weight: 0.95 },
    { term: "financial calculator", weight: 1.0 },
    { term: "economics", weight: 0.8 },
    { term: "microeconomics", weight: 0.95 },
    { term: "macroeconomics", weight: 0.95 },
    { term: "marketing", weight: 0.8 },
    { term: "finance", weight: 0.85 },
    { term: "investment", weight: 0.7 },
    { term: "entrepreneurship", weight: 0.85 },
    { term: "blazer", weight: 0.6 },
    { term: "corporate attire", weight: 0.8 },
    { term: "briefcase", weight: 0.75 },
    { term: "cpa", weight: 1.0 },
    { term: "cba", weight: 1.0 },
    { term: "bsa", weight: 1.0 },
    { term: "bsba", weight: 1.0 },
    { term: "bsca", weight: 1.0 },
  ],
  ceas: [
    { term: "lesson plan", weight: 1.0 },
    { term: "pedagogy", weight: 1.0 },
    { term: "education", weight: 0.85 },
    { term: "teaching", weight: 0.85 },
    { term: "classroom", weight: 0.7 },
    { term: "visual aids", weight: 0.9 },
    { term: "flashcards", weight: 0.75 },
    { term: "whiteboard", weight: 0.7 },
    { term: "curriculum", weight: 0.95 },
    { term: "child development", weight: 0.95 },
    { term: "journalism", weight: 1.0 },
    { term: "mass communication", weight: 1.0 },
    { term: "broadcasting", weight: 0.95 },
    { term: "public speaking", weight: 0.8 },
    { term: "literature", weight: 0.75 },
    { term: "linguistics", weight: 0.95 },
    { term: "tripod", weight: 0.65 },
    { term: "ring light", weight: 0.6 },
    { term: "microphone", weight: 0.7 },
    { term: "dslr", weight: 0.8 },
    { term: "camera", weight: 0.65 },
    { term: "whistle", weight: 0.65 },
    { term: "physical education", weight: 1.0 },
    { term: "teacher certificate", weight: 1.0 },
    { term: "let reviewer", weight: 1.0 },
    { term: "ceas", weight: 1.0 },
    { term: "beed", weight: 1.0 },
    { term: "bsed", weight: 1.0 },
    { term: "bped", weight: 1.0 },
    { term: "bacomm", weight: 1.0 },
  ],
  cahs: [
    { term: "stethoscope", weight: 1.0 },
    { term: "sphygmomanometer", weight: 1.0 },
    { term: "bp apparatus", weight: 1.0 },
    { term: "pulse oximeter", weight: 1.0 },
    { term: "thermometer", weight: 0.85 },
    { term: "penlight", weight: 0.95 },
    { term: "scrub suit", weight: 1.0 },
    { term: "scrubs", weight: 1.0 },
    { term: "lab coat", weight: 0.95 },
    { term: "duty shoes", weight: 0.95 },
    { term: "duty bag", weight: 0.95 },
    { term: "nursing", weight: 1.0 },
    { term: "midwifery", weight: 1.0 },
    { term: "anatomy", weight: 1.0 },
    { term: "physiology", weight: 1.0 },
    { term: "pharmacology", weight: 1.0 },
    { term: "pathophysiology", weight: 1.0 },
    { term: "microbiology", weight: 0.9 },
    { term: "clinical", weight: 0.9 },
    { term: "medical", weight: 0.85 },
    { term: "bandage", weight: 0.8 },
    { term: "gauze", weight: 0.85 },
    { term: "syringe", weight: 0.85 },
    { term: "pnle", weight: 1.0 },
    { term: "nclex", weight: 1.0 },
    { term: "cahs", weight: 1.0 },
    { term: "bsn", weight: 1.0 },
    { term: "bsm", weight: 1.0 },
  ],
  chtm: [
    { term: "chef coat", weight: 1.0 },
    { term: "chef jacket", weight: 1.0 },
    { term: "toque", weight: 1.0 },
    { term: "apron", weight: 0.85 },
    { term: "knife kit", weight: 1.0 },
    { term: "culinary", weight: 1.0 },
    { term: "baking", weight: 0.9 },
    { term: "pastry", weight: 0.9 },
    { term: "kitchenware", weight: 0.8 },
    { term: "hospitality", weight: 1.0 },
    { term: "tourism", weight: 1.0 },
    { term: "housekeeping", weight: 1.0 },
    { term: "bartender", weight: 1.0 },
    { term: "cocktail", weight: 0.9 },
    { term: "shaker", weight: 0.7 },
    { term: "tableware", weight: 0.8 },
    { term: "luggage", weight: 0.75 },
    { term: "suitcase", weight: 0.75 },
    { term: "passport holder", weight: 0.8 },
    { term: "travel bag", weight: 0.65 },
    { term: "flight attendant", weight: 0.95 },
    { term: "front desk", weight: 0.9 },
    { term: "menu", weight: 0.6 },
    { term: "food safety", weight: 0.95 },
    { term: "chtm", weight: 1.0 },
    { term: "bshm", weight: 1.0 },
    { term: "bstm", weight: 1.0 },
  ],
};

const patternCache = new Map<string, RegExp>();

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function normalizeForMatch(value: string) {
  return value
    .normalize("NFKD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function termPattern(term: string) {
  let pattern = patternCache.get(term);
  if (!pattern) {
    pattern = new RegExp(`(?:^| )${escapeRegex(term)}(?: |$)`);
    patternCache.set(term, pattern);
  }
  return pattern;
}

/**
 * Returns a normalized keyword affinity score in [0, 1] for how strongly a
 * listing's text relates to the given department.
 */
export function departmentKeywordScore(
  department: DepartmentCode,
  listing: { title: string; description: string; category: string },
): number {
  const haystack = normalizeForMatch(`${listing.title} ${listing.description} ${listing.category}`);
  if (!haystack) return 0;

  let bestWeight = 0;
  let totalWeight = 0;
  let matches = 0;
  for (const rule of DEPARTMENT_KEYWORD_RULES[department]) {
    if (termPattern(rule.term).test(haystack)) {
      matches += 1;
      totalWeight += rule.weight;
      if (rule.weight > bestWeight) bestWeight = rule.weight;
    }
  }
  if (!matches) return 0;
  // Strong single match or multiple supporting matches saturate cleanly near 1.0.
  return Math.min(1, bestWeight * 0.7 + Math.min(totalWeight - bestWeight, 1.0) * 0.3);
}

/** Minimum keyword score required to treat a listing as department-related by text alone. */
export const KEYWORD_RELATED_THRESHOLD = 0.35;

export function isKeywordRelatedToDepartment(
  department: DepartmentCode,
  listing: { title: string; description: string; category: string },
  threshold = KEYWORD_RELATED_THRESHOLD,
): boolean {
  return departmentKeywordScore(department, listing) >= threshold;
}
