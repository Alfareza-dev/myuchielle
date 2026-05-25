"use client";

import { useEffect, useRef, useState } from "react";
import { notFound, useRouter } from "next/navigation";
import Image from "next/image";
import { motion, AnimatePresence } from "framer-motion";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
  Zap,
  ShieldCheck,
  Monitor,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import { OrderModal } from "@/components/public/OrderModal";

const featureIcons = [CheckCircle2, Monitor, ShieldCheck, Zap];

export function ProductDetailClient({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const router = useRouter();
  const [slug, setSlug] = useState<string | null>(null);
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(0);
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false);
  const [titlePastHeader, setTitlePastHeader] = useState(false);

  const titleRef = useRef<HTMLHeadingElement>(null);

  const [product, setProduct] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [storeContact, setStoreContact] = useState({
    whatsapp: "",
    telegram: "",
    instagram: "",
    storeName: "",
  });
  const [flashSalePrice, setFlashSalePrice] = useState<number | null>(null);
  const [inventoryStock, setInventoryStock] = useState<number | null>(null);
  const [paymentMode, setPaymentMode] = useState<"manual" | "gateway">("manual");
  const [userId, setUserId] = useState<string | null>(null);

  const supabase = createClient();

  // Fetch auth session for userId
  useEffect(() => {
    fetch("/api/auth/me").then(r => r.json()).then(data => {
      setUserId(data.user?.id || null);
    }).catch(() => setUserId(null));
  }, []);

  useEffect(() => {
    params.then(({ slug }) => setSlug(slug));
  }, [params]);

  useEffect(() => {
    if (!slug) return;

    const fetchProduct = async () => {
      setIsLoading(true);
      const [{ data: productData }, { data: configData }] = await Promise.all([
        supabase
          .from("products")
          .select("*")
          .eq("slug", slug)
          .eq("is_active", true)
          .single(),
        supabase
          .from("store_configs")
          .select("name, contact_whatsapp, contact_telegram, contact_instagram, payment_mode")
          .eq("id", 1)
          .single(),
      ]);

      setProduct(productData);
      if (configData) {
        setStoreContact({
          whatsapp: configData.contact_whatsapp || "",
          telegram: configData.contact_telegram || "",
          instagram: configData.contact_instagram || "",
          storeName: configData.name || "",
        });
        setPaymentMode(configData.payment_mode || "manual");
      }

      // Check for active flash sale for this product
      if (productData) {
        const now = new Date().toISOString();
        const { data: fsData } = await supabase
          .from("flash_sales")
          .select("sale_price")
          .eq("product_id", productData.id)
          .eq("is_active", true)
          .lte("start_at", now)
          .gte("end_at", now)
          .single();
        if (fsData) {
          setFlashSalePrice(fsData.sale_price);
        }

        // Fetch real-time stock count from inventory
        try {
          const res = await fetch(`/api/inventory-stock?product_id=${productData.id}`);
          const counts = await res.json();
          const stock = counts[productData.id.toString()] ?? 0;
          setInventoryStock(stock);
        } catch { /* stock fetch is best-effort */ }
      }

      setIsLoading(false);
    };

    fetchProduct();
  }, [slug]);

  // Track view
  useEffect(() => {
    if (!product) return;
    fetch("/api/track-view", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: product.id, productSlug: product.slug }),
    }).catch(console.error);
  }, [product]);

  // IntersectionObserver for sticky header title
  useEffect(() => {
    const el = titleRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => setTitlePastHeader(!entry.isIntersecting),
      { threshold: 0, rootMargin: "-56px 0px 0px 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [product]);

  if (!isLoading && slug && !product) notFound();

  if (isLoading || !product) {
    return (
      <div className="w-full min-h-screen flex items-center justify-center bg-background">
        <div className="w-10 h-10 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
      </div>
    );
  }

  const statusLabel: Record<string, { text: string; color: string }> = {
    ready: { text: "✅ Stok Ready", color: "bg-green-50 text-green-700 border-green-200" },
    limited: { text: "⚠️ Stok Terbatas", color: "bg-yellow-50 text-yellow-700 border-yellow-200" },
    habis: { text: "❌ Habis", color: "bg-red-50 text-red-600 border-red-200" },
  };
  // Auto-status based on payment mode
  let effectiveStatus = product.status || "ready";
  if (paymentMode === "gateway") {
    effectiveStatus = (inventoryStock !== null && inventoryStock === 0) ? "habis" : "ready";
  }
  const status = statusLabel[effectiveStatus];
  const isOutOfStock = effectiveStatus === "habis";

  // Flash sale price overrides current_price
  const displayPrice = flashSalePrice ?? product.current_price;
  const comparePrice = flashSalePrice ? product.current_price : product.normal_price;
  const showDiscount = comparePrice > displayPrice;
  const discount = showDiscount
    ? Math.round(((comparePrice - displayPrice) / comparePrice) * 100)
    : 0;

  return (
    <>
      <div className="min-h-screen bg-background">
        {/* STICKY HEADER */}
        <div className="sticky top-0 z-30 bg-background/95 backdrop-blur-sm border-b border-primary-bg-soft">
          <div className="max-w-6xl mx-auto px-4 h-14 flex items-center gap-3">
            <button
              onClick={() => router.back()}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-primary-bg-soft transition-colors text-primary shrink-0"
              aria-label="Kembali"
            >
              <ArrowLeft size={20} />
            </button>

            <AnimatePresence>
              {titlePastHeader && (
                <motion.h2
                  key="header-title"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -6 }}
                  transition={{ duration: 0.18 }}
                  className="text-sm font-bold text-gray-800 truncate flex-1"
                >
                  {product.name}
                </motion.h2>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* PAGE BODY */}
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="max-w-6xl mx-auto px-4 pt-6 pb-32 md:py-10"
        >
          <div className="flex flex-col md:flex-row md:gap-10 lg:gap-14 md:items-start">
            {/* LEFT: Hero Image */}
            <div className="w-full md:w-[420px] lg:w-[460px] md:shrink-0 md:sticky md:top-20">
              <motion.div
                initial={{ scale: 0.97, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{ duration: 0.35 }}
                className="relative w-full aspect-square rounded-3xl overflow-hidden shadow-primary-soft"
                style={{
                  background: `linear-gradient(135deg, ${product.gradient_from || "var(--color-primary)"} 0%, ${product.gradient_to || "var(--color-primary-hover)"} 100%)`,
                }}
              >
                <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-56 h-56 bg-white/10 rounded-full blur-3xl" />
                <div className="absolute top-8 right-8 w-28 h-28 bg-white/10 rounded-full blur-2xl" />
                <div className="absolute bottom-10 left-10 w-20 h-20 bg-white/5 rounded-full blur-xl" />

                {product.image_url ? (
                  <Image
                    src={product.image_url}
                    alt={product.name}
                    fill
                    sizes="(max-width: 768px) 100vw, 460px"
                    className="object-cover z-10"
                    priority
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <motion.span
                      initial={{ scale: 0.75, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ delay: 0.1, type: "spring", damping: 11 }}
                      className="text-9xl drop-shadow-xl select-none"
                    >
                      {product.emoji}
                    </motion.span>
                  </div>
                )}
              </motion.div>
            </div>

            {/* RIGHT: Product Info */}
            <motion.div
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ delay: 0.12, duration: 0.38 }}
              className="flex-1 min-w-0 mt-5 md:mt-0"
            >
              {/* Badges */}
              <div className="flex gap-2 flex-wrap mb-3">
                {product.badge && (
                  <span className="inline-flex items-center bg-primary-bg-soft text-primary-hover text-xs font-bold px-3 py-1.5 rounded-full border border-primary/20 tracking-wide">
                    🏆 {product.badge}
                  </span>
                )}
                <span className={`inline-flex items-center text-xs font-bold px-3 py-1.5 rounded-full border ${status.color}`}>
                  {status.text}
                </span>
                {inventoryStock === null ? (
                  <span className="inline-flex items-center bg-indigo-50/50 text-indigo-700/60 text-xs font-bold px-3 py-1.5 rounded-full border border-indigo-100/50 animate-pulse">
                    📦 Memuat stok...
                  </span>
                ) : (
                  <span className="inline-flex items-center bg-indigo-50 text-indigo-700 text-xs font-bold px-3 py-1.5 rounded-full border border-indigo-200">
                    📦 Sisa Stok: {inventoryStock} unit
                  </span>
                )}
              </div>

              {/* Product Title */}
              <h1
                ref={titleRef}
                className="text-2xl md:text-3xl font-extrabold text-gray-800 tracking-tight leading-tight mb-3"
              >
                {product.name}
              </h1>

              {/* Price block */}
              <div className="flex items-baseline gap-3 flex-wrap mb-4">
                <span className="text-3xl md:text-4xl font-extrabold text-primary tracking-tight">
                  Rp {displayPrice.toLocaleString("id-ID")}
                </span>
                {showDiscount && (
                  <span className="text-sm text-gray-400 line-through">
                    Rp {comparePrice.toLocaleString("id-ID")}
                  </span>
                )}
                {showDiscount && (
                  <span className="bg-primary-bg-soft text-primary-hover text-xs font-bold px-2.5 py-1 rounded-full border border-primary/20">
                    Hemat {discount}%
                  </span>
                )}
                {flashSalePrice && (
                  <span className="bg-red-100 text-red-600 text-xs font-bold px-2.5 py-1 rounded-full border border-red-200 animate-pulse">
                    🔥 Flash Sale
                  </span>
                )}
              </div>

              <div className="hidden md:block mb-8">
                <motion.button
                  whileHover={isOutOfStock ? {} : { scale: 1.03 }}
                  whileTap={isOutOfStock ? {} : { scale: 0.97 }}
                  onClick={() => !isOutOfStock && setIsOrderModalOpen(true)}
                  disabled={isOutOfStock}
                  className={`w-full font-bold text-base py-4 rounded-[14px] flex items-center justify-center gap-2 transition-all ${
                    isOutOfStock
                      ? 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none'
                      : 'bg-gradient-to-r from-primary to-primary-hover text-white shadow-primary-soft hover:opacity-90 hover:scale-105'
                  }`}
                >
                  {isOutOfStock ? '❌ Stok Habis' : 'ORDER SEKARANG 💕'}
                </motion.button>
              </div>

              <div className="md:hidden h-px bg-primary-bg-soft mb-6" />

              {/* Tentang Produk */}
              <section className="mb-6">
                <h3 className="text-base font-bold text-gray-800 mb-3 flex items-center gap-2">
                  Tentang Produk <span className="text-primary">💕</span>
                </h3>
                <div className="bg-white rounded-3xl p-5 shadow-primary-soft/10 border border-primary-bg-soft flex flex-col gap-4">
                  <p className="text-sm text-gray-500 leading-relaxed">
                    {product.description}
                  </p>
                  <div className="h-px bg-primary-bg-soft" />
                  {product.features && product.features.length > 0 && (
                    <ul className="flex flex-col gap-3">
                      {product.features.map((feature: any, idx: number) => {
                        const Icon = featureIcons[idx % featureIcons.length];
                        return (
                          <li key={idx} className="flex items-start gap-3">
                            <Icon size={17} className="text-primary mt-0.5 shrink-0" />
                            <span className="text-sm font-medium text-gray-700">
                              {feature.question || feature}
                            </span>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              </section>

              {/* FAQ */}
              {product.faq && product.faq.length > 0 && !(product.faq.length === 1 && !product.faq[0].question) && (
                <section className="mb-10">
                  <h3 className="text-base font-bold text-gray-800 mb-3 flex items-center gap-2">
                    Pertanyaan Umum <span>❓</span>
                  </h3>
                  <div className="flex flex-col gap-3">
                    {product.faq.map((item: any, idx: number) => {
                      const isOpen = openFaqIndex === idx;
                      return (
                        <div
                          key={idx}
                          className={`rounded-2xl overflow-hidden transition-all duration-200 cursor-pointer ${
                            isOpen
                              ? "bg-white border border-primary/20 shadow-primary-soft/10"
                              : "bg-primary-bg-soft hover:bg-primary-bg-soft"
                          }`}
                          onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                        >
                          <div className="flex items-center justify-between p-4">
                            <span className={`text-sm font-semibold flex-1 pr-2 ${isOpen ? "text-primary" : "text-gray-700"}`}>
                              {item.question}
                            </span>
                            {isOpen ? (
                              <ChevronUp size={17} className="text-primary shrink-0" />
                            ) : (
                              <ChevronDown size={17} className="text-gray-400 shrink-0" />
                            )}
                          </div>
                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                key="faq-answer"
                                initial={{ height: 0, opacity: 0 }}
                                animate={{ height: "auto", opacity: 1 }}
                                exit={{ height: 0, opacity: 0 }}
                                transition={{ duration: 0.2 }}
                                className="overflow-hidden"
                              >
                                <p className="text-sm text-gray-500 leading-relaxed px-4 pb-4">
                                  {item.answer}
                                </p>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                </section>
              )}
            </motion.div>
          </div>
        </motion.div>

        {/* MOBILE: Sticky bottom CTA */}
        <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 flex justify-center pointer-events-none">
          <motion.div
            initial={{ y: 80, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.3, type: "spring", damping: 20 }}
            className="w-full max-w-[480px] bg-white/95 backdrop-blur-md border-t border-primary-bg-soft px-4 pt-3 pb-6 rounded-t-[24px] shadow-[0_-4px_24px_color-mix(in_srgb,var(--color-primary)_15%,transparent)] pointer-events-auto"
          >
            <motion.button
              whileHover={isOutOfStock ? {} : { scale: 1.03 }}
              whileTap={isOutOfStock ? {} : { scale: 0.97 }}
              onClick={() => !isOutOfStock && setIsOrderModalOpen(true)}
              disabled={isOutOfStock}
              className={`w-full font-bold text-base py-4 rounded-[14px] flex items-center justify-center gap-2 transition-all ${
                isOutOfStock
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed shadow-none'
                  : 'bg-gradient-to-r from-primary to-primary-hover text-white shadow-primary-soft hover:opacity-90 hover:scale-105'
              }`}
            >
              {isOutOfStock ? '❌ Stok Habis' : 'ORDER SEKARANG 💕'}
            </motion.button>
          </motion.div>
        </div>
      </div>

      {/* Order Modal */}
      <OrderModal
        isOpen={isOrderModalOpen}
        onClose={() => setIsOrderModalOpen(false)}
        productId={product.id}
        productSlug={product.slug}
        productName={product.name}
        storeContact={storeContact}
        paymentMode={paymentMode}
        productPrice={product.current_price}
        flashSalePrice={flashSalePrice}
        userId={userId}
        availableStock={inventoryStock}
      />
    </>
  );
}
