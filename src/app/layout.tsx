import type { Metadata } from "next";
import { Geist } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const nougat = localFont({
  src: "../../public/fonts/Nougat-ExtraBlack.ttf",
  variable: "--font-nougat",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Brawl Stats — Your next level",
  description:
    "Your Brawl Stars account, at a glance. Explore progression, brawler insights, and your next best upgrade.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${nougat.variable} min-h-full antialiased`}
    >
      <body className="min-h-screen bg-background font-sans text-foreground">
        {children}
      </body>
    </html>
  );
}
