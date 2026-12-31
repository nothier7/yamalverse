import React from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import DonationPrompt from "./components/DonationPrompt";
import Navbar from "./components/Navbar";
import { directoryRoster } from "./lib/statsDirectoryRoster";
import { DocumentLanguage, Footer, SkipToContent } from "./components/LocalizedShell";
import AnalyticsWrapper from "./components/AnalyticsWrapper";
import { PersonSchema, WebsiteSchema } from "./components/StructuredData";
import { SITE_ORIGIN } from "./lib/siteOrigin";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_ORIGIN),
  title: {
    default: "Yamalverse - Lamine Yamal Career Stats and Records",
    template: "%s | Yamalverse",
  },
  description:
    "Track Lamine Yamal goals, assists, appearances, trophies, and milestones with a clean, football-focused dashboard.",
  icons: {
    icon: "/favicon.ico",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: SITE_ORIGIN,
    siteName: "Yamalverse",
    title: "Yamalverse - Lamine Yamal Career Stats and Records",
    description:
      "Track Lamine Yamal goals, assists, appearances, trophies, and milestones with a clean, football-focused dashboard.",
    images: [
      {
        url: "/og-image.jpeg",
        width: 1200,
        height: 630,
        alt: "Yamalverse",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Yamalverse - Lamine Yamal Career Stats and Records",
    description:
      "Track Lamine Yamal goals, assists, appearances, trophies, and milestones with a clean, football-focused dashboard.",
    images: ["/og-image.jpeg"],
  },
  robots: {
    index: true,
    follow: true,
  },
  verification: {
    google: "FPAzwi2VnyYUEGMu6-rb-s0Var9TNQh6iu6ogbmWh34",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <DocumentLanguage>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <WebsiteSchema />
        <PersonSchema />
        <SkipToContent />
        <Navbar roster={directoryRoster} />
        <div id="page-content" tabIndex={-1} className="scroll-mt-16 outline-none">{children}</div>
        <Footer>
          {(process.env.VERCEL_ENV === 'production' || process.env.NEXT_PUBLIC_HOSTING_PLATFORM === 'cloudflare')
            && <AnalyticsWrapper />}
        </Footer>
        <DonationPrompt />
      </body>
    </DocumentLanguage>
  );
}
