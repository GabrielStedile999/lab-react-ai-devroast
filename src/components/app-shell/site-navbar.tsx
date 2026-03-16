"use client";

import { usePathname } from "next/navigation";

import { Navbar } from "./navbar";

export function SiteNavbar() {
  const pathname = usePathname();

  return (
    <Navbar
      className="sticky top-0 z-50"
      items={[
        {
          active: pathname.startsWith("/leaderboard"),
          href: "/leaderboard",
          label: "leaderboard",
        },
      ]}
    />
  );
}
