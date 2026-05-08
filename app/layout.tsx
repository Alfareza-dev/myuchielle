import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { Toaster } from "sonner";
import { createClient } from "@/lib/supabase/server";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
});

// Dynamic metadata from store config
export async function generateMetadata(): Promise<Metadata> {
  const supabase = await createClient();
  const { data } = await supabase
    .from("store_configs")
    .select("name, tagline")
    .eq("id", 1)
    .single();

  const storeName = data?.name || "Myuchielle";
  const description = data?.tagline || "Katalog produk digital Myuchielle";

  return {
    title: `${storeName} - Toko Produk Digital`,
    description,
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Fetch theme color server-side
  const supabase = await createClient();
  const { data } = await supabase
    .from("store_configs")
    .select("theme_color")
    .eq("id", 1)
    .single();

  const themeColor = data?.theme_color || "#F472B6";
  // Compute a slightly darker accent from the theme color
  const themeAccent = themeColor; // fallback — same as primary

  return (
    <html
      lang="id"
      className={`${nunito.variable} h-full antialiased`}
      style={{
        "--theme-primary": themeColor,
        "--theme-accent": themeAccent,
      } as React.CSSProperties}
    >
      <body className="min-h-full flex flex-col font-sans bg-background text-foreground">
        {children}
        <Toaster
          position="top-center"
          richColors
          toastOptions={{
            style: {
              fontFamily: "var(--font-nunito)",
            },
          }}
        />
      </body>
    </html>
  );
}
