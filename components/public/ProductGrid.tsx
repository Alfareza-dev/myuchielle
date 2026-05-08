"use client";

import { ProductCard } from "./ProductCard";
import { EmptyState } from "@/components/admin/EmptyState";

interface ProductGridProps {
  products: any[];
  activeCategory?: string;
}

export function ProductGrid({ products, activeCategory = "all" }: ProductGridProps) {
  const filtered = activeCategory === "all"
    ? products
    : products.filter(p => p.category_id === activeCategory);

  return (
    <div id="produk" className="px-4 mb-12">
      <h3 className="text-xl font-bold text-gray-800 mb-4">Produk Pilihan</h3>
      {filtered.length === 0 ? (
        <EmptyState
          emoji="🛍️"
          title="Wah, belum ada produk nih..."
          description="Produk sedang disiapkan, nantikan ya Kak! 💕"
        />
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {filtered.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
