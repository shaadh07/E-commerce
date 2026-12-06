
"use client";

import { usePathname } from "next/navigation";
import AnnouncementBar from "./AnnouncementBar";
import Header from "./Header";

export default function SiteHeader() {
  const pathname = usePathname();

  const hideHeader =
    pathname === "/login" ||
    pathname === "/sign-in" ||
    pathname === "/register";

  if (hideHeader) {
    return null;
  }

  return (
    <>
      <div className="hidden lg:block">
        <AnnouncementBar />
      </div>
      <Header />
    </>
  );
}
