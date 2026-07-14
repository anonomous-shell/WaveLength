"use client";

import { useState } from "react";
import { createClient } from "../lib/supabase/client";
import { avatarUrl } from "./NavBar";

const PRESET_SEEDS = [
  "avatar-1", "avatar-2", "avatar-3", "avatar-4",
  "avatar-5", "avatar-6", "avatar-7", "avatar-8",
];

export default function AvatarPicker({ userId, currentAvatarId }) {
  const [selected, setSelected] = useState(currentAvatarId || "avatar-1");
  const [saving, setSaving] = useState(false);

  async function choose(seed) {
    setSelected(seed);
    setSaving(true);
    const supabase = createClient();
    await supabase.from("profiles").update({ avatar_id: seed }).eq("id", userId);
    setSaving(false);
  }

  return (
    <div>
      <div className="avatar-grid">
        {PRESET_SEEDS.map((seed) => (
          <button
            key={seed}
            className={`avatar-option ${selected === seed ? "selected" : ""}`}
            onClick={() => choose(seed)}
          >
            <img src={avatarUrl(seed)} alt="" />
          </button>
        ))}
      </div>
      {saving && <p className="state-msg">Saving…</p>}
    </div>
  );
}
