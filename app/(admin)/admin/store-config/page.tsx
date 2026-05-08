"use client";

import { useState, useEffect } from "react";
import { Save, Store, BellRing, Link as LinkIcon, Image as ImageIcon, Sparkles, AlertCircle, RotateCcw, Clock, UploadCloud } from "lucide-react";
import { motion } from "framer-motion";
import Image from "next/image";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ImageUploader } from "@/components/admin/ImageUploader";

const DEFAULT_THEME_COLOR = "#F472B6";

export default function AdminStoreConfigPage() {
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const supabase = createClient();

  // Store Identity
  const [storeConfig, setStoreConfig] = useState({
    storeName: "Myuchielle",
    metaDescription: "Tempat terpercaya untuk layanan digital premium.",
    themeColor: DEFAULT_THEME_COLOR,
  });

  // Store Contacts
  const [contacts, setContacts] = useState({
    whatsapp: "6281234567890",
    instagram: "myuchielle_store",
    telegram: "myuchielle_cs",
  });

  // Popup Settings
  const [popup, setPopup] = useState({
    isActive: true,
    title: "Hai Kak! Welcome to Myuchielle 💕",
    message: "Temukan berbagai layanan digital premium dengan harga termurah. Lagi ada diskon flash sale lho, yuk cek sekarang!",
    imageUrl: "",
    storeHours: "09:00 - 21:00",
    extraInfo: "",
  });

  useEffect(() => {
    fetchConfig();
  }, []);

  const fetchConfig = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('store_configs')
      .select('*')
      .eq('id', 1)
      .single();
    
    if (data) {
      setStoreConfig({
        storeName: data.name || "",
        metaDescription: data.tagline || "",
        themeColor: data.theme_color || DEFAULT_THEME_COLOR,
      });
      setContacts({
        whatsapp: data.contact_whatsapp || "",
        instagram: data.contact_instagram || "",
        telegram: data.contact_telegram || "",
      });
      setPopup({
        isActive: data.is_popup_active ?? true,
        title: data.popup_title || "",
        message: data.popup_message || "",
        imageUrl: data.popup_image_url || "",
        storeHours: data.popup_store_hours || "09:00 - 21:00",
        extraInfo: data.popup_extra_info || "",
      });
    }
    setIsLoading(false);
  };

  const handleSave = async () => {
    setIsSaving(true);
    const { error } = await supabase
      .from('store_configs')
      .upsert({
        id: 1,
        name: storeConfig.storeName,
        tagline: storeConfig.metaDescription,
        theme_color: storeConfig.themeColor,
        contact_whatsapp: contacts.whatsapp,
        contact_instagram: contacts.instagram,
        contact_telegram: contacts.telegram,
        is_popup_active: popup.isActive,
        popup_title: popup.title,
        popup_message: popup.message,
        popup_image_url: popup.imageUrl,
        popup_store_hours: popup.storeHours,
        popup_extra_info: popup.extraInfo,
      });
    
    if (error) {
      toast.error("Gagal menyimpan konfigurasi: " + error.message);
    } else {
      toast.success("Pengaturan toko berhasil disimpan! 💕");
    }
    setIsSaving(false);
  };

  const handleResetTheme = () => {
    setStoreConfig({ ...storeConfig, themeColor: DEFAULT_THEME_COLOR });
    toast.info("Warna tema direset ke Pink Myuchielle default 🎀");
  };

  return (
    <div className="flex flex-col gap-6 pb-20">
      {/* Header Actions */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-gray-800 tracking-tight">Pengaturan Toko</h1>
          <p className="text-gray-500 text-sm mt-1">Konfigurasi identitas, kontak, dan popup website</p>
        </div>
        
        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="hidden lg:flex items-center gap-2 bg-gradient-to-r from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 text-white px-6 py-2.5 rounded-xl font-bold shadow-[0_4px_14px_rgba(244,114,182,0.3)] transition-all shrink-0"
        >
          {isSaving ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <Save size={18} />
              Simpan Pengaturan
            </>
          )}
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Forms */}
        <div className="lg:col-span-2 flex flex-col gap-8">
          
          {/* Section 1: Popup Settings */}
          <section className="bg-white p-6 rounded-[24px] border border-pink-50 shadow-[0_4px_24px_rgba(244,114,182,0.04)]">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <BellRing size={20} className="text-pink-400" />
                Pengaturan Popup Sambutan
              </h2>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={popup.isActive} 
                  onChange={(e) => setPopup({...popup, isActive: e.target.checked})} 
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-pink-500"></div>
              </label>
            </div>
            
            <div className={`flex flex-col gap-4 transition-opacity duration-300 ${!popup.isActive ? 'opacity-50 pointer-events-none' : ''}`}>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Judul Popup</label>
                <input
                  type="text"
                  value={popup.title}
                  onChange={(e) => setPopup({...popup, title: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800"
                />
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Pesan Selamat Datang</label>
                <textarea
                  value={popup.message}
                  onChange={(e) => setPopup({...popup, message: e.target.value})}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                    <Clock size={14} className="text-pink-400" />
                    Jam Operasional
                  </label>
                  <input
                    type="text"
                    value={popup.storeHours}
                    onChange={(e) => setPopup({...popup, storeHours: e.target.value})}
                    placeholder="09:00 - 21:00"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Info Tambahan</label>
                  <input
                    type="text"
                    value={popup.extraInfo}
                    onChange={(e) => setPopup({...popup, extraInfo: e.target.value})}
                    placeholder="Contoh: Fast Response 24 Jam"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">URL Gambar / Hero</label>
                <ImageUploader
                  bucket="images"
                  folder="config"
                  currentImageUrl={popup.imageUrl}
                  aspectRatio="aspect-video"
                  onUploadSuccess={(url) => setPopup({ ...popup, imageUrl: url })}
                  onRemove={() => setPopup({ ...popup, imageUrl: "" })}
                />
              </div>
            </div>
          </section>

          {/* Section 2: Store Contacts */}
          <section className="bg-white p-6 rounded-[24px] border border-pink-50 shadow-[0_4px_24px_rgba(244,114,182,0.04)]">
            <h2 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
              <LinkIcon size={20} className="text-pink-400" />
              Kontak Toko & Sosial Media
            </h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nomor WhatsApp</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium text-sm">+</span>
                  <input
                    type="text"
                    value={contacts.whatsapp}
                    onChange={(e) => setContacts({...contacts, whatsapp: e.target.value})}
                    placeholder="628..."
                    className="w-full pl-8 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800"
                  />
                </div>
                <p className="text-xs text-gray-400 mt-1">Gunakan kode negara tanpa tanda +</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Username Instagram</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium text-sm">@</span>
                  <input
                    type="text"
                    value={contacts.instagram}
                    onChange={(e) => setContacts({...contacts, instagram: e.target.value})}
                    className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Username Telegram</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 font-medium text-sm">@</span>
                  <input
                    type="text"
                    value={contacts.telegram}
                    onChange={(e) => setContacts({...contacts, telegram: e.target.value})}
                    className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Store Identity */}
          <section className="bg-white p-6 rounded-[24px] border border-pink-50 shadow-[0_4px_24px_rgba(244,114,182,0.04)]">
            <h2 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
              <Store size={20} className="text-pink-400" />
              Identitas & SEO Toko
            </h2>
            
            <div className="flex flex-col gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Toko (Brand)</label>
                <input
                  type="text"
                  value={storeConfig.storeName}
                  onChange={(e) => setStoreConfig({...storeConfig, storeName: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Meta Description (SEO)</label>
                <textarea
                  value={storeConfig.metaDescription}
                  onChange={(e) => setStoreConfig({...storeConfig, metaDescription: e.target.value})}
                  rows={2}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Warna Tema Utama</label>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={storeConfig.themeColor}
                    onChange={(e) => setStoreConfig({...storeConfig, themeColor: e.target.value})}
                    className="w-12 h-12 rounded-lg cursor-pointer border-0 p-0"
                  />
                  <input
                    type="text"
                    value={storeConfig.themeColor}
                    onChange={(e) => setStoreConfig({...storeConfig, themeColor: e.target.value})}
                    className="flex-1 px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-pink-400/50 focus:border-pink-400 transition-all text-gray-800 font-mono"
                  />
                  <button
                    type="button"
                    onClick={handleResetTheme}
                    className="flex items-center gap-1.5 px-3 py-2.5 bg-pink-50 text-pink-500 hover:bg-pink-100 hover:text-pink-600 rounded-xl text-sm font-semibold transition-colors shrink-0"
                    title="Reset ke Pink Myuchielle"
                  >
                    <RotateCcw size={14} />
                    Reset
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-1.5">
                  Default: {DEFAULT_THEME_COLOR} (Pink Myuchielle). Klik Reset jika warna tidak cocok.
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Live Preview Sticky */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 flex flex-col gap-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <Sparkles size={18} className="text-pink-400" />
              Live Preview Popup
            </h3>
            
            {/* The Preview Card simulating the PopupModal */}
            <div className="bg-black/20 p-4 sm:p-6 rounded-[32px] overflow-hidden flex items-center justify-center min-h-[400px]">
              <motion.div 
                key={popup.isActive ? "active" : "inactive"}
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                className={`w-full max-w-sm bg-white rounded-3xl overflow-hidden shadow-2xl relative ${!popup.isActive ? 'grayscale opacity-50' : ''}`}
              >
                {!popup.isActive && (
                  <div className="absolute inset-0 z-10 flex items-center justify-center bg-white/50 backdrop-blur-sm">
                    <span className="bg-gray-800 text-white px-3 py-1 rounded-full text-xs font-bold">Popup Nonaktif</span>
                  </div>
                )}
                
                {/* Image Hero Preview */}
                <div className="w-full h-40 bg-pink-50 relative">
                  {popup.imageUrl ? (
                    <Image src={popup.imageUrl} alt="Hero" fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" className="object-cover" />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-pink-300 gap-2">
                      <UploadCloud size={40} strokeWidth={1.5} />
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider">Belum ada foto popup</span>
                        <span className="text-[9px] opacity-70">Klik &apos;Upload Gambar&apos; untuk merubah</span>
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-white to-transparent" />
                </div>
                
                {/* Content Preview */}
                <div className="px-6 pb-6 pt-2 text-center">
                  <h2 className="text-xl font-extrabold text-gray-800 mb-2 leading-tight">
                    {popup.title || "Judul Popup Kosong"}
                  </h2>
                  <p className="text-gray-500 text-sm leading-relaxed mb-3">
                    {popup.message || "Pesan deskripsi belum diisi."}
                  </p>
                  {popup.storeHours && (
                    <div className="bg-pink-50 rounded-xl px-3 py-2 mb-3 inline-flex items-center gap-2">
                      <Clock size={14} className="text-pink-400" />
                      <span className="text-xs font-semibold text-gray-600">{popup.storeHours}</span>
                    </div>
                  )}
                  {popup.extraInfo && (
                    <p className="text-xs text-gray-400 mb-3 italic">
                      {popup.extraInfo}
                    </p>
                  )}
                  <button className="w-full bg-gradient-to-r from-pink-400 to-pink-500 text-white font-bold py-3 rounded-2xl">
                    Mulai Belanja!
                  </button>
                </div>
              </motion.div>
            </div>

            <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex gap-3 mt-2">
              <AlertCircle size={20} className="text-blue-500 shrink-0" />
              <p className="text-xs text-blue-700 leading-relaxed">
                Tampilan preview ini menggunakan simulasi rasio ukuran modal sebenarnya. Pengaturan disimpan secara otomatis saat Anda menekan tombol simpan.
              </p>
            </div>
          </div>
        </div>

      </div>

      {/* Mobile Sticky Action */}
      <div className="fixed bottom-0 left-0 w-full p-4 bg-white border-t border-gray-100 lg:hidden z-40">
        <button 
          onClick={handleSave}
          disabled={isSaving}
          className="w-full flex justify-center items-center gap-2 bg-gradient-to-r from-pink-400 to-pink-500 text-white px-6 py-3.5 rounded-xl font-bold shadow-lg"
        >
          {isSaving ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : (
            <>
              <Save size={18} />
              Simpan Pengaturan
            </>
          )}
        </button>
      </div>
    </div>
  );
}
