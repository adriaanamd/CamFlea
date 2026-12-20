import type { ListingInput } from "@/lib/validation/listing";
// Typed browser client for CamFlea's Supabase Edge Functions.
// .tsx components call these domain methods instead of querying Supabase directly.
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import type { TransactionAction } from "@/lib/camflea-workflow";
import { invokeFunction, setCamfleaMfaToken } from "@/lib/api/transport";
import type { ProgramTheme } from "@/lib/program-theme";

export type DepartmentCode = Exclude<ProgramTheme, "default">;

const BUCKET = "camflea-listings";

export type Listing = Tables<"marketplace_listings">;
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
  listings: Listing[];
  listingSections?: {
    available: Listing[];
    reserved: Listing[];
    sold: Listing[];
  };
};
export type Transaction = Tables<"marketplace_transactions"> & { reviewed?: boolean };
export type Notification = Tables<"marketplace_notifications">;
export type Message = Tables<"marketplace_messages">;
export type Report = Tables<"marketplace_reports">;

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

export type Bootstrap = {
  userId: string | null;
  profile: Profile | null;
  profiles: Record<string, Profile>;
  listings: Listing[];
  transactions: Transaction[];
  notifications: Notification[];
  messages: Message[];
};

export const camfleaApi = {
  session: () => invokeFunction<SessionSnapshot>("auth-session"),
  roleRedirect: () =>
    invokeFunction<{ user: { id: string } | null; isAdmin?: boolean; roleCheckFailed?: boolean }>(
      "auth-session",
    ),
  bootstrap: () => invokeFunction<Bootstrap>("marketplace-bootstrap"),
  landingListings: () =>
    invokeFunction<Listing[]>("intelligence-feed", { searchParams: { scope: "landing" } }),
  browseListings: () =>
    invokeFunction<{
      listings: Listing[];
      sellers: Record<
        string,
        { name: string; school: string | null; department?: DepartmentCode | null }
      >;
    }>("intelligence-feed", { searchParams: { scope: "browse" } }),
  getListing: (id: string) =>
    invokeFunction<{ listing: Listing | null; seller: string | null }>("listings-get", {
      searchParams: { id },
    }),
  listingTitles: (ids: string[]) =>
    ids.length
      ? invokeFunction<Record<string, string>>("listings-get", {
          searchParams: { ids: ids.join(",") },
        })
      : Promise.resolve({}),
  profileNames: (ids: string[]) =>
    ids.length
      ? invokeFunction<Record<string, string>>("profiles-lookup", {
          method: "POST",
          body: { ids },
        })
      : Promise.resolve({}),
  publicStudentProfile: (studentId: string) =>
    invokeFunction<PublicStudentProfileResult>("profiles-public-get", {
      searchParams: { id: studentId },
    }),
  createListing: (input: {
    id?: string;
    title: string;
    description: string;
    category: string;
    condition: string;
    meetingPlace: string;
    priceType: string;
    price: number | null;
    priceMin: number | null;
    priceMax: number | null;
    photos: string[];
  }) => invokeFunction<{ id: string }>("listings-create", { method: "POST", body: input }),
  signedUrls: (paths: string[]) =>
    paths.length
      ? invokeFunction<Record<string, string>>("storage-signed-urls", {
          method: "POST",
          body: { paths },
        })
      : Promise.resolve({}),
  addToCart: (listingId: string) =>
    invokeFunction<{ ok: true }>("transactions-cart-add", {
      method: "POST",
      body: { listingId },
    }),
  requestPurchase: (transactionId: string) =>
    invokeFunction<{ ok: true }>("transactions-request", {
      method: "POST",
      body: { transactionId },
    }),
  transitionTransaction: (transactionId: string, action: TransactionAction, reason?: string) =>
    invokeFunction<{ ok: true }>("transactions-transition", {
      method: "POST",
      body: { transactionId, action, ...(reason ? { reason } : {}) },
    }),
  messages: (participantId?: string) =>
    invokeFunction<Message[]>(
      "messages-list",
      participantId ? { searchParams: { participantId } } : {},
    ),
  markThreadRead: (senderId: string) =>
    invokeFunction<number>("messages-mark-read", { method: "POST", body: { senderId } }),
  sendMessage: (
    recipientId: string,
    body: string,
    listingId?: string,
    photos: File[] | File = [],
  ) => {
    const files = photos instanceof File ? [photos] : photos;
    const fields = { recipientId, body, ...(listingId ? { listingId } : {}) };
    if (!files.length)
      return invokeFunction<{ ok: true }>("messages-send", { method: "POST", body: fields });
    const form = new FormData();
    for (const [key, value] of Object.entries(fields)) form.set(key, value);
    files.forEach((photo) => form.append("photos", photo, photo.name));
    return invokeFunction<{ ok: true }>("messages-send", { method: "POST", body: form });
  },
  removeListing: (id: string) =>
    invokeFunction<{ ok: true }>("listings-manage", {
      method: "POST",
      body: { id, action: "remove" },
    }),
  editListing: async (id: string, input: ListingInput, files: File[]) => {
    const uploads = await uploadListingPhotos(id, files);
    const photos = [...input.photos, ...uploads.map((upload) => upload.path)];
    const media = Object.fromEntries(
      uploads.map(({ path, file }) => [path, { mime: file.type, size: file.size }]),
    );
    try {
      return await invokeFunction<{ ok: true }>("listings-manage", {
        method: "POST",
        body: { ...input, photos, media, id, action: "edit" },
      });
    } catch (error) {
      await discardUploads(uploads.map((upload) => upload.path));
      throw error;
    }
  },
  updateOwnProfile: (body: FormData) =>
    invokeFunction<{ ok: true }>("profiles-update", { method: "POST", body }),
  askHelp: (question: string, useAI: boolean) =>
    invokeFunction<{ answer: string }>("help-answer", {
      method: "POST",
      body: { question, useAI },
    }),
  sellerReviews: (sellerId: string) =>
    invokeFunction<{ reviews: { rating: number; message: string; created_at: string }[] }>(
      "feedback",
      { searchParams: { sellerId } },
    ),
  submitFeedback: (transactionId: string, rating: number, message: string) =>
    invokeFunction<{ ok: true }>("feedback", {
      method: "POST",
      body: { transactionId, rating, message },
    }),
  submitReport: (
    listingId: string,
    reportedUserId: string,
    reason: string,
    details?: string,
    files: File[] = [],
  ) => {
    if (!files.length) {
      return invokeFunction<{ ok: true }>("reports-submit", {
        method: "POST",
        body: { listingId, reportedUserId, reason, ...(details ? { details } : {}) },
      });
    }
    const body = new FormData();
    body.set("listingId", listingId);
    body.set("reportedUserId", reportedUserId);
    body.set("reason", reason);
    if (details) body.set("details", details);
    files.forEach((file) => body.append("files", file, file.name));
    return invokeFunction<{ ok: true }>("reports-submit", { method: "POST", body });
  },
  reportEvidence: (reportId: string) =>
    invokeFunction<{ urls: { path: string; url: string }[] }>("report-evidence", {
      searchParams: { reportId },
    }),
  listingWatch: (listingId: string, action: "status" | "subscribe" | "unsubscribe" = "status") =>
    action === "status"
      ? invokeFunction<{ watching: boolean }>("listing-watch", {
          searchParams: { id: listingId },
        })
      : invokeFunction<{ ok: true; watching: boolean }>("listing-watch", {
          method: "POST",
          body: { listingId, action },
        }),
  markNotificationRead: (id: string) =>
    invokeFunction<{ ok: true }>("notifications-read", { method: "POST", body: { id } }),
  markAllNotificationsRead: () =>
    invokeFunction<{ ok: true }>("notifications-read", { method: "POST", body: { all: true } }),
  adminWorkspace: () =>
    invokeFunction<{
      users: Record<string, unknown>[];
      listings: Listing[];
      transactions: Transaction[];
      reports: Report[];
    }>("admin-workspace"),
  adminAction: (body: Record<string, unknown>) =>
    invokeFunction<{ success: true; warningCount?: number }>("admin-workspace", {
      method: "POST",
      body,
    }),
  staffReports: (status: "all" | "open" | "reviewed" | "dismissed" = "all", page = 0) =>
    invokeFunction<{ allowed: boolean; reports: Report[] }>("staff-reports", {
      searchParams: { status, page: String(page) },
    }),
  reviewReport: (id: string, status: "open" | "reviewed" | "dismissed" = "reviewed") =>
    invokeFunction<{ ok: true }>("staff-reports", { method: "POST", body: { id, status } }),
};

