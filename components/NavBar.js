"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "../lib/supabase/client";

export default function NavBar({ profile }) {
  const router = useRouter();
  const [q, setQ] = useState("");

  function handleSearch(e) {
    e.preventDefault();
    if (q.trim()) router.push(`/search?q=${encodeURIComponent(q.trim())}`);
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <nav className="navbar">
      <a href="/" className="navbar-logo">
        Wavelength
      </a>

      <form className="navbar-search" onSubmit={handleSearch}>
        <input
          type="text"
          placeholder="Search songs, artists…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </form>

      <div className="navbar-right">
        <a href="/profile" className="navbar-avatar" title={profile?.display_name}>
          <img src={avatarUrl(profile?.avatar_id)} alt="" />
        </a>
        <button className="navbar-signout" onClick={handleSignOut}>
          Sign out
        </button>
      </div>
    </nav>
  );
}

// DiceBear's free, no-key avatar service — the "avatar_id" stored on the
// profile is just the seed string, so the picker just needs to offer a
// fixed set of seeds (see AvatarPicker.js).
export function avatarUrl(seed) {
  return `https://api.dicebear.com/9.x/thumbs/svg?seed=${encodeURIComponent(seed || "wavelength")}`;
}
