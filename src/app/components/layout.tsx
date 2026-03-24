import { Suspense } from "react";

import { SiteNavbar } from "@/components/app-shell";

export default function ComponentsLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <>
      <Suspense fallback={null}>
        <SiteNavbar />
      </Suspense>
      <Suspense fallback={null}>{children}</Suspense>
    </>
  );
}
