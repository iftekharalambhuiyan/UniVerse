// globals.css must load first: its @layer statement fixes the cascade order for every sheet after it
import "./globals.css";
import type { Metadata } from "next";
import { Google_Sans } from "next/font/google";
import { ThemeRoot } from "@/components/theme-mode";
import { PresentationRecorderProvider } from "@/components/dashboard/presentation-recorder-context";

// Bengali subset covers the ৳ sign and any Bangla text; it only downloads when such characters appear
const sans = Google_Sans({
  variable: "--font-sans",
  subsets: ["latin", "bengali"],
  adjustFontFallback: false,
});

export const metadata: Metadata = {
  title: "UniVerse BD: one verified network for every campus",
  description:
    "One verified account for university students in Bangladesh: campus spaces, teammates, housing, rides, a marketplace and answers from official university documents.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // The inline script marks JS as available (so entrance states may hide content) and, as a failsafe,
    // releases the intro loader after 4s even if the app bundle never runs. It also applies a saved Light/Dark choice
    // before the first paint (see components/theme-mode.tsx). suppressHydrationWarning covers those classes.
    <html lang="en" className={sans.variable} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "var d=document.documentElement;d.classList.add('js');try{var t=JSON.parse(localStorage.getItem('universe:settings')||'{}').theme;if(t==='light'||t==='dark'){d.setAttribute('data-theme',t);d.setAttribute('data-resolved-theme',t)}else{d.setAttribute('data-resolved-theme',matchMedia('(prefers-color-scheme: light)').matches?'light':'dark')}}catch(e){}try{var p=location.pathname,nav=(performance.getEntriesByType&&performance.getEntriesByType('navigation')[0]||{}).type;if(p!=='/'){d.classList.add('ready');sessionStorage.setItem('universe:intro-seen','1')}else if(nav!=='reload'&&sessionStorage.getItem('universe:intro-seen')==='1'){d.classList.add('ready')}}catch(e){}setTimeout(function(){d.classList.add('ready')},4000);",
          }}
        />
      </head>
      <body>
        <ThemeRoot>
          <PresentationRecorderProvider>{children}</PresentationRecorderProvider>
        </ThemeRoot>
      </body>
    </html>
  );
}
