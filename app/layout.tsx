import type { Metadata } from "next";
import Script from "next/script";
import { Geist, Geist_Mono, Fraunces } from "next/font/google";
import "./globals.css";
import GoogleProviderWrapper from "./components/GoogleProviderWrapper";
import { ToastProvider } from "./components/shared/ToastProvider";
import ContactButtons from "./components/shared/ContactButtons";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

// Display serif — used sparingly, for page headings and large numeric moments
// only (wallet balance, dashboard greeting). Everything else stays Geist Sans.
const displaySerif = Fraunces({
  variable: "--font-display-serif",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vehiculars.com"),
  title: {
    default: "Vehiculars | Vehicle Compliance",
    template: "%s | Vehiculars"
  },
  description: "Keep your vehicle documents valid without the queues. Submit, pay online and track renewals, processed with the relevant authority on your behalf.",
  keywords: ["vehicle paperwork", "driver's licence", "number plates", "vehicle particulars", "nigeria", "roadworthiness", "vehicle inspection"],
  openGraph: {
    title: "Vehiculars | Vehicle Compliance",
    description: "Keep your vehicle documents valid without the queues. Submit, pay online and track renewals, processed with the relevant authority on your behalf.",
    url: "https://vehiculars.com",
    siteName: "Vehiculars",
    locale: "en_NG",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Vehiculars | Vehicle Compliance",
    description: "Keep your vehicle documents valid without the queues. Submit, pay online and track renewals, processed with the relevant authority on your behalf.",
  },
  icons: {
    icon: "/icon.png",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${displaySerif.variable} h-full antialiased`}
    >
      <head>
        {/* TikTok Pixel Code Start */}
        <Script
          id="tiktok-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
!function (w, d, t) {
  w.TiktokAnalyticsObject=t;var ttq=w[t]=w[t]||[];ttq.methods=["page","track","identify","instances","debug","on","off","once","ready","alias","group","enableCookie","disableCookie","holdConsent","revokeConsent","grantConsent"],ttq.setAndDefer=function(t,e){t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}};for(var i=0;i<ttq.methods.length;i++)ttq.setAndDefer(ttq,ttq.methods[i]);ttq.instance=function(t){for(
var e=ttq._i[t]||[],n=0;n<ttq.methods.length;n++)ttq.setAndDefer(e,ttq.methods[n]);return e},ttq.load=function(e,n){var r="https://analytics.tiktok.com/i18n/pixel/events.js",o=n&&n.partner;ttq._i=ttq._i||{},ttq._i[e]=[],ttq._i[e]._u=r,ttq._t=ttq._t||{},ttq._t[e]=+new Date,ttq._o=ttq._o||{},ttq._o[e]=n||{};n=document.createElement("script")
;n.type="text/javascript",n.async=!0,n.src=r+"?sdkid="+e+"&lib="+t;e=document.getElementsByTagName("script")[0];e.parentNode.insertBefore(n,e)};

  ttq.load('DCD7SBBC77U5D4B15090');
  ttq.page();
}(window, document, 'ttq');
            `,
          }}
        />
        {/* TikTok Pixel Code End */}
        {/* Meta Pixel Code Start */}
        <Script
          id="meta-pixel"
          strategy="afterInteractive"
          dangerouslySetInnerHTML={{
            __html: `
!function(f,b,e,v,n,t,s)
{if(f.fbq)return;n=f.fbq=function(){n.callMethod?
n.callMethod.apply(n,arguments):n.queue.push(arguments)};
if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
n.queue=[];t=b.createElement(e);t.async=!0;
t.src=v;s=b.getElementsByTagName(e)[0];
s.parentNode.insertBefore(t,s)}(window, document,'script',
'https://connect.facebook.net/en_US/fbevents.js');
fbq('init', '1490505722414896');

// Track website visits
fbq('track', 'PageView');

// Track Get Started button clicks
function trackGetStarted() {
  fbq('trackCustom', 'GetStarted');
}

// Track successful account registration
function trackCompleteRegistration() {
  fbq('track', 'CompleteRegistration');
}

// Any element marked data-track="get-started" fires GetStarted on click
document.addEventListener('click', function (e) {
  if (e.target instanceof Element && e.target.closest('[data-track="get-started"]')) {
    trackGetStarted();
  }
}, true);
            `,
          }}
        />
        {/* Meta Pixel Code End */}
      </head>
      <body className="min-h-full flex flex-col">
        <noscript>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            height="1"
            width="1"
            style={{ display: "none" }}
            alt=""
            src="https://www.facebook.com/tr?id=1490505722414896&ev=PageView&noscript=1"
          />
        </noscript>
        <GoogleProviderWrapper>
          <ToastProvider>
            {children}
            <ContactButtons />
          </ToastProvider>
        </GoogleProviderWrapper>
      </body>
    </html>
  );
}
