import type { Metadata } from "next";
import { Inter } from "next/font/google";
import localFont from "next/font/local";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  display: "swap",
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
      className={`${nougat.variable} ${inter.variable} min-h-full antialiased`}
    >
      <body className="min-h-screen bg-background font-secondary text-foreground">
        {children}
      </body>
    </html>
  );
}
