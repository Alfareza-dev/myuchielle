"use client";

interface CategoryTabsProps {
  categories: { id: string; name: string; emoji?: string }[];
  activeCategory: string;
  onCategoryChange: (id: string) => void;
}

export function CategoryTabs({ categories, activeCategory, onCategoryChange }: CategoryTabsProps) {
  const allTabs = [{ id: "all", name: "🛍️ Semua" }, ...categories.map(c => ({ id: c.id, name: `${c.emoji || ''} ${c.name}`.trim() }))];

  return (
    <div className="mb-6 px-4">
      <div className="flex gap-3 overflow-x-auto no-scrollbar pb-2 snap-x">
        {allTabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => onCategoryChange(tab.id)}
            className={`snap-start shrink-0 px-4 py-2 rounded-full text-sm font-semibold transition-all shadow-sm ${
              activeCategory === tab.id
                ? "bg-accent text-white shadow-primary-soft scale-105"
                : "bg-white text-gray-600 border border-primary-bg-soft hover:bg-primary-bg-soft"
            }`}
          >
            {tab.name}
          </button>
        ))}
      </div>
    </div>
  );
}
