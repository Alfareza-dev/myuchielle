"use client";

import { useState, useEffect } from "react";
import { Save, Store, BellRing, Link as LinkIcon, Image as ImageIcon, Sparkles, AlertCircle, RotateCcw, Clock, UploadCloud, Check } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Image from "next/image";
import { toast } from "sonner";
import { createClient } from "@/lib/supabase/client";
import { ImageUploader } from "@/components/admin/ImageUploader";
import { THEMES, getThemeConfig, DEFAULT_THEME_KEY } from "@/lib/themes";
import { EMOJI_GROUPS } from "@/lib/emojis";
import { revalidateStoreConfig, setBrandingCookie } from "@/app/actions";

export default function AdminStoreConfigPage() {
  const [isSaving, setIsSaving] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const supabase = createClient();

  // Store Settings
  const [storeConfig, setStoreConfig] = useState({
    storeName: "Katalog Digital",
    metaDescription: "Tempat terpercaya untuk layanan digital premium.",
    themeColor: THEMES[DEFAULT_THEME_KEY].primary,
    brandEmoji: "✨",
    paymentMode: "manual" as "manual" | "gateway",
  });
  
  // Realtime Preview state
  const [previewTheme, setPreviewTheme] = useState<string>("");

  // Store Contacts
  const [contacts, setContacts] = useState({
    whatsapp: "6281234567890",
    instagram: "username_ig",
    telegram: "username_tg",
  });

  // Popup Settings
  const [popup, setPopup] = useState({
    isActive: true,
    title: "Hai Kak! Selamat Datang 💕",
    message: "Temukan berbagai layanan digital premium dengan harga termurah. Lagi ada diskon flash sale lho, yuk cek sekarang!",
    imageUrl: "",
    storeHours: "09:00 - 21:00",
    extraInfo: "",
  });

  useEffect(() => {
    fetchConfig();
    // Check local storage for an unsaved preview theme
    const savedPreview = localStorage.getItem('store_preview_theme');
    if (savedPreview) {
      setPreviewTheme(savedPreview);
    }
  }, []);

  // Update CSS Variables in real-time when previewTheme changes
  useEffect(() => {
    if (previewTheme) {
      const config = getThemeConfig(previewTheme);
      document.documentElement.style.setProperty('--theme-primary', config.primary);
      document.documentElement.style.setProperty('--theme-hover', config.hover);
      document.documentElement.style.setProperty('--theme-bg-soft', config.bgSoft);
      localStorage.setItem('store_preview_theme', previewTheme);
    }
  }, [previewTheme]);

  const fetchConfig = async () => {
    setIsLoading(true);
    const { data, error } = await supabase
      .from('store_configs')
      .select('*')
      .eq('id', 1)
      .single();
    
    if (data) {
      const dbColor = data.theme_color || THEMES[DEFAULT_THEME_KEY].primary;
      setStoreConfig({
        storeName: data.name || "",
        metaDescription: data.tagline || "",
        themeColor: dbColor,
        brandEmoji: data.brand_emoji || "✨",
        paymentMode: data.payment_mode || "manual",
      });
      if (!localStorage.getItem('store_preview_theme')) {
        setPreviewTheme(dbColor);
      }
      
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
    // Use the previewTheme as the one to save
    const finalThemeToSave = previewTheme || storeConfig.themeColor;
    
    const { error } = await supabase
      .from('store_configs')
      .upsert({
        id: 1,
        name: storeConfig.storeName,
        tagline: storeConfig.metaDescription,
        theme_color: finalThemeToSave,
        brand_emoji: storeConfig.brandEmoji,
        payment_mode: storeConfig.paymentMode,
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
      setStoreConfig(prev => ({ ...prev, themeColor: finalThemeToSave }));
      localStorage.removeItem('store_preview_theme');
      
      // ── Sync branding cookie agar reload langsung tampilkan data terbaru ──
      await setBrandingCookie({
        name: storeConfig.storeName,
        brand_emoji: storeConfig.brandEmoji,
        theme_color: finalThemeToSave,
      });
      
      await revalidateStoreConfig();
    }
    setIsSaving(false);
  };

  const handleResetTheme = () => {
    setPreviewTheme(THEMES[DEFAULT_THEME_KEY].primary);
    toast.info("Warna tema direset ke default 🎀");
  };

  const activeConfig = getThemeConfig(previewTheme || storeConfig.themeColor);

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
          className="hidden lg:flex items-center gap-2 bg-gradient-to-r from-primary to-primary-hover hover:opacity-90 text-white px-6 py-2.5 rounded-xl font-bold shadow-primary-soft transition-all shrink-0"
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
          <section className="bg-white p-6 rounded-[24px] border border-primary-bg-soft shadow-primary-soft">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                <BellRing size={20} className="text-primary" />
                Pengaturan Popup Sambutan
              </h2>
              <label className="relative inline-flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  className="sr-only peer" 
                  checked={popup.isActive} 
                  onChange={(e) => setPopup({...popup, isActive: e.target.checked})} 
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
              </label>
            </div>
            
            <div className={`flex flex-col gap-4 transition-opacity duration-300 ${!popup.isActive ? 'opacity-50 pointer-events-none' : ''}`}>
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Judul Popup</label>
                <input
                  type="text"
                  value={popup.title}
                  onChange={(e) => setPopup({...popup, title: e.target.value})}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800"
                />
                <p className="text-xs text-gray-400 mt-1.5 flex items-center gap-1">
                  Gunakan <code className="bg-gray-100 text-gray-600 px-1 py-0.5 rounded text-[10px] font-mono">{`{username}`}</code> untuk menampilkan nama user (otomatis diganti jika user login).
                </p>
              </div>
              
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Pesan Selamat Datang</label>
                <textarea
                  value={popup.message}
                  onChange={(e) => setPopup({...popup, message: e.target.value})}
                  rows={3}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5 flex items-center gap-1.5">
                    <Clock size={14} className="text-primary" />
                    Jam Operasional
                  </label>
                  <input
                    type="text"
                    value={popup.storeHours}
                    onChange={(e) => setPopup({...popup, storeHours: e.target.value})}
                    placeholder="09:00 - 21:00"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Info Tambahan</label>
                  <input
                    type="text"
                    value={popup.extraInfo}
                    onChange={(e) => setPopup({...popup, extraInfo: e.target.value})}
                    placeholder="Contoh: Fast Response 24 Jam"
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800"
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
          <section className="bg-white p-6 rounded-[24px] border border-primary-bg-soft shadow-primary-soft">
            <h2 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
              <LinkIcon size={20} className="text-primary" />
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
                    className="w-full pl-8 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800"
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
                    className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800"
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
                    className="w-full pl-9 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* Section 3: Store Identity & Theme */}
          <section className="bg-white p-6 rounded-[24px] border border-primary-bg-soft shadow-primary-soft">
            <h2 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
              <Store size={20} className="text-primary" />
              Identitas & Tema Toko
            </h2>
            
            <div className="flex flex-col gap-5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Nama Toko (Brand)</label>
                  <input
                    type="text"
                    value={storeConfig.storeName}
                    onChange={(e) => setStoreConfig({...storeConfig, storeName: e.target.value})}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800"
                  />
                </div>
                <div className="sm:col-span-1">
                  <label className="block text-sm font-semibold text-gray-700 mb-1.5">Emoji Brand</label>
                  <input
                    type="text"
                    value={storeConfig.brandEmoji}
                    onChange={(e) => setStoreConfig({...storeConfig, brandEmoji: e.target.value})}
                    className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800 text-center"
                    maxLength={5}
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Pilih Emoji Populer</label>
                <div className="flex flex-col gap-3">
                  {EMOJI_GROUPS.map((group, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <span className="text-xs font-medium text-gray-500 w-24 shrink-0">{group.category}</span>
                      <div className="flex flex-wrap gap-2">
                        {group.emojis.map((emoji, eIdx) => (
                          <button
                            key={eIdx}
                            type="button"
                            onClick={() => setStoreConfig({...storeConfig, brandEmoji: emoji})}
                            className={`w-8 h-8 rounded-lg flex items-center justify-center text-lg transition-all ${
                              storeConfig.brandEmoji === emoji
                                ? 'bg-primary text-white scale-110 shadow-md'
                                : 'bg-gray-50 hover:bg-primary-bg-soft text-gray-600'
                            }`}
                          >
                            {emoji}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-1.5">Meta Description (SEO)</label>
                <textarea
                  value={storeConfig.metaDescription}
                  onChange={(e) => setStoreConfig({...storeConfig, metaDescription: e.target.value})}
                  rows={2}
                  className="w-full px-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/50 focus:border-primary transition-all text-gray-800 resize-none"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Tema Warna Toko</label>
                <div className="flex flex-wrap items-center gap-3">
                  {Object.entries(THEMES).map(([key, theme]) => {
                    const isActive = activeConfig.primary.toLowerCase() === theme.primary.toLowerCase();
                    return (
                      <button
                        key={key}
                        onClick={() => setPreviewTheme(theme.primary)}
                        className={`group relative w-12 h-12 rounded-full flex items-center justify-center transition-all ${isActive ? 'ring-4 ring-offset-2 scale-110' : 'hover:scale-105 hover:ring-2 ring-offset-1 ring-gray-300'}`}
                        style={{ backgroundColor: theme.primary, '--tw-ring-color': theme.primary } as React.CSSProperties}
                        title={theme.name}
                      >
                        <AnimatePresence>
                          {isActive && (
                            <motion.div
                              initial={{ scale: 0 }}
                              animate={{ scale: 1 }}
                              exit={{ scale: 0 }}
                            >
                              <Check className="text-white" size={20} strokeWidth={3} />
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </button>
                    )
                  })}
                  
                  <div className="w-[1px] h-8 bg-gray-200 mx-2"></div>
                  
                  <button
                    type="button"
                    onClick={handleResetTheme}
                    className="flex items-center gap-1.5 px-3 py-2.5 bg-primary-bg-soft text-primary hover:brightness-95 rounded-xl text-sm font-semibold transition-all shrink-0"
                    title="Reset ke Tema Default"
                  >
                    <RotateCcw size={14} />
                    Reset
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-3 font-medium">
                  Preview aktif: <strong className="text-primary">{activeConfig.name}</strong>. Pilihan ini akan berubah di seluruh website.
                </p>
              </div>
            </div>
          </section>

          {/* Section 4: Mode Toko (Pembayaran & Stok) */}
          <section className="bg-white p-6 rounded-[24px] border border-primary-bg-soft shadow-primary-soft">
            <h2 className="text-lg font-bold text-gray-800 mb-5 flex items-center gap-2">
              <Sparkles size={20} className="text-primary" />
              Mode Toko & Manajemen Stok
            </h2>
            
            <div className="flex flex-col gap-5">
              <div className="p-4 bg-primary-bg-soft border border-primary/20 rounded-xl flex gap-4">
                <AlertCircle className="text-primary shrink-0 mt-0.5" size={20} />
                <div className="text-sm text-gray-700">
                  <p className="font-semibold text-gray-900 mb-1">Perbedaan Mode:</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li><strong>Manual:</strong> Stok dikelola lewat dropdown status produk (Ready / Habis).</li>
                    <li><strong>Payment Gateway:</strong> Stok dihitung otomatis real-time dari tabel inventory digital.</li>
                  </ul>
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Pilih Mode</label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className={`relative flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${storeConfig.paymentMode === 'manual' ? 'border-primary bg-primary/5' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                    <input 
                      type="radio" 
                      name="paymentMode" 
                      value="manual"
                      checked={storeConfig.paymentMode === 'manual'}
                      onChange={() => setStoreConfig({...storeConfig, paymentMode: 'manual'})}
                      className="w-5 h-5 text-primary focus:ring-primary border-gray-300 rounded-full"
                    />
                    <div>
                      <p className="font-bold text-gray-900 text-sm">Mode Manual</p>
                      <p className="text-xs text-gray-500 mt-0.5">Konfirmasi manual</p>
                    </div>
                  </label>

                  <label className={`relative flex items-center gap-3 p-4 border-2 rounded-xl cursor-pointer transition-all ${storeConfig.paymentMode === 'gateway' ? 'border-primary bg-primary/5' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                    <input 
                      type="radio" 
                      name="paymentMode" 
                      value="gateway"
                      checked={storeConfig.paymentMode === 'gateway'}
                      onChange={() => setStoreConfig({...storeConfig, paymentMode: 'gateway'})}
                      className="w-5 h-5 text-primary focus:ring-primary border-gray-300 rounded-full"
                    />
                    <div>
                      <p className="font-bold text-gray-900 text-sm">Payment Gateway</p>
                      <p className="text-xs text-gray-500 mt-0.5">Otomatisasi dengan stok digital</p>
                    </div>
                  </label>
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Right Column: Live Preview Sticky */}
        <div className="lg:col-span-1">
          <div className="sticky top-24 flex flex-col gap-4">
            <h3 className="font-bold text-gray-800 flex items-center gap-2">
              <Sparkles size={18} className="text-primary" />
              Live Preview Banner & Popup
            </h3>
            
            {/* Banner Preview */}
            <div className="w-full aspect-[21/9] sm:aspect-[3/1] rounded-3xl overflow-hidden shadow-primary-soft bg-gradient-to-r from-primary/60 via-primary/80 to-primary flex items-center justify-center text-center px-4 shrink-0">
              <span className="text-white/80 text-xl font-extrabold tracking-widest drop-shadow-md">
                {storeConfig.brandEmoji} {storeConfig.storeName || 'Katalog Digital'} {storeConfig.brandEmoji}
              </span>
            </div>
            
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
                <motion.div layout className="w-full h-40 bg-primary-bg-soft relative">
                  {popup.imageUrl ? (
                    <Image src={popup.imageUrl} alt="Hero" fill sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw" className="object-cover" loading="eager" priority />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-primary/70 gap-2">
                      <UploadCloud size={40} strokeWidth={1.5} />
                      <div className="flex flex-col items-center">
                        <span className="text-[10px] font-bold uppercase tracking-wider">Belum ada foto popup</span>
                        <span className="text-[9px] opacity-70">Klik &apos;Upload Gambar&apos; untuk merubah</span>
                      </div>
                    </div>
                  )}
                  <div className="absolute bottom-0 left-0 w-full h-1/2 bg-gradient-to-t from-white to-transparent" />
                </motion.div>
                
                {/* Content Preview */}
                <div className="px-6 pb-6 pt-2 text-center">
                  <h2 className="text-xl font-extrabold text-gray-800 mb-2 leading-tight">
                    {popup.title || "Judul Popup Kosong"}
                  </h2>
                  <p className="text-gray-500 text-sm leading-relaxed mb-3">
                    {popup.message || "Pesan deskripsi belum diisi."}
                  </p>
                  {popup.storeHours && (
                    <div className="bg-primary-bg-soft rounded-xl px-3 py-2 mb-3 inline-flex items-center gap-2 transition-colors">
                      <Clock size={14} className="text-primary" />
                      <span className="text-xs font-semibold text-gray-600">{popup.storeHours}</span>
                    </div>
                  )}
                  {popup.extraInfo && (
                    <p className="text-xs text-gray-400 mb-3 italic">
                      {popup.extraInfo}
                    </p>
                  )}
                  <motion.button 
                    layout
                    className="w-full bg-gradient-to-r from-primary to-primary-hover text-white font-bold py-3 rounded-2xl transition-colors"
                  >
                    Mulai Belanja!
                  </motion.button>
                </div>
              </motion.div>
            </div>

            <div className="bg-blue-50 border border-blue-100 p-4 rounded-2xl flex gap-3 mt-2">
              <AlertCircle size={20} className="text-blue-500 shrink-0" />
              <p className="text-xs text-blue-700 leading-relaxed">
                Pilih tema warna, preview akan berubah otomatis. Pengaturan permanen jika Anda menekan tombol simpan.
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
          className="w-full flex justify-center items-center gap-2 bg-gradient-to-r from-primary to-primary-hover text-white px-6 py-3.5 rounded-xl font-bold shadow-lg transition-all"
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
