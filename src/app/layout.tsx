import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";

import GoogleAnalytics from "../components/GoogleAnalytics";
import AskAyzoAssistantProvider from "@/components/AskAyzoAssistantProvider";
import { NETWORKS } from "@/lib/networks/registry";

import "./globals.css";

const LIVE_NETWORK_COUNT =
  Object.values(
    NETWORKS
  ).filter(
    network =>
      network.status ===
      "live"
  ).length;

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const viewport: Viewport = { themeColor: "#080f17", colorScheme: "dark" };

export const metadata: Metadata = {
  metadataBase: new URL("https://app.ayzo.io"),

  title: "AYZO | On-chain Intelligence",

  description:
    `AYZO turns on-chain data into evidence-first intelligence across ${LIVE_NETWORK_COUNT} live networks.`,

  alternates: {
    canonical: "/",
  },

  robots: {
    index: true,
    follow: true,
  },

  openGraph: {
    title: "AYZO | On-chain Intelligence",
    description:
      `Evidence-first token and wallet intelligence across ${LIVE_NETWORK_COUNT} live networks.`,
    url: "/",
    siteName: "AYZO",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "AYZO | On-chain Intelligence",
    description:
      `Evidence-first token and wallet intelligence across ${LIVE_NETWORK_COUNT} live networks.`,
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <AskAyzoAssistantProvider>
          {children}
        </AskAyzoAssistantProvider>

        <footer className="mt-auto border-t border-zinc-900 px-6 py-6">
          <nav
            aria-label="Product and legal"
            className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-zinc-500"
          >
            <Link className="transition hover:text-zinc-300" href="/product-reference">
              Product Reference
            </Link>
            <a className="transition hover:text-zinc-300" href="/terms">
              Terms of Service
            </a>
            <a className="transition hover:text-zinc-300" href="/privacy">
              Privacy Policy
            </a>
            <a className="transition hover:text-zinc-300" href="/refund-policy">
              Refund Policy
            </a>
            <a className="transition hover:text-zinc-300" href="/acceptable-use">
              Acceptable Use Policy
            </a>
            <a
              className="transition hover:text-zinc-300"
              href="mailto:contact@ayzo.io"
            >
              Support · contact@ayzo.io
            </a>
          </nav>
        </footer>

        <GoogleAnalytics />
      </body>
    </html>
  );
}
