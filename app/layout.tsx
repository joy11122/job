import type { Metadata } from "next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import MobileBottomNav from "@/components/MobileBottomNav";
import VerifyEmailBanner from "@/components/VerifyEmailBanner";
import { SessionProvider } from "@/lib/SessionProvider";

export const metadata: Metadata = {
  title: "Near Me — Find work. Right where you are.",
  description:
    "Near Me is a hyperlocal job marketplace. Discover jobs within 100 meters of where you're standing right now.",
  openGraph: {
    title: "Near Me — Find work. Right where you are.",
    description:
      "Discover jobs within 100 meters of where you're standing right now.",
  },
};

export const viewport = {
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-neutral-50 text-neutral-900 font-sans">
        <SessionProvider>
          <Navbar />
          <VerifyEmailBanner />
          <main className="flex-1">{children}</main>
          <Footer />
          <MobileBottomNav />
        </SessionProvider>
      </body>
    </html>
  );
}
