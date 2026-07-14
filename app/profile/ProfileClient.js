"use client";

import { useState } from "react";
import { createClient } from "../../lib/supabase/client";

const COUNTRIES = [
  { code: "IN", label: "India" },
  { code: "US", label: "United States" },
  { code: "GB", label: "United Kingdom" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australia" },
  { code: "AE", label: "UAE" },
  { code: "SG", label: "Singapore" },
];

export default function ProfileClient({ userId, currentCountry }) {
  const [country, setCountry] = useState(currentCountry || "IN");
  const [saving, setSaving] = useState(false);

  async function handleChange(e) {
    const code = e.target.value;
    setCountry(code);
    setSaving(true);
    const supabase = createClient();
    await supabase.from("profiles").update({ country_code: code }).eq("id", userId);
    setSaving(false);
  }

  return (
    <div>
      <select className="text-input" value={country} onChange={handleChange}>
        {COUNTRIES.map((c) => (
          <option key={c.code} value={c.code}>
            {c.label}
          </option>
        ))}
      </select>
      {saving && <p className="state-msg">Saving…</p>}
    </div>
  );
}
