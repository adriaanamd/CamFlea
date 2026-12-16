import { EmptyState } from "@/components/layout/empty-state";
import { Field } from "@/components/layout/form-field";
import { PageTitle } from "@/components/layout/page-title";
import { SignInPrompt } from "@/components/layout/sign-in-prompt";
import { MfaSecurityPanel } from "@/features/auth/mfa-auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MfaScreen } from "@/features/auth/mfa-screen";
import { useMarketplaceScreen } from "@/features/auth/use-marketplace-screen";
import { OwnedListings } from "@/features/listings/owned-listings";
import { camfleaApi } from "@/lib/camflea-api";
import { nameOf } from "@/lib/marketplace-format";
import { CircleUserRound, Mail, ShieldCheck } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

export function ProfilePage() {
  const screen = useMarketplaceScreen();
  const { data, loadData, navigate, mfaChallengeId } = screen;
  const userId = data?.userId ?? null;
  const profile = data?.profile ?? null;
  const listings = data?.listings ?? [];
  const [busy, setBusy] = useState(false);
  const avatarUrl = profile?.profile_image || "/camflea-assets/avatar-placeholder.png";
  async function updateProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!userId) return;
    const form = new FormData(event.currentTarget);
    try {
      setBusy(true);
      await camfleaApi.updateOwnProfile(form);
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
            <>
              <form className="profile-form form-stack" onSubmit={updateProfile}>
                <div className="profile-banner">
                  <img src={avatarUrl} alt="Profile" />
                  <div>
                    <strong>{nameOf(profile)}</strong>
                    <span>{profile.school || "School not added"}</span>
                  </div>
                  <span className="member-chip">
                    <ShieldCheck size={14} /> Student member
                  </span>
                </div>
                <div className="form-stack">
                  <h2>About you</h2>
                  <Field label="Change profile photo">
                    <Input name="photo" type="file" accept="image/jpeg,image/png,image/webp" />
                  </Field>
                  <div className="form-row">
                    <Field label="First name">
                      <Input name="first_name" defaultValue={profile.first_name} required />
                    </Field>
                    <Field label="Last name">
                      <Input name="last_name" defaultValue={profile.last_name} required />
                    </Field>
                  </div>
                  <Field label="School">
                    <Input
                      name="school"
                      defaultValue={profile.school ?? ""}
                      placeholder="School or campus"
                    />
                  </Field>
                  <div className="form-row">
                    <Field label="Program">
                      <Input
                        name="program"
                        defaultValue={profile.program ?? ""}
                        placeholder="Program / department"
                      />
                    </Field>
                    <Field label="Year level">
                      <Input
                        name="year_level"
                        defaultValue={profile.year_level ?? ""}
                        placeholder="e.g. 2nd year"
                      />
                    </Field>
                  </div>
                  <Field label="A little about you">
                    <Textarea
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
                  <Button type="submit" disabled={busy}>
                    Save profile
                  </Button>
                </div>
              </form>
              <MfaSecurityPanel />
              <OwnedListings
                listings={listings.filter((item) => item.seller_id === userId)}
                refresh={loadData}
              />
            </>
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
