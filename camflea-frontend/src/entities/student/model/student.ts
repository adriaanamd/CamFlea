import type { Tables } from "@/shared/api/supabase/types";

type ListingRow = Tables<"marketplace_listings">;
export type Profile = Omit<Tables<"student_profiles">, "email">;

export type PublicStudentProfile = Pick<
  Profile,
  | "user_id"
  | "first_name"
  | "last_name"
  | "school"
  | "program"
  | "year_level"
  | "profile_image"
  | "bio"
>;

export type PublicStudentProfileResult = {
  profile: PublicStudentProfile | null;
  listings: ListingRow[];
  listingSections?: {
    available: ListingRow[];
    reserved: ListingRow[];
    sold: ListingRow[];
  };
};

export type SessionSnapshot =
  | { user: null }
  | {
      user: { id: string; firstName: string; profileImage: string | null; program: string | null };
      unreadCount: number;
      isAdmin: boolean;
      isStaff: boolean;
      roleCheckFailed: boolean;
      account: {
        status: string;
        reason: string | null;
        restriction_expires_at: string | null;
        warning_count: number;
      } | null;
    };
