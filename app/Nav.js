"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { supabase, useSession } from "../lib/supabase";
import ThemeToggle from "./ThemeToggle";

export default function Nav() {
  const pathname = usePathname();
  const router = useRouter();
  const { session, loading } = useSession();

  async function logOut() {
    await supabase?.auth.signOut();
    router.push("/login");
  }

  const linkClass = (href) => `nav-link ${pathname === href ? "nav-link-active" : ""}`;

  return (
    <nav className="nav">
      <div className="nav-inner">
        <Link href="/" className="nav-brand">
          Bill Splitter
        </Link>
        <div className="nav-links">
          <Link href="/" className={linkClass("/")}>
            Split
          </Link>
          <Link href="/history" className={linkClass("/history")}>
            History
          </Link>
          {!loading &&
            (session ? (
              <button type="button" className="nav-link nav-button" onClick={logOut}>
                Log out
              </button>
            ) : (
              <Link href="/login" className={linkClass("/login")}>
                Log in
              </Link>
            ))}
          <ThemeToggle />
        </div>
      </div>
      {session && <div className="nav-user">Signed in as {session.user.email}</div>}
    </nav>
  );
}
