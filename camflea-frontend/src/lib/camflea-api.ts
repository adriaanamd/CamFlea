// Compatibility facade delegating to FSD domain API modules under shared/, entities/, and features/.
// New code should import directly from the owning slice (`@/shared/api/*`, `@/entities/*`, `@/features/*`).
import { feedbackApi } from "@/entities/feedback";
import { listingApi, type DepartmentCode } from "@/entities/listing";
import { messageApi, type Message } from "@/entities/message";
import type { Notification } from "@/entities/notification";
import { reportApi, type Report } from "@/entities/report";
import {
  studentApi,
  type Profile,
  type PublicStudentProfile,
  type PublicStudentProfileResult,
  type SessionSnapshot,
} from "@/entities/student";
import type { Transaction, TransactionAction } from "@/entities/transaction";
import { addToCart } from "@/features/add-to-cart";
import { authApi, currentUserId } from "@/features/authentication";
import { createListing } from "@/features/create-listing";
import { editListing } from "@/features/edit-listing";
import { emailMfaApi } from "@/features/email-mfa";
import {
  markAllNotificationsRead,
  markNotificationRead,
} from "@/features/manage-notifications";
import { updateOwnProfile } from "@/features/manage-profile";
import { askHelp } from "@/features/marketplace-help";
import { adminWorkspaceApi } from "@/features/moderate-user";
import { requestPurchase } from "@/features/purchase-listing";
import { removeListing } from "@/features/remove-listing";
import { reviewReport } from "@/features/review-reports";
import { markThreadRead, sendMessage } from "@/features/send-message";
import { submitFeedback } from "@/features/submit-feedback";
import { submitReport } from "@/features/submit-report";
import { transitionTransaction } from "@/features/transition-transaction";
import { setListingWatch } from "@/features/watch-listing";
import { subscribeToTables } from "@/shared/api/realtime";
import {
  discardUploads,
  resolvePhotoUrls as resolveStoragePhotoUrls,
  signedUrls,
  uploadListingPhotos,
} from "@/shared/api/storage";
import { invokeFunction } from "@/shared/api/transport";

export type {
  DepartmentCode,
  Message,
  Notification,
  Profile,
  PublicStudentProfile,
  PublicStudentProfileResult,
  Report,
  SessionSnapshot,
  Transaction,
};
export type { Listing } from "@/entities/listing";
export type { Bootstrap } from "@/app/marketplace-data/marketplace-data-context";

export const camfleaApi = {
  session: studentApi.session,
  roleRedirect: studentApi.roleRedirect,
  bootstrap: () => invokeFunction<import("@/app/marketplace-data/marketplace-data-context").Bootstrap>("marketplace-bootstrap"),
  landingListings: listingApi.landingListings,
  browseListings: listingApi.browseListings,
  getListing: listingApi.getListing,
  listingTitles: listingApi.listingTitles,
  profileNames: studentApi.profileNames,
  publicStudentProfile: studentApi.publicStudentProfile,
  createListing,
  signedUrls,
  addToCart,
  requestPurchase,
  transitionTransaction: (transactionId: string, action: TransactionAction, reason?: string) =>
    transitionTransaction(transactionId, action, reason),
  messages: (participantId?: string) =>
    participantId ? messageApi.listThread(participantId) : messageApi.listConversations(),
  markThreadRead,
  sendMessage,
  removeListing,
  editListing,
  updateOwnProfile,
  askHelp,
  sellerReviews: feedbackApi.sellerReviews,
  submitFeedback,
  submitReport,
  reportEvidence: reportApi.reportEvidence,
  listingWatch: (listingId: string, action: "status" | "subscribe" | "unsubscribe" = "status") =>
    action === "status"
      ? listingApi.watchStatus(listingId)
      : setListingWatch(listingId, action),
  markNotificationRead,
  markAllNotificationsRead,
  adminWorkspace: adminWorkspaceApi.loadWorkspace,
  adminAction: adminWorkspaceApi.performAction,
  staffReports: reportApi.staffReports,
  reviewReport,
};

/** Resolves listing photo references through `camfleaApi.signedUrls` in batches of 50. */
export function resolvePhotoUrls(photos: string[]): Promise<(string | null)[]> {
  return resolveStoragePhotoUrls(photos, (batch) => camfleaApi.signedUrls(batch));
}

export const authClient = {
  signIn: authApi.signIn,
  signUp: authApi.signUp,
  signOut: authApi.signOut,
  currentUser: authApi.currentUser,
  updatePassword: authApi.updatePassword,
  emailMfaSettings: emailMfaApi.settings,
  enableEmailMfa: emailMfaApi.setEnabled,
  sendEmailMfaCode: emailMfaApi.sendCode,
  verifyEmailMfaCode: emailMfaApi.verifyCode,
  resetPassword: authApi.resetPassword,
  onChange: authApi.onChange,
};

export { currentUserId, discardUploads, subscribeToTables, uploadListingPhotos };