/** Resolves listing photo references (storage paths or absolute URLs) to displayable URLs. */
export async function resolvePhotoUrls(photos: string[]): Promise<(string | null)[]> {
  const storagePaths = photos.filter((photo) => photo && !/^https?:\/\//i.test(photo));
  const batchSize = 50; // Maximum paths accepted by storage-signed-urls.
  const batches = [];
  for (let i = 0; i < storagePaths.length; i += batchSize) {
    const paths = storagePaths.slice(i, i + batchSize);
    batches.push(camfleaApi.signedUrls(paths).catch(() => ({})));
  }
  const signed: Record<string, string> = Object.assign({}, ...(await Promise.all(batches)));
  return photos.map((photo) => (/^https?:\/\//i.test(photo) ? photo : (signed[photo] ?? null)));
}

/** Uploads files through short-lived signed upload URLs issued by `storage-upload-urls`. */
export async function uploadListingPhotos(listingId: string, files: File[]) {
  if (!files.length) return [];
  const { uploads } = await invokeFunction<{ uploads: { path: string; token: string }[] }>(
    "storage-upload-urls",
    {
      method: "POST",
      body: { listingId, fileNames: files.map((file) => file.name) },
    },
  );
  const done: { path: string; file: File }[] = [];
  try {
    for (const [index, file] of files.entries()) {
      const upload = uploads[index]!;
      const { error } = await supabase.storage
        .from(BUCKET)
        .uploadToSignedUrl(upload.path, upload.token, file, { contentType: file.type });
      if (error) throw error;
      done.push({ path: upload.path, file });
    }
  } catch (error) {
    await discardUploads(uploads.map((upload) => upload.path));
    throw error;
  }
  return done;
}

export async function discardUploads(paths: string[]) {
  if (paths.length) {
    await invokeFunction("storage-remove-uploads", {
      method: "POST",
      body: { paths },
    }).catch(() => undefined);
  }
}

// ---- Auth and realtime plumbing (no table queries) ------------------------------------------

export async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export const authClient = {
  signIn: (email: string, password: string) =>
    supabase.auth.signInWithPassword({ email, password }),
  signUp: (email: string, password: string, metadata: { first_name: string; last_name: string }) =>
    supabase.auth.signUp({
      email,
      password,
      options: { data: metadata, emailRedirectTo: window.location.origin },
    }),
  signOut: async () => {
    setCamfleaMfaToken(null);
    return supabase.auth.signOut();
  },
  currentUser: () => supabase.auth.getUser(),
  updatePassword: (password: string) => supabase.auth.updateUser({ password }),
  emailMfaSettings: () =>
    invokeFunction<{ enabled: boolean; verified: boolean; email: string | null }>(
      "mfa-email-settings",
    ),
  enableEmailMfa: (enabled: boolean) =>
    invokeFunction<{ enabled: boolean; verified: boolean; email: string | null }>(
      "mfa-email-settings",
      { method: "POST", body: { enabled } },
    ),
  sendEmailMfaCode: () =>
    invokeFunction<{ challengeId: string; expiresAt: string }>("mfa-email-challenge", {
      method: "POST",
      body: {},
    }),
  verifyEmailMfaCode: async (challengeId: string, code: string) => {
    const result = await invokeFunction<{ verificationToken: string; expiresAt: string }>(
      "mfa-email-verify",
      { method: "POST", body: { challengeId, code } },
    );
    setCamfleaMfaToken(result.verificationToken);
    return result;
  },
  resetPassword: (email: string) =>
    supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth?recovery=1`,
    }),
  onChange(callback: (event: string) => void) {
    const { data } = supabase.auth.onAuthStateChange((event) => callback(event));
    return () => data.subscription.unsubscribe();
  },
};

/** Fires `onChange` whenever one of the given marketplace tables changes. Returns an unsubscribe. */
export function subscribeToTables(
  name: string,
  tables: string[],
  onChange: (payload?: unknown) => void,
) {
  let channel = supabase.channel(name);
  for (const table of tables) {
    channel = channel.on("postgres_changes", { event: "*", schema: "public", table }, onChange);
  }
  channel.subscribe();
  return () => {
    void supabase.removeChannel(channel);
  };
}
