import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import Header from "@/components/Header";
import AnnouncementBar from "@/components/AnnouncementBar";
import Footer from "@/components/Footer";
import CartDrawer from "@/components/CartDrawer";
import WhatsAppWidget from "@/components/WhatsAppWidget";
import { AuthProvider } from "@/context/AuthContext";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { ToastProvider } from "@/context/ToastContext";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://bbetter.shop"),
  title: {
    default: "Bbetter | Signature Fragrances & Lifestyle Essentials",
    template: "%s | Bbetter",
  },
  description:
    "Discover curated luxury fragrances for Men and Women at Bbetter. Authentic scents, secure payments, and fast delivery across India.",
  keywords: ["bbetter", "perfumes", "fragrances", "eau de parfum", "men perfume", "women perfume"],
  alternates: {
    canonical: "https://bbetter.shop",
  },
  icons: {
    icon: "/logo-mark.png",
    apple: "/logo-mark.png",
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "https://bbetter.shop",
    title: "Bbetter | Signature Fragrances & Lifestyle Essentials",
    description:
      "Discover curated luxury fragrances for Men and Women at Bbetter. Authentic scents delivered across India.",
    siteName: "Bbetter",
  },
  twitter: {
    card: "summary_large_image",
    title: "Bbetter | Signature Fragrances",
    description: "Discover curated luxury fragrances for Men and Women at Bbetter.",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const organizationJsonLd = {
    "@context": "https://schema.org",
    "@type": "Organization",
    name: "Bbetter",
    url: "https://bbetter.shop",
    logo: "https://bbetter.shop/logo-mark.png",
  };

  return (
    <html lang="en" className={`${inter.variable}`}>
      <body className="min-h-screen flex flex-col font-sans antialiased text-foreground bg-background">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }}
        />
        <AuthProvider>
          <CartProvider>
            <WishlistProvider>
              <ToastProvider>
                <AnnouncementBar />
                <Header />
                <CartDrawer />
                <WhatsAppWidget />
                <main className="flex-grow">{children}</main>
                <Footer />
              </ToastProvider>
            </WishlistProvider>
          </CartProvider>
        </AuthProvider>
      </body>
    </html>
  );
}
