import "./globals.css";
import { createClient } from "../lib/supabase/server";
import { PlayerProvider } from "../components/PlayerProvider";
import MiniPlayer from "../components/MiniPlayer";
import NavBar from "../components/NavBar";

export const metadata = {
  title: "Wavelength — a music app that learns your taste",
  description: "Stream, discover what's trending near you, and get playlists that adapt to how you actually listen.",
};

export default async function RootLayout({ children }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  let profile = null;
  if (user) {
    const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
    profile = data;
  }

  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="true" />
        <link
          href="https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600&family=Space+Grotesk:wght@400;500;700&family=Space+Mono:wght@400;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <PlayerProvider>
          {user && <NavBar profile={profile} />}
          <main className={user ? "with-navbar" : ""}>{children}</main>
          <MiniPlayer />
        </PlayerProvider>
      </body>
    </html>
  );
}
