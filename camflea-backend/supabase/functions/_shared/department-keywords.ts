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
  cba: [],
  ceas: [],
  cahs: [],
  chtm: [],
};
