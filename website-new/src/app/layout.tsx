import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

const inter = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-inter",
  weight: "100 900",
});
const mono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-mono",
  weight: "100 900",
});

export const metadata: Metadata = {
  title: "OPEN-VERSE | Your Personal AI Universe",
  description: "One AI Assistant. Infinite Possibilities. Chat with documents, search the web, and execute tasks across your devices.",
  metadataBase: new URL("https://open-verse.go-live.me"),
  openGraph: {
    title: "OPEN-VERSE | Your Personal AI Universe",
    description: "One AI Assistant. Infinite Possibilities.",
    type: "website",
    url: "https://open-verse.go-live.me",
    images: [
      {
        url: "/og-image.png",
        width: 1200,
        height: 630,
        alt: "OPEN-VERSE Orbital Infinity design",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "OPEN-VERSE | Your Personal AI Universe",
    description: "One AI Assistant. Infinite Possibilities.",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full">
      <body
        className={`${inter.variable} ${mono.variable} antialiased h-full`}
      >
        <div className="starfield"></div>
        <div className="orbital-orb top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2"></div>
        <Navbar />
        <main className="min-h-screen relative z-0">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
