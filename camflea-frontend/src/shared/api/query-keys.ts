/** Centralized React Query key factories grouped by domain. */
export const queryKeys = {
  marketplace: {
    all: ["marketplace"] as const,
    bootstrap: () => ["marketplace", "bootstrap"] as const,
  },
  listings: {
    all: ["listings"] as const,
    landing: () => ["listings", "landing"] as const,
    browse: () => ["listings", "browse"] as const,
    detail: (id: string) => ["listings", "detail", id] as const,
    watch: (id: string) => ["listings", "watch", id] as const,
  },
  students: {
    all: ["students"] as const,
    session: () => ["students", "session"] as const,
    publicProfile: (studentId: string) => ["students", "public-profile", studentId] as const,
  },
  transactions: {
    all: ["transactions"] as const,
  },
  messages: {
    all: ["messages"] as const,
    thread: (participantId: string) => ["messages", "thread", participantId] as const,
  },
  notifications: {
    all: ["notifications"] as const,
  },
  feedback: {
    all: ["feedback"] as const,
    sellerReviews: (sellerId: string) => ["feedback", "seller-reviews", sellerId] as const,
  },
  reports: {
    all: ["reports"] as const,
    staff: (status: string, page: number) => ["reports", "staff", status, page] as const,
    evidence: (reportId: string) => ["reports", "evidence", reportId] as const,
  },
  admin: {
    all: ["admin"] as const,
    workspace: () => ["admin", "workspace"] as const,
  },
} as const;
