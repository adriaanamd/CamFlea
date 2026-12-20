export function formatStudentName(
  profile?: { first_name?: string | null; last_name?: string | null } | null,
): string {
  if (!profile) return "Campus student";
  return [profile.first_name, profile.last_name].filter(Boolean).join(" ") || "Campus student";
}
