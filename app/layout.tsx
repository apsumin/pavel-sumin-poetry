import type { Metadata } from "next";

import "./globals.css";
import { SITE_URL } from "@/lib/constants";
import { getSettings } from "@/lib/data";
import { isFirebaseConfigured } from "@/lib/firebase";
import { PlayerProvider } from "@/components/player-provider";
import { UIProvider } from "@/components/providers";
import Header from "@/components/header";
import Footer from "@/components/footer";
import SkipLink from "@/components/skip-link";
import DemoBanner from "@/components/demo-banner";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "Павел Сумин — стихи и песни",
    template: "%s · Павел Сумин",
  },
  description:
    "Архив стихов Павла Сумина и песен, созданных на их основе. Читайте, слушайте, делитесь.",
  openGraph: {
    siteName: "Павел Сумин",
    locale: "ru_RU",
    type: "website",
  },
  twitter: { card: "summary" },
  robots: { index: true, follow: true },
};

const prePaintScript = `try{var t=localStorage.getItem('theme');if(t==='dark'){document.documentElement.classList.add('dark')}var f=localStorage.getItem('fontscale');if(f){document.documentElement.dataset.fontscale=f}var l=localStorage.getItem('lang');if(l){document.documentElement.lang=l}}catch(e){}`;

export default async function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const settings = await getSettings();
  const demo = !isFirebaseConfigured();

  return (
    <html lang="ru" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=PT+Serif:ital,wght@0,400;0,700;1,400&family=PT+Sans:wght@400;700&display=swap"
        />
        <script dangerouslySetInnerHTML={{ __html: prePaintScript }} />
      </head>
      <body className="min-h-screen">
        <UIProvider>
          <PlayerProvider>
            <SkipLink />
            {demo && <DemoBanner />}
            <Header authorName={settings.authorName} />
            <main id="main" className="mx-auto w-full max-w-4xl px-4 pb-16 pt-10">
              {children}
            </main>
            <Footer authorName={settings.authorName} />
          </PlayerProvider>
        </UIProvider>
      </body>
    </html>
  );
}
