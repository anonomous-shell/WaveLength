import { createClient } from "../../lib/supabase/server";
import { redirect } from "next/navigation";
import AvatarPicker from "../../components/AvatarPicker";
import ProfileClient from "./ProfileClient";

export default async function ProfilePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("*").eq("id", user.id).single();

  return (
    <div className="wrap">
      <p className="eyebrow">Your profile</p>
      <h1 className="title">{profile?.display_name || "Listener"}</h1>

      <div className="card" style={{ marginBottom: 24 }}>
        <p className="q-index">Avatar</p>
        <AvatarPicker userId={user.id} currentAvatarId={profile?.avatar_id} />
      </div>

      <div className="card">
        <p className="q-index">Region (used for the trending section)</p>
        <ProfileClient userId={user.id} currentCountry={profile?.country_code} />
      </div>
    </div>
  );
}
