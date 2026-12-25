import React from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import Navbar from "./components/Navbar";
import Link from "next/link";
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
    <html lang="en">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <WebsiteSchema />
        <PersonSchema />
        <a href="#page-content" className="sr-only focus:not-sr-only focus:fixed focus:top-1 focus:left-2 focus:z-[60] focus:rounded-md focus:bg-white focus:p-3 focus:text-slate-950">Skip to content</a>
        <Navbar/>
        <div id="page-content" tabIndex={-1} className="scroll-mt-16 outline-none">{children}</div>
        {process.env.VERCEL_ENV === 'production' && <AnalyticsWrapper />}
        <footer className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-6 gap-y-3 border-t border-white/10 px-4 py-6 text-sm text-slate-300 sm:px-6">
          <p>Yamalverse · Independent fan archive</p>
          <nav aria-label="About Yamalverse" className="flex flex-wrap gap-x-5">
            <Link href="/dribbles" className="py-2 hover:text-white hover:underline">Dribbles</Link>
            <Link href="/motm" className="py-2 hover:text-white hover:underline">Man of the match</Link>
            <Link href="/faqs" className="py-2 hover:text-white hover:underline">FAQs</Link>
            <Link href="/methodology" className="py-2 hover:text-white hover:underline">Sources & coverage</Link>
            <Link href="/feedback" className="py-2 hover:text-white hover:underline">Feedback</Link>
            <Link href="/support" className="py-2 font-medium text-amber-200 hover:underline">Support the site</Link>
          </nav>
        </footer>
      </body>
    </html>
  );
}
