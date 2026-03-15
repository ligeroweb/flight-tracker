import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import Script from "next/script";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Feedback from "@/components/Feedback";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "AeroTrack - Modern Flight Tracker",
  description: "Track flights in real-time, get SMS/Email updates, and share statuses easily.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        {/* Replace ca-pub-XXXXXXXXXXXXXXXX with your real Publisher ID */}
        <Script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-3647083662388108"
          crossOrigin="anonymous"
          strategy="afterInteractive"
        />
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased min-h-screen flex flex-col bg-gray-50`}
      >
        <Navbar />
        <main className="flex-1">
          {children}
        </main>
        <footer className="w-full bg-slate-900 border-t border-indigo-500/30">
          <div className="max-w-7xl mx-auto px-4 py-8 sm:px-6 lg:px-8">
            <div className="flex flex-col items-center justify-center space-y-4">
              <p className="text-sm text-gray-400 font-medium tracking-wide">
                Engineered with precision for the modern traveler.
              </p>
              <div className="flex items-center space-x-2">
                <span className="text-gray-500">&copy; {new Date().getFullYear()}</span>
                <span className="bg-clip-text text-transparent bg-gradient-to-r from-indigo-400 to-cyan-400 font-bold text-lg tracking-wider">
                  OhmsTek
                </span>
                <span className="text-gray-500 text-sm">All rights reserved.</span>
              </div>
            </div>
          </div>
        </footer>
        <Feedback />
      </body>
    </html>
  );
}
