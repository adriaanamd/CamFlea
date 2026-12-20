import { useEffect, useState, type FormEvent } from "react";
import { CircleUserRound, Mail, ShieldCheck } from "lucide-react";
import { toast } from "sonner";

import type { Listing } from "@/entities/listing";
import { formatStudentName, type Profile } from "@/entities/student";
import { MfaScreen, MfaSecurityPanel, type MfaScreenState } from "@/features/email-mfa";
import { updateOwnProfile } from "@/features/manage-profile";
import { Button } from "@/shared/ui/button";
import { Input } from "@/shared/ui/input";
import { EmptyState } from "@/shared/ui/layout/empty-state";
import { Field } from "@/shared/ui/layout/form-field";
import { PageTitle } from "@/shared/ui/layout/page-title";
import { SignInPrompt } from "@/shared/ui/layout/sign-in-prompt";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/shared/ui/tabs";
import { Textarea } from "@/shared/ui/textarea";
import { OwnedListings } from "@/widgets/owned-listings";

export type ProfilePageScreen = MfaScreenState & {
  data: {
    userId: string | null;
    profile: Profile | null;
    listings: Listing[];
  } | null;
  navigate: (options: { to: "/auth" }) => Promise<void> | void;
};

export function ProfilePage({ screen }: { screen: ProfilePageScreen }) {
  const { data, loadData, navigate, mfaChallengeId } = screen;
  const userId = data?.userId ?? null;
  const profile = data?.profile ?? null;
  const listings = data?.listings ?? [];
  const [busy, setBusy] = useState(false);
  const [previewAvatar, setPreviewAvatar] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (previewAvatar) URL.revokeObjectURL?.(previewAvatar);
    };
  }, [previewAvatar]);

  const avatarUrl =
    previewAvatar || profile?.profile_image || "/camflea-assets/avatar-placeholder.png";
  const ownedListings = listings.filter((item) => item.seller_id === userId);
  const activeOwnedCount = ownedListings.filter((item) => item.status !== "removed").length;

  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) return;
    const form = new FormData(event.currentTarget);
    try {
      setBusy(true);
      await updateOwnProfile(form);
      setPreviewAvatar(null);
      toast.success("Profile saved");
      window.dispatchEvent(new Event("camflea-profile-updated"));
      await loadData();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  if (mfaChallengeId) return <MfaScreen screen={screen} />;
  return (
    <div className="legacy-route-content">
      <div className="main-stage">
        <section className="content-view">
          <PageTitle
            eyebrow="YOUR CAMPUS, YOUR PROFILE"
            title="My profile"
            subtitle="The details other students see when you trade."
          />
          {!userId ? (
            <SignInPrompt onSignIn={() => void navigate({ to: "/auth" })} />
          ) : profile ? (
            <Tabs defaultValue="profile" className="space-y-4">
              <TabsList className="w-full sm:w-auto" aria-label="Profile sections">
                <TabsTrigger value="profile" className="flex-1 sm:flex-none">
                  Profile
                </TabsTrigger>
                <TabsTrigger value="listings" className="flex-1 sm:flex-none">
                  My listings ({activeOwnedCount})
                </TabsTrigger>
                <TabsTrigger value="security" className="flex-1 sm:flex-none">
                  Security
                </TabsTrigger>
              </TabsList>
              <TabsContent value="profile" className="mt-0">
                <form className="profile-form form-stack" onSubmit={updateProfile}>
                  <div className="profile-banner">
                    <img src={avatarUrl} alt="Profile" className="rounded-full object-cover" />
                    <div className="min-w-0">
                      <strong>{formatStudentName(profile)}</strong>
                      <span>{profile.school || "School not added"}</span>
                    </div>
                    <span className="member-chip">
                      <ShieldCheck size={14} /> Student member
                    </span>
                  </div>
                  <div className="form-stack">
                    <h2>About you</h2>
                    <Field label="Change profile photo" htmlFor="profile-photo">
                      <Input
                        id="profile-photo"
                        name="photo"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={(event) => {
                          const file = event.target.files?.[0];
                          setPreviewAvatar((current) => {
                            if (current) URL.revokeObjectURL?.(current);
                            return file ? URL.createObjectURL(file) : null;
                          });
                        }}
                      />
                    </Field>
                    <div className="form-row">
                      <Field label="First name" htmlFor="profile-first-name">
                        <Input
                          id="profile-first-name"
                          name="first_name"
                          autoComplete="given-name"
                          defaultValue={profile.first_name}
                          required
                        />
                      </Field>
                      <Field label="Last name" htmlFor="profile-last-name">
                        <Input
                          id="profile-last-name"
                          name="last_name"
                          autoComplete="family-name"
                          defaultValue={profile.last_name}
                          required
                        />
                      </Field>
                    </div>
                    <Field label="School" htmlFor="profile-school">
                      <Input
                        id="profile-school"
                        name="school"
                        defaultValue={profile.school ?? ""}
                        placeholder="School or campus"
                      />
                    </Field>
                    <div className="form-row">
                      <Field label="Program" htmlFor="profile-program">
                        <Input
                          id="profile-program"
                          name="program"
                          defaultValue={profile.program ?? ""}
                          placeholder="Program / department"
                        />
                      </Field>
                      <Field label="Year level" htmlFor="profile-year-level">
                        <Input
                          id="profile-year-level"
                          name="year_level"
                          defaultValue={profile.year_level ?? ""}
                          placeholder="e.g. 2nd year"
                        />
                      </Field>
                    </div>
                    <Field label="A little about you" htmlFor="profile-bio">
                      <Textarea
                        id="profile-bio"
                        name="bio"
                        defaultValue={profile.bio ?? ""}
                        rows={4}
                        placeholder="What are you studying? What do you enjoy finding?"
                      />
                    </Field>
                  </div>
                  <div className="profile-email">
                    <Mail size={17} />
                    <span>
                      <strong>Account email</strong>
                      <span>Managed securely by your sign-in account</span>
                    </span>
                  </div>
                  <div className="profile-submit-bar">
                    <Button type="submit" className="w-full sm:w-auto" disabled={busy}>
                      {busy ? "Saving…" : "Save profile"}
                    </Button>
                  </div>
                </form>
              </TabsContent>
              <TabsContent value="listings" className="mt-0">
                {activeOwnedCount > 0 ? (
                  <OwnedListings listings={ownedListings} refresh={loadData} />
                ) : (
                  <EmptyState
                    icon={<CircleUserRound size={24} />}
                    title="No active listings yet"
                    copy="Items you post will show up here so you can edit or remove them anytime."
                  />
                )}
              </TabsContent>
              <TabsContent value="security" className="mt-0">
                <MfaSecurityPanel />
              </TabsContent>
            </Tabs>
          ) : (
            <EmptyState
              icon={<CircleUserRound size={24} />}
              title="Finishing your profile…"
              copy="Your student profile is being prepared."
            />
          )}
        </section>
      </div>
    </div>
  );
}
