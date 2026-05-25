"use client";

import { useState, useMemo } from "react";
import { CategoryTabs } from "./CategoryTabs";
import { ProductGrid } from "./ProductGrid";
import { SearchBar } from "./SearchBar";

interface HomeContentProps {
  categories: any[];
  products: any[];
}

export function HomeContent({ categories, products }: HomeContentProps) {
  const [activeCategory, setActiveCategory] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredProducts = useMemo(() => {
    return products.filter(p => {
      const matchCategory = activeCategory === "all" || p.category_id === activeCategory;
      const matchSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase());
      return matchCategory && matchSearch;
    });
  }, [products, activeCategory, searchQuery]);

  return (
    <>
      <SearchBar value={searchQuery} onChange={setSearchQuery} />
      <CategoryTabs
        categories={categories}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
      />
      
      {searchQuery && (
        <div className="px-4 mb-2 text-sm text-gray-600">
          Hasil pencarian untuk: <span className="font-bold">"{searchQuery}"</span>
        </div>
      )}
      
      <ProductGrid products={filteredProducts} />
    </>
  );
}
