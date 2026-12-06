import type { Metadata } from "next";
import { Suspense } from "react";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Footer from "@/app/components/home/Footer";
import SiteHeader from "@/app/components/layout/SiteHeader";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const playfair = Playfair_Display({
  variable: "--font-playfair",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Wogue | Modern Fashion",
  description: "Discover refined fashion for men and women at Wogue.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${playfair.variable} h-full antialiased`}
    >
      <body className="flex min-h-full flex-col pb-[calc(59px_+_env(safe-area-inset-bottom))] lg:pb-0">
        <Suspense fallback={null}>
          <SiteHeader />
        </Suspense>

        {children}

        <Footer />
      </body>
    </html>
  );
}