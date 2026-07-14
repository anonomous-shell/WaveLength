"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Quiz from "../../components/Quiz";
import { createClient } from "../../lib/supabase/client";

export default function OnboardingClient({ userId }) {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  async function handleComplete(answers) {
    setSubmitting(true);
    const supabase = createClient();
    await supabase
      .from("profiles")
      .update({ quiz_answers: answers, onboarding_complete: true })
      .eq("id", userId);
    router.push("/");
    router.refresh();
  }

  return <Quiz onComplete={handleComplete} submitting={submitting} />;
}
