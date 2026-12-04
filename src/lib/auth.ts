import { supabaseAdmin } from "@/integrations/supabase/server";

export interface AuthedUser {
  id: string;
  email: string;
}

export async function getAuthedUser(): Promise<AuthedUser | null> {
  const {
    data: { user },
  } = await supabaseAdmin.auth.getUser();

  if (!user?.email) return null;
  return { id: user.id, email: user.email };
}
