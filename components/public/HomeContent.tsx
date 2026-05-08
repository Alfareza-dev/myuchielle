"use client";

import { useState } from "react";
import { CategoryTabs } from "./CategoryTabs";
import { ProductGrid } from "./ProductGrid";

interface HomeContentProps {
  categories: any[];
  products: any[];
}

export function HomeContent({ categories, products }: HomeContentProps) {
  const [activeCategory, setActiveCategory] = useState("all");

  return (
    <>
      <CategoryTabs
        categories={categories}
        activeCategory={activeCategory}
        onCategoryChange={setActiveCategory}
      />
      <ProductGrid products={products} activeCategory={activeCategory} />
    </>
  );
}
