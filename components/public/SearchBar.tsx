import { Search } from "lucide-react";

export function SearchBar() {
  return (
    <div className="px-4 mb-6">
      <div className="relative flex items-center w-full h-14 bg-white rounded-2xl border border-pink-200 focus-within:border-primary focus-within:border-2 transition-all shadow-sm hover:shadow-pink-soft">
        <Search className="absolute left-4 text-gray-400" size={20} />
        <input
          type="text"
          placeholder="Cari layanan di sini..."
          className="w-full h-full bg-transparent border-none focus:ring-0 text-gray-800 placeholder:text-gray-400 pl-12 pr-4 rounded-2xl outline-none"
        />
      </div>
    </div>
  );
}
