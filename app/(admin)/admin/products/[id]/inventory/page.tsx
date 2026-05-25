"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import Papa from "papaparse";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import {
  ArrowLeft, Plus, Upload, Download, Trash2, Package,
  CheckCircle, XCircle, Filter, FileText, AlertTriangle, X, Loader2, Eye, EyeOff
} from "lucide-react";

type InventoryItem = {
  id: number;
  product_id: number;
  content_data: string;
  is_sold: boolean;
  sold_at: string | null;
  order_id: number | null;
  created_at: string;
};

type FilterType = "all" | "available" | "sold";

export default function InventoryPage() {
  const params = useParams();
  const productId = params.id as string;

  const [product, setProduct] = useState<any>(null);
  const [items, setItems] = useState<InventoryItem[]>([]);
  const [summary, setSummary] = useState({ available: 0, sold: 0 });
  const [filter, setFilter] = useState<FilterType>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [manualInput, setManualInput] = useState("");
  const [isAdding, setIsAdding] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<number>>(new Set());
  const [isDeleting, setIsDeleting] = useState(false);
  const [csvPreview, setCsvPreview] = useState<string[]>([]);
  const [isImporting, setIsImporting] = useState(false);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isMasked, setIsMasked] = useState(true);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const supabase = createClient();

  // Fetch product info
  useEffect(() => {
    supabase.from("products").select("id, name, slug, emoji, image_url").eq("id", parseInt(productId)).single()
      .then(({ data }) => { if (data) setProduct(data); });
  }, [productId]);

  // Fetch inventory
  const fetchInventory = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/inventory?product_id=${productId}&filter=${filter}`);
      const data = await res.json();
      if (res.ok) {
        setItems(data.items || []);
        setSummary(data.summary || { available: 0, sold: 0 });
      } else {
        toast.error(data.error || "Gagal memuat inventory");
      }
    } catch { toast.error("Koneksi error"); }
    setIsLoading(false);
  }, [productId, filter]);

  useEffect(() => { fetchInventory(); }, [fetchInventory]);

  // Manual add
  const handleManualAdd = async () => {
    if (!manualInput.trim()) return;
    setIsAdding(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, items: [{ content_data: manualInput.trim() }] }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message);
        setManualInput("");
        fetchInventory();
      } else { toast.error(data.error); }
    } catch { toast.error("Gagal menambahkan"); }
    setIsAdding(false);
  };

  // CSV handling
  const handleCSVFile = (file: File) => {
    if (!file.name.endsWith(".csv")) {
      toast.error("Format file harus .csv");
      return;
    }
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const rows = results.data as Record<string, string>[];
        if (!rows.length || !rows[0].hasOwnProperty("content_data")) {
          toast.error("Format CSV salah. Pastikan ada kolom header 'content_data'.");
          setCsvPreview([]);
          return;
        }
        const valid = rows.map(r => r.content_data?.trim()).filter(Boolean);
        if (!valid.length) {
          toast.error("File CSV kosong atau semua baris tidak valid.");
          setCsvPreview([]);
          return;
        }
        setCsvPreview(valid);
        toast.info(`${valid.length} baris siap diimport`);
      },
      error: () => { toast.error("Gagal membaca file CSV"); },
    });
  };

  const handleImportCSV = async () => {
    if (!csvPreview.length) return;
    setIsImporting(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, items: csvPreview.map(c => ({ content_data: c })) }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message);
        setCsvPreview([]);
        fetchInventory();
      } else { toast.error(data.error); }
    } catch { toast.error("Gagal import CSV"); }
    setIsImporting(false);
  };

  // Download template
  const downloadTemplate = () => {
    const csv = "content_data\nakun1@email.com:password123\nakun2@email.com:password456";
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "inventory_template.csv"; a.click();
    URL.revokeObjectURL(url);
  };

  // Bulk delete
  const handleBulkDelete = async () => {
    if (!selectedIds.size) return;
    setIsDeleting(true);
    try {
      const res = await fetch("/api/admin/inventory", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selectedIds) }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success(data.message);
        setSelectedIds(new Set());
        fetchInventory();
      } else { toast.error(data.error); }
    } catch { toast.error("Gagal menghapus"); }
    setIsDeleting(false);
  };

  // Drag-and-drop
  const onDrop = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleCSVFile(f); };
  const onDragOver = (e: React.DragEvent) => { e.preventDefault(); setIsDragOver(true); };
  const onDragLeave = () => setIsDragOver(false);

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => { const n = new Set(prev); n.has(id) ? n.delete(id) : n.add(id); return n; });
  };
  const selectAllAvailable = () => {
    const avIds = items.filter(i => !i.is_sold).map(i => i.id);
    setSelectedIds(new Set(avIds));
  };

  const maskContent = (s: string) => s.length <= 6 ? "••••••" : s.slice(0, 3) + "•••" + s.slice(-3);

  const filters: { id: FilterType; label: string; icon: any }[] = [
    { id: "all", label: "Semua", icon: Filter },
    { id: "available", label: "Tersedia", icon: CheckCircle },
    { id: "sold", label: "Terjual", icon: XCircle },
  ];

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Link href="/admin/products" className="p-2 hover:bg-primary-bg-soft rounded-xl transition-colors text-gray-500 hover:text-primary">
          <ArrowLeft size={20} />
        </Link>
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-extrabold text-gray-800 tracking-tight truncate">
            {product?.emoji} Stok: {product?.name || "..."}
          </h1>
          <p className="text-gray-500 text-sm mt-0.5">Kelola inventory digital untuk produk ini</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl p-4 border border-primary-bg-soft shadow-primary-soft">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1">Total Stok</p>
          <p className="text-2xl font-extrabold text-gray-800">{summary.available + summary.sold}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-green-100 shadow-sm">
          <p className="text-xs font-semibold text-green-600 uppercase tracking-wider mb-1">Tersedia</p>
          <p className="text-2xl font-extrabold text-green-600">{summary.available}</p>
        </div>
        <div className="bg-white rounded-2xl p-4 border border-red-100 shadow-sm col-span-2 sm:col-span-1">
          <p className="text-xs font-semibold text-red-500 uppercase tracking-wider mb-1">Terjual</p>
          <p className="text-2xl font-extrabold text-red-500">{summary.sold}</p>
        </div>
      </div>

      {/* Add Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Manual Input */}
        <section className="bg-white p-5 rounded-[24px] border border-primary-bg-soft shadow-primary-soft">
          <h2 className="text-sm font-bold text-gray-800 mb-3 flex items-center gap-2"><Plus size={16} className="text-primary" /> Tambah Manual</h2>
          <div className="flex gap-2">
            <input
              type="text" value={manualInput} onChange={e => setManualInput(e.target.value)}
              placeholder="Misal: akun@email.com:password123"
              onKeyDown={e => e.key === "Enter" && handleManualAdd()}
              className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-700"
            />
            <button onClick={handleManualAdd} disabled={isAdding || !manualInput.trim()}
              className="px-4 py-2.5 bg-gradient-to-r from-primary to-primary-hover text-white text-sm font-bold rounded-xl hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all shrink-0 flex items-center gap-1.5">
              {isAdding ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Tambah
            </button>
          </div>
        </section>

        {/* CSV Import */}
        <section className="bg-white p-5 rounded-[24px] border border-primary-bg-soft shadow-primary-soft">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-bold text-gray-800 flex items-center gap-2"><Upload size={16} className="text-primary" /> Import CSV</h2>
            <button onClick={downloadTemplate} className="text-xs text-primary font-semibold hover:underline flex items-center gap-1"><Download size={12} /> Template</button>
          </div>
          <div
            onDrop={onDrop} onDragOver={onDragOver} onDragLeave={onDragLeave}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all ${isDragOver ? "border-primary bg-primary-bg-soft/50" : "border-gray-200 hover:border-primary/50 hover:bg-gray-50"}`}
          >
            <FileText size={28} className="mx-auto text-gray-400 mb-2" />
            <p className="text-sm text-gray-500 font-medium">{isDragOver ? "Lepaskan file di sini..." : "Klik atau drag file .csv"}</p>
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={e => { if (e.target.files?.[0]) handleCSVFile(e.target.files[0]); e.target.value = ""; }} />
          </div>
        </section>
      </div>

      {/* CSV Preview */}
      <AnimatePresence>
        {csvPreview.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="bg-blue-50 border border-blue-200 rounded-2xl p-5 overflow-hidden">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-blue-800 flex items-center gap-2"><FileText size={16} /> Preview: {csvPreview.length} item siap diimport</h3>
              <div className="flex gap-2">
                <button onClick={() => setCsvPreview([])} className="text-xs text-gray-500 hover:text-red-500 font-medium">Batal</button>
                <button onClick={handleImportCSV} disabled={isImporting}
                  className="px-4 py-2 bg-blue-600 text-white text-xs font-bold rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-1.5">
                  {isImporting ? <Loader2 size={12} className="animate-spin" /> : <Upload size={12} />} Import Semua
                </button>
              </div>
            </div>
            <div className="max-h-40 overflow-y-auto bg-white rounded-xl border border-blue-100 divide-y divide-blue-50">
              {csvPreview.slice(0, 20).map((row, i) => (
                <div key={i} className="px-3 py-2 text-xs text-gray-700 font-mono truncate">{row}</div>
              ))}
              {csvPreview.length > 20 && <div className="px-3 py-2 text-xs text-blue-500 font-medium">...dan {csvPreview.length - 20} baris lagi</div>}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Inventory Table */}
      <section className="bg-white rounded-[24px] border border-primary-bg-soft shadow-primary-soft overflow-hidden">
        {/* Filter Tabs */}
        <div className="flex items-center justify-between p-4 border-b border-gray-100 bg-gray-50/30 flex-wrap gap-3">
          <div className="flex gap-2">
            {filters.map(f => {
              const Icon = f.icon;
              return (
                <button key={f.id} onClick={() => { setFilter(f.id); setSelectedIds(new Set()); }}
                  className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold transition-all ${filter === f.id ? "bg-primary text-white shadow-sm" : "text-gray-500 hover:bg-gray-100"}`}>
                  <Icon size={14} /> {f.label}
                </button>
              );
            })}
          </div>
          {selectedIds.size > 0 && (
            <button onClick={handleBulkDelete} disabled={isDeleting}
              className="flex items-center gap-1.5 px-3 py-2 bg-red-500 text-white text-xs font-bold rounded-xl hover:bg-red-600 disabled:opacity-50">
              {isDeleting ? <Loader2 size={12} className="animate-spin" /> : <Trash2 size={12} />} Hapus ({selectedIds.size})
            </button>
          )}
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[600px]">
            <thead>
              <tr className="bg-gray-50/80 border-b border-gray-100">
                <th className="px-4 py-3 w-10">
                  {filter !== "sold" && items.some(i => !i.is_sold) && (
                    <input type="checkbox" onChange={e => e.target.checked ? selectAllAvailable() : setSelectedIds(new Set())}
                      checked={items.filter(i => !i.is_sold).length > 0 && items.filter(i => !i.is_sold).every(i => selectedIds.has(i.id))}
                      className="w-4 h-4 rounded border-gray-300 accent-primary" />
                  )}
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                  <div className="flex items-center gap-2">
                    Content Data
                    <button 
                      onClick={() => setIsMasked(!isMasked)}
                      className="text-gray-400 hover:text-primary transition-colors focus:outline-none"
                      title={isMasked ? "Tampilkan Data" : "Sembunyikan Data"}
                    >
                      {isMasked ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </th>
                <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-center">Status</th>
                <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider">Tanggal</th>
                <th className="px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wider text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {isLoading ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center text-gray-400"><Loader2 size={24} className="animate-spin mx-auto mb-2" />Memuat data...</td></tr>
              ) : items.length === 0 ? (
                <tr><td colSpan={5} className="px-4 py-12 text-center">
                  <Package size={40} className="mx-auto text-gray-300 mb-3" />
                  <p className="text-sm font-bold text-gray-500">Belum ada stok</p>
                  <p className="text-xs text-gray-400 mt-1">Tambahkan stok secara manual atau import via CSV</p>
                </td></tr>
              ) : items.map(item => (
                <tr key={item.id} className="hover:bg-gray-50/50 transition-colors">
                  <td className="px-4 py-3">
                    {!item.is_sold && (
                      <input type="checkbox" checked={selectedIds.has(item.id)} onChange={() => toggleSelect(item.id)}
                        className="w-4 h-4 rounded border-gray-300 accent-primary" />
                    )}
                  </td>
                  <td className="px-4 py-3"><span className="text-sm font-mono text-gray-700">{isMasked ? maskContent(item.content_data) : item.content_data}</span></td>
                  <td className="px-4 py-3 text-center">
                    {item.is_sold ? (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700"><span className="w-1.5 h-1.5 rounded-full bg-red-500" /> Terjual</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700"><span className="w-1.5 h-1.5 rounded-full bg-green-500" /> Tersedia</span>
                    )}
                  </td>
                  <td className="px-4 py-3 text-xs text-gray-500">{new Date(item.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td>
                  <td className="px-4 py-3 text-right">
                    {!item.is_sold && (
                      <button onClick={() => { setSelectedIds(new Set([item.id])); handleBulkDelete(); }}
                        className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 size={14} /></button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
