import type { Metadata } from "next";
import { IBM_Plex_Mono, JetBrains_Mono } from "next/font/google";

import "./globals.css";

const jetBrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
  weight: ["500"],
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-ibm-plex-mono",
  display: "swap",
  weight: ["400", "500"],
});

const metadataBase = process.env.NEXT_PUBLIC_APP_ORIGIN
  ? new URL(process.env.NEXT_PUBLIC_APP_ORIGIN)
  : undefined;

export const metadata: Metadata = {
  title: "devroast",
  description: "Paste your code. Get roasted.",
  metadataBase,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${jetBrainsMono.variable} ${ibmPlexMono.variable} bg-[#0A0A0A]`}
      >
        {children}
      </body>
    </html>
  );
}
