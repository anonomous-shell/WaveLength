import { createClient } from "../../lib/supabase/server";
import { redirect } from "next/navigation";
import OnboardingClient from "./OnboardingClient";

export default async function OnboardingPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  return (
    <div className="wrap">
      <p className="eyebrow">Wavelength</p>
      <h1 className="title">A few quick things about your taste.</h1>
      <p className="lede">
        This seeds your profile — it keeps adapting after this based on what you actually play.
      </p>
      <OnboardingClient userId={user.id} />
    </div>
  );
}
