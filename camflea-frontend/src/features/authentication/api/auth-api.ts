import { supabase } from "@/integrations/supabase/client";
import { setCamfleaMfaToken } from "@/shared/api/transport";

export async function currentUserId(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  return data.session?.user.id ?? null;
}

export const authApi = {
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
  resetPassword: (email: string) =>
    supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/auth?recovery=1`,
    }),
  onChange(callback: (event: string) => void) {
    const { data } = supabase.auth.onAuthStateChange((event) => callback(event));
    return () => data.subscription.unsubscribe();
  },
};
