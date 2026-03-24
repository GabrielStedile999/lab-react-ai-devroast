import { Suspense } from "react";

import { SiteNavbar } from "@/components/app-shell";
import { TRPCReactProvider } from "@/trpc/client";

export default function AppLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <TRPCReactProvider>
      <Suspense fallback={null}>
        <SiteNavbar />
      </Suspense>
      {children}
    </TRPCReactProvider>
  );
}
