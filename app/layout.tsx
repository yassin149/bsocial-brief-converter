import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Brief Converter — BSocial",
  description:
    "Paste a client marketing brief. Get a jargon-free creative brief and a ready-to-shoot influencer script — instantly.",
  metadataBase: new URL("https://agent-script-generator.vercel.app"),
  openGraph: {
    title: "Brief Converter — BSocial",
    description:
      "Turn a client brief into a creative brief + influencer script in seconds.",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: "Brief Converter — BSocial",
    description: "Turn a client brief into a creative brief + influencer script in seconds.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#faf9f6",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
