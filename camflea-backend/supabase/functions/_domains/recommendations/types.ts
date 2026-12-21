export type FeedListing = {
  id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  price_type: string;
  price: number | null;
  price_min: number | null;
  price_max: number | null;
  seller_id: string;
  is_pinned: boolean;
  is_verified: boolean;
  created_at: string;
  [key: string]: unknown;
};

export type FeedInteraction = {
  listing_id: string;
  title: string;
  description: string;
  category: string;
  condition: string;
  price: number | null;
  weight: number;
};

export type FeedSignals = {
  interactions?: FeedInteraction[];
  collaborative?: Record<string, number>;
  community?: Record<string, number>;
  viewer_department?: string | null;
  seller_departments?: Record<string, string>;
  department_listings?: Record<string, number>;
  department_categories?: Record<string, number>;
};

export type RecommendationTier = 0 | 1 | 2 | 3 | 4 | 5;

export type RankedFeedEntry<T extends FeedListing> = {
  listing: T;
  tier: RecommendationTier;
  score: number;
  departmentRelatedScore: number;
  isDepartmentPosted: boolean;
  isDepartmentRelated: boolean;
  isPreferenceMatch: boolean;
};
