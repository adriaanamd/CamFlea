import { invokeFunction } from "@/shared/api/transport";
import type { PublicStudentProfileResult, SessionSnapshot } from "../model/student";

export const studentApi = {
  session: () => invokeFunction<SessionSnapshot>("auth-session"),
  roleRedirect: () =>
    invokeFunction<{ user: { id: string } | null; isAdmin?: boolean; roleCheckFailed?: boolean }>(
      "auth-session",
    ),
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
};
