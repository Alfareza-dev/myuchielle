// Server Component — exports generateMetadata for SEO, renders the client page
import { createClient } from "@/lib/supabase/server";
import type { Metadata } from "next";
import { ProductDetailClient } from "./ProductDetailClient";

interface PageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();

  const { data: product } = await supabase
    .from("products")
    .select("name, description, image_url")
    .eq("slug", slug)
    .eq("is_active", true)
    .single();

  if (!product) {
    return {
      title: "Produk Tidak Ditemukan | Myuchielle",
      description: "Produk yang Anda cari tidak tersedia.",
    };
  }

  const title = `${product.name} | Myuchielle`;
  const description =
    product.description
      ? product.description.slice(0, 160)
      : `Beli ${product.name} di Myuchielle — katalog produk digital terpercaya.`;

  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: product.image_url
        ? [{ url: product.image_url, width: 1200, height: 630 }]
        : [],
      type: "article",
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: product.image_url ? [product.image_url] : [],
    },
  };
}

export default function ProductDetailPage({ params }: PageProps) {
  return <ProductDetailClient params={params} />;
}
