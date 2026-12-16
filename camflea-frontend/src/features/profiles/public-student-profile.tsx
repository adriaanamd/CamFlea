import { useEffect, useState, type FormEvent } from "react";
import { BookOpen, GraduationCap, School, Send, UserRound } from "lucide-react";
import { Link } from "@tanstack/react-router";

import { FeedbackState } from "@/components/feedback/feedback-state";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { ListingCard } from "@/features/listings/listing-card";
import { camfleaApi, currentUserId, resolvePhotoUrls } from "@/lib/camflea-api";
import type { PublicStudentProfileResult } from "@/lib/camflea-api";

type ProfileState = "loading" | "signed-out" | "unavailable" | "failed" | "loaded";

function displayName(profile: NonNullable<PublicStudentProfileResult["profile"]>) {
  return [profile.first_name, profile.last_name].filter(Boolean).join(" ").trim();
}

export function PublicStudentProfile({ studentId }: { studentId: string }) {
  const [state, setState] = useState<ProfileState>("loading");
  const [result, setResult] = useState<PublicStudentProfileResult | null>(null);
  const [viewerId, setViewerId] = useState<string | null>(null);
  const [profileImageUrl, setProfileImageUrl] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [messageNotice, setMessageNotice] = useState("");
  const [messageError, setMessageError] = useState("");

  useEffect(() => {
    let active = true;
    setState("loading");
    setResult(null);
    setProfileImageUrl(null);
    setMessageNotice("");
    setMessageError("");

    void Promise.all([camfleaApi.publicStudentProfile(studentId), currentUserId()])
      .then(([profileResult, currentId]) => {
        if (!active) return;
        setViewerId(currentId);
        setResult(profileResult);
        setState(profileResult.profile ? "loaded" : "unavailable");
      })
      .catch((error: unknown) => {
        if (!active) return;
        const isSignedOut = error instanceof Error && /sign in/i.test(error.message);
        setState(isSignedOut ? "signed-out" : "failed");
      });

    return () => {
      active = false;
    };
  }, [attempt, studentId]);

  const profile = result?.profile ?? null;
  const name = profile ? displayName(profile) : "";

  useEffect(() => {
    if (!profile?.profile_image) return;
    let active = true;
    void resolvePhotoUrls([profile.profile_image])
      .then(([url]) => {
        if (active) setProfileImageUrl(url ?? null);
      })
      .catch(() => {
        if (active) setProfileImageUrl(null);
      });
    return () => {
      active = false;
    };
  }, [profile?.profile_image]);

  async function sendProfileMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!profile || sending) return;
    const message = body.trim();
    if (!message) return;

    setSending(true);
    setMessageNotice("");
    setMessageError("");
    try {
      await camfleaApi.sendMessage(profile.user_id, message);
      setBody("");
      setMessageNotice("Message sent.");
    } catch {
      setMessageError("Your message couldn’t be sent. Please try again.");
    } finally {
      setSending(false);
    }
  }

  if (state === "loading") {
    return <FeedbackState kind="loading" title="Loading student profile…" />;
  }

  if (state === "signed-out") {
    return (
      <FeedbackState
        kind="restricted"
        title="Sign in to view student profiles"
        copy="Sign in with your CamFlea student account to view profiles and listings."
        action={
          <Button asChild>
            <Link to="/auth">Sign in</Link>
          </Button>
        }
      />
    );
  }

  if (state === "unavailable") {
    return (
      <FeedbackState
        kind="unavailable"
        title="Student profile unavailable"
        copy="This profile may have been removed or is no longer available."
      />
    );
  }

  if (state === "failed" || !profile || !result) {
    return (
      <FeedbackState
        kind="error"
        title="We couldn’t load this profile"
        copy="Check your connection and try again."
        action={
          <Button type="button" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </Button>
        }
      />
    );
  }

  const isOwner = viewerId === profile.user_id;
  const initials = [profile.first_name, profile.last_name]
    .map((part) => part.trim().charAt(0))
    .filter(Boolean)
    .join("")
    .toUpperCase();
  const details = [
    { label: "School", value: profile.school, Icon: School },
    { label: "Program", value: profile.program, Icon: BookOpen },
    { label: "Year", value: profile.year_level, Icon: GraduationCap },
  ].filter((detail) => detail.value?.trim());
  const listingSections = result.listingSections ?? {
    available: result.listings,
    reserved: [],
    sold: [],
  };
  const sections = [
    {
      key: "available",
      title: isOwner ? "Currently selling" : "Available listings",
      items: listingSections.available,
    },
    { key: "reserved", title: "Reserved listings", items: listingSections.reserved },
    { key: "sold", title: "Sold items", items: listingSections.sold },
  ] as const;

  return (
    <main className="public-student-profile content-view" aria-labelledby="student-profile-name">
      <section className="student-profile-hero">
        <div className="student-profile-identity">
          <div className="student-profile-avatar" aria-hidden="true">
            {profileImageUrl ? (
              <img src={profileImageUrl} alt="" />
            ) : initials ? (
              <span>{initials}</span>
            ) : (
              <UserRound size={44} strokeWidth={1.5} />
            )}
          </div>
          <div className="student-profile-copy">
            <p className="eyebrow">Student profile</p>
            <h1 id="student-profile-name" className="font-display">
              {name || "CamFlea student"}
            </h1>
            <SellerReviews key={studentId} sellerId={studentId} />
            {details.length ? (
              <dl className="student-profile-details">
                {details.map(({ label, value, Icon }) => (
                  <div className="student-profile-detail" key={label}>
                    <dt>
                      <Icon size={15} aria-hidden="true" />
                      {label}
                    </dt>
                    <dd>{value}</dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {profile.bio?.trim() ? (
              <p className="student-profile-bio">{profile.bio.trim()}</p>
            ) : null}
            {isOwner ? (
              <Link className="student-profile-edit" to="/profile">
                Edit profile
              </Link>
            ) : null}
          </div>
        </div>

        {!isOwner ? (
          <aside
            className="student-profile-contact"
            aria-labelledby="student-profile-contact-title"
          >
            <div>
              <p className="eyebrow">Contact</p>
              <h2 id="student-profile-contact-title" className="font-display">
                Message {profile.first_name}
              </h2>
              <p>Send a note to ask about an item or arrange a meet-up.</p>
            </div>
            <form className="student-profile-message-form" onSubmit={sendProfileMessage}>
              <label htmlFor="student-profile-message">Your message</label>
              <Textarea
                id="student-profile-message"
                aria-label={`Message to ${name}`}
                value={body}
                onChange={(event) => setBody(event.target.value)}
                maxLength={2000}
                placeholder="Write a message…"
                required
                disabled={sending}
              />
              <Button type="submit" disabled={sending || !body.trim()}>
                <Send size={16} aria-hidden="true" />
                {sending ? "Sending…" : "Send message"}
              </Button>
              {messageNotice ? (
                <p className="student-profile-message-success" role="status" aria-live="polite">
                  {messageNotice}
                </p>
              ) : null}
              {messageError ? (
                <p className="student-profile-message-error" role="alert">
                  {messageError}
                </p>
              ) : null}
            </form>
          </aside>
        ) : null}
      </section>

      <div className="space-y-8">
        {sections.map(({ key, title, items }) => (
          <section
            className="student-profile-listings"
            aria-labelledby={`student-profile-${key}-title`}
            key={key}
          >
            <header className="student-profile-listings-heading">
              <div>
                <h2 id={`student-profile-${key}-title`} className="font-display">
                  {title}
                </h2>
                {key !== "available" && !isOwner && items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Only participants with an authorized transaction can see this status.
                  </p>
                ) : null}
              </div>
              {items.length > 0 ? <span className="section-count">{items.length}</span> : null}
            </header>
            {items.length ? (
              <div className="listing-grid">
                {items.map((listing) => (
                  <ListingCard
                    key={listing.id}
                    listing={listing}
                    seller={name}
                    showSellerLink={!isOwner}
                  />
                ))}
              </div>
            ) : (
              <p className="student-profile-empty-listings">
                {key === "available" ? "No available items right now." : `No ${key} items to show.`}
              </p>
            )}
          </section>
        ))}
      </div>
    </main>
  );
}

function SellerReviews({ sellerId }: { sellerId: string }) {
  const [reviews, setReviews] = useState<
    Awaited<ReturnType<typeof camfleaApi.sellerReviews>>["reviews"]
  >([]);
  useEffect(() => {
    let active = true;
    void camfleaApi
      .sellerReviews(sellerId)
      .then((data) => {
        if (active) setReviews(data.reviews);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [sellerId]);
  if (!reviews.length) return null;
  const average = reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length;
  return (
    <details className="student-profile-reviews">
      <summary>
        {average.toFixed(1)} / 5 · Recent seller reviews ({reviews.length})
      </summary>
      <ul className="divide-y divide-border">
        {reviews.map((r, i) => (
          <li key={i} className="py-2.5 break-words">
            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <strong className="text-foreground">{r.rating} / 5</strong>
              <span>{new Date(r.created_at).toLocaleDateString()}</span>
            </div>
            {r.message ? <p className="mt-1 text-sm text-muted-foreground">{r.message}</p> : null}
          </li>
        ))}
      </ul>
    </details>
  );
}
