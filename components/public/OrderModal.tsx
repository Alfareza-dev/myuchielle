"use client";

import { useEffect, useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Loader2 } from "lucide-react";
import { FaWhatsapp, FaInstagram, FaTelegram } from "react-icons/fa";
import Image from "next/image";

interface StoreContact {
  whatsapp?: string;
  telegram?: string;
  instagram?: string;
  storeName?: string;
}

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: number;
  productSlug: string;
  productName: string;
  storeContact: StoreContact;
  paymentMode: "manual" | "gateway";
  productPrice: number;
  flashSalePrice: number | null;
  userId: string | null;
  availableStock?: number | null;
}

type PaymentMethod = {
  id: string;
  label: string;
  sublabel: string;
  iconUrl: string;
  color: string;
  bg: string;
  border: string;
  fee: string;
};

const paymentMethods: PaymentMethod[] = [
  { id: "qris", label: "QRIS", sublabel: "Scan QR · Semua e-wallet", fee: "Biaya: 0.7% + Rp 400", iconUrl: "/payment/qris.svg", color: "text-violet-600", bg: "bg-violet-50 hover:bg-violet-100", border: "border-violet-200" },
  { id: "gopay", label: "GoPay", sublabel: "Via QR Code", fee: "Biaya: 0.7% + Rp 400", iconUrl: "/payment/gopay.png", color: "text-emerald-600", bg: "bg-emerald-50 hover:bg-emerald-100", border: "border-emerald-200" },
  { id: "shopeepay", label: "ShopeePay", sublabel: "Deeplink redirect", fee: "Biaya: 0.7% + Rp 400", iconUrl: "/payment/spay.png", color: "text-orange-600", bg: "bg-orange-50 hover:bg-orange-100", border: "border-orange-200" },
  { id: "bni_va", label: "BNI VA", sublabel: "Virtual Account", fee: "Biaya: Rp 6.500", iconUrl: "/payment/bni.png", color: "text-sky-600", bg: "bg-sky-50 hover:bg-sky-100", border: "border-sky-200" },
  { id: "bri_va", label: "BRI VA", sublabel: "Virtual Account", fee: "Biaya: Rp 6.500", iconUrl: "/payment/bri.png", color: "text-blue-600", bg: "bg-blue-50 hover:bg-blue-100", border: "border-blue-200" },
  { id: "permata_va", label: "Permata VA", sublabel: "Virtual Account", fee: "Biaya: Rp 6.500", iconUrl: "/payment/permata.svg", color: "text-teal-600", bg: "bg-teal-50 hover:bg-teal-100", border: "border-teal-200" },
  { id: "cimb_niaga_va", label: "CIMB VA", sublabel: "Virtual Account", fee: "Biaya: Rp 6.500", iconUrl: "/payment/cimb.png", color: "text-red-600", bg: "bg-red-50 hover:bg-red-100", border: "border-red-200" },
];

const socialChannels = [
  { id: "whatsapp", label: "WhatsApp", icon: FaWhatsapp, bgColor: "bg-[#F0FDF4] hover:bg-[#DCFCE7]", borderColor: "border-[#BBF7D0]", iconColor: "text-[#16A34A]", textColor: "text-[#16A34A]" },
  { id: "telegram", label: "Telegram", icon: FaTelegram, bgColor: "bg-[#F0F9FF] hover:bg-[#E0F2FE]", borderColor: "border-[#BAE6FD]", iconColor: "text-[#0284C7]", textColor: "text-[#0284C7]" },
  { id: "instagram", label: "Instagram", icon: FaInstagram, bgColor: "bg-[#FAF5FF] hover:bg-[#F3E8FF]", borderColor: "border-[#E9D5FF]", iconColor: "text-[#DB2777]", textColor: "text-[#DB2777]" },
];

export function OrderModal({
  isOpen, onClose, productId, productSlug, productName,
  storeContact, paymentMode, productPrice, flashSalePrice, userId, availableStock,
}: OrderModalProps) {
  const router = useRouter();
  const [selectedMethod, setSelectedMethod] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [pendingOrderId, setPendingOrderId] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);

  // Reset state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setTimeout(() => {
        setSelectedMethod(null);
        setErrorMsg("");
        setIsLoading(false);
        setPendingOrderId(null);
        setQuantity(1);
      }, 300);
    }
  }, [isOpen]);

  // ESC to close
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    if (isOpen) document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  // Lock body scroll
  useEffect(() => {
    if (isOpen) document.body.style.overflow = "hidden";
    else document.body.style.overflow = "";
    return () => { document.body.style.overflow = ""; };
  }, [isOpen]);

  const handleManualClick = useCallback(async (channelId: string) => {
    try {
      await fetch("/api/track-order-click", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, productSlug, channel: channelId }),
      });
    } catch { /* best-effort */ }
    const shopName = storeContact.storeName || "admin";
    const waMessage = encodeURIComponent(`Halo ${shopName}, saya mau order ${productName} 🛍️`);
    const urls: Record<string, string> = {
      whatsapp: `https://wa.me/${storeContact.whatsapp || ""}?text=${waMessage}`,
      telegram: `https://t.me/${storeContact.telegram || ""}`,
      instagram: `https://instagram.com/${storeContact.instagram || ""}`,
    };
    window.open(urls[channelId], "_blank", "noopener,noreferrer");
  }, [productId, productSlug, productName, storeContact]);

  const handlePay = async () => {
    if (!selectedMethod) return;
    if (!userId) {
      router.push("/auth/login");
      return;
    }
    setIsLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ product_id: productId, payment_type: selectedMethod, quantity }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        if (data.pending_order_id) {
          setErrorMsg(data.error || "Anda memiliki pesanan yang belum dibayar.");
          setPendingOrderId(data.pending_order_id);
          setIsLoading(false);
          return;
        }
        // If spam guard triggered without pending_order_id (legacy)
        if (data.redirect && data.order_id) {
          onClose();
          router.push(`/checkout/${data.order_id}`);
          return;
        }
        setErrorMsg(data.error || "Gagal membuat pembayaran.");
        setIsLoading(false);
        return;
      }
      // Success — redirect to dedicated checkout page
      onClose();
      router.push(`/checkout/${data.order_id}`);
    } catch {
      setErrorMsg("Terjadi kesalahan jaringan.");
      setIsLoading(false);
    }
  };

  const displayPrice = flashSalePrice ?? productPrice;

  const renderContent = () => {
    if (paymentMode === "manual") {
      return (
        <ManualContent
          productName={productName}
          productPrice={productPrice}
          flashSalePrice={flashSalePrice}
          onClose={onClose}
          onChannelClick={handleManualClick}
        />
      );
    }
    return (
      <SelectMethodContent
        productName={productName}
        displayPrice={displayPrice}
        selectedMethod={selectedMethod}
        onSelect={setSelectedMethod}
        onPay={handlePay}
        isLoading={isLoading}
        errorMsg={errorMsg}
        onClose={onClose}
        quantity={quantity}
        setQuantity={setQuantity}
        availableStock={availableStock}
        pendingOrderId={pendingOrderId}
        router={router}
      />
    );
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div key="overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.2 }} className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50" onClick={onClose} />
          {/* Mobile */}
          <motion.div key="sheet-mobile" className="fixed bottom-0 left-0 right-0 z-50 md:hidden" initial={{ y: "100%" }} animate={{ y: 0 }} exit={{ y: "100%" }} transition={{ type: "spring", damping: 28, stiffness: 300 }}>
            <div className="bg-white rounded-t-[30px] shadow-[0_-4px_32px_color-mix(in_srgb,var(--theme-primary)_20%,transparent)] w-full max-w-lg mx-auto max-h-[90vh] overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              <div className="flex justify-center pt-3 pb-1"><div className="w-9 h-1 rounded-full bg-primary/20" /></div>
              {renderContent()}
            </div>
          </motion.div>
          {/* Desktop */}
          <motion.div key="modal-desktop" className="fixed inset-0 z-50 hidden md:flex items-center justify-center p-4" initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.92, opacity: 0 }} transition={{ type: "spring", damping: 25, stiffness: 300 }}>
            <div className="bg-white rounded-[28px] shadow-[0_8px_48px_color-mix(in_srgb,var(--theme-primary)_25%,transparent)] w-full max-w-md relative max-h-[90vh] overflow-y-auto scrollbar-none [&::-webkit-scrollbar]:hidden" style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}>
              {renderContent()}
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

/* ─── Manual Mode Content ─── */
function ManualContent({ productName, productPrice, flashSalePrice, onClose, onChannelClick }: { productName: string; productPrice: number; flashSalePrice: number | null; onClose: () => void; onChannelClick: (ch: string) => void }) {
  const displayPrice = flashSalePrice ?? productPrice;
  return (
    <div className="px-6 pt-5 pb-8">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-extrabold text-gray-800">Hubungi Penjual 💬</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-sm font-bold transition-colors">✕</button>
      </div>
      
      <div className="bg-primary-bg-soft/40 border border-primary-bg-soft rounded-2xl p-3 flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-primary to-primary-hover flex items-center justify-center text-white text-lg font-bold shadow-sm shrink-0">
          🛍️
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-bold text-gray-800 truncate">{productName}</h4>
          <p className="text-[10px] text-gray-500">Estimasi Harga</p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-sm font-extrabold text-primary">
            Rp {displayPrice.toLocaleString("id-ID")}
          </span>
        </div>
      </div>

      <p className="text-xs text-gray-500 mb-4 leading-relaxed">
        Pemesanan produk ini diselesaikan melalui layanan pelanggan kami. Pilih media komunikasi yang Anda inginkan:
      </p>

      <div className="flex flex-col gap-2.5">
        {socialChannels.map((ch) => {
          const Icon = ch.icon;
          return (
            <motion.button key={ch.id} whileTap={{ scale: 0.98 }} onClick={() => onChannelClick(ch.id)}
              className={`flex items-center gap-4 ${ch.bgColor} transition-colors rounded-2xl px-4 py-3 h-[56px] border ${ch.borderColor} w-full text-left`}>
              <div className={`flex items-center justify-center shrink-0 w-10 h-10 rounded-full bg-white ${ch.iconColor} shadow-sm`}><Icon size={20} /></div>
              <div className="flex flex-col">
                <span className={`${ch.textColor} font-bold text-sm leading-none mb-1`}>{ch.label}</span>
                <span className="text-[10px] text-gray-400">Order via {ch.label}</span>
              </div>
            </motion.button>
          );
        })}
      </div>
      <button onClick={onClose} className="w-full text-center text-gray-400 text-sm font-medium mt-5 py-2 hover:bg-primary-bg-soft hover:text-primary rounded-xl transition-colors">Tutup</button>
    </div>
  );
}

/* ─── Gateway: Select Method ─── */
function SelectMethodContent({ 
  productName, displayPrice, selectedMethod, onSelect, onPay, 
  isLoading, errorMsg, onClose, quantity, setQuantity, 
  availableStock, pendingOrderId, router 
}: {
  productName: string; displayPrice: number; selectedMethod: string | null; 
  onSelect: (m: string) => void; onPay: () => void; isLoading: boolean; 
  errorMsg: string; onClose: () => void;
  quantity: number; setQuantity: (q: number) => void;
  availableStock?: number | null; pendingOrderId: string | null;
  router: any;
}) {
  const pm = paymentMethods.find((m) => m.id === selectedMethod);
  let feeAmount = 0;
  if (pm) {
    if (pm.id === "qris" || pm.id === "gopay" || pm.id === "shopeepay") {
      feeAmount = Math.round(displayPrice * 0.007) + 400;
    } else if (pm.id.endsWith("_va")) {
      feeAmount = 6500;
    }
  }
  const itemsTotal = displayPrice * quantity;
  const finalPrice = itemsTotal + feeAmount;

  const eWallets = paymentMethods.filter(
    (item) => item.id === "qris" || item.id === "gopay" || item.id === "shopeepay"
  );
  const virtualAccounts = paymentMethods.filter(
    (item) => item.id.endsWith("_va")
  );

  return (
    <div className="px-6 pt-5 pb-8">
      <div className="flex justify-between items-center mb-4">
        <h3 className="text-lg font-extrabold text-gray-800">Pilih Pembayaran</h3>
        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-sm font-bold transition-colors">✕</button>
      </div>

      {/* Cart Summary */}
      <div className="bg-primary-bg-soft/40 border border-primary-bg-soft rounded-2xl p-3 flex items-center gap-3 mb-5">
        <div className="w-10 h-10 rounded-xl bg-gradient-to-r from-primary to-primary-hover flex items-center justify-center text-white text-lg font-bold shadow-sm shrink-0">
          🛍️
        </div>
        <div className="flex-1 min-w-0">
          <h4 className="text-xs font-bold text-gray-800 truncate">{productName}</h4>
          <p className="text-[10px] text-gray-500">Harga Satuan</p>
        </div>
        <div className="text-right shrink-0">
          <span className="text-sm font-extrabold text-primary">
            Rp {displayPrice.toLocaleString("id-ID")}
          </span>
        </div>
      </div>

      {/* Quantity Selector */}
      {availableStock !== null && availableStock !== undefined && (
        <div className="flex justify-between items-center bg-gray-50/50 border border-gray-100 rounded-2xl p-3 mb-5">
          <div>
            <h4 className="text-xs font-bold text-gray-800">Jumlah Pesanan</h4>
            <p className="text-[10px] text-gray-500">Maksimal {availableStock} stok tersedia</p>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1 || isLoading}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-gray-200 text-gray-600 disabled:opacity-40 active:scale-95 transition-all"
            >
              -
            </button>
            <span className="text-sm font-bold w-4 text-center">{quantity}</span>
            <button
              onClick={() => setQuantity(Math.min(availableStock, quantity + 1))}
              disabled={quantity >= availableStock || isLoading}
              className="w-8 h-8 flex items-center justify-center rounded-full bg-white border border-gray-200 text-gray-600 disabled:opacity-40 active:scale-95 transition-all"
            >
              +
            </button>
          </div>
        </div>
      )}

      {/* Category: E-Wallet / QR Code */}
      <div className="mb-4">
        <div className="flex items-center gap-1.5 mb-2.5">
          <span className="w-1 h-3 rounded-full bg-primary" />
          <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">E-Wallet & QR Code</h4>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {eWallets.map((item) => {
            const isSelected = selectedMethod === item.id;
            const isQris = item.id === "qris";
            return (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.97 }}
                onClick={() => onSelect(item.id)}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border-2 transition-all text-left ${
                  isQris ? "col-span-2" : "col-span-1"
                } ${
                  isSelected
                    ? "border-primary bg-primary-bg-soft ring-2 ring-primary/20"
                    : `${item.border} ${item.bg}`
                }`}
              >
                <div className="w-9 h-9 relative bg-white p-1 rounded-lg border border-gray-100 flex items-center justify-center shrink-0">
                  <Image src={item.iconUrl} alt={item.label} fill className="object-contain p-0.5" sizes="36px" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <span className={`text-[11px] font-extrabold leading-tight ${item.color}`}>{item.label}</span>
                  <span className="text-[9px] text-gray-500 truncate leading-none mt-0.5">{item.sublabel}</span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Category: Virtual Account */}
      <div className="mb-5">
        <div className="flex items-center gap-1.5 mb-2.5">
          <span className="w-1 h-3 rounded-full bg-primary" />
          <h4 className="text-[10px] font-extrabold text-gray-400 uppercase tracking-wider">Virtual Account</h4>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {virtualAccounts.map((item) => {
            const isSelected = selectedMethod === item.id;
            return (
              <motion.button
                key={item.id}
                whileTap={{ scale: 0.97 }}
                onClick={() => onSelect(item.id)}
                className={`flex items-center gap-2.5 p-2.5 rounded-xl border-2 transition-all text-left ${
                  isSelected
                    ? "border-primary bg-primary-bg-soft ring-2 ring-primary/20"
                    : `${item.border} ${item.bg}`
                }`}
              >
                <div className="w-9 h-9 relative bg-white p-1 rounded-lg border border-gray-100 flex items-center justify-center shrink-0">
                  <Image src={item.iconUrl} alt={item.label} fill className="object-contain p-0.5" sizes="36px" />
                </div>
                <div className="flex-1 min-w-0 flex flex-col justify-center">
                  <span className={`text-[11px] font-extrabold leading-tight ${item.color}`}>{item.label}</span>
                  <span className="text-[9px] text-gray-500 truncate leading-none mt-0.5">{item.sublabel}</span>
                </div>
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Billing Breakdown */}
      {selectedMethod ? (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-primary-bg-soft/40 border border-dashed border-primary/25 rounded-2xl p-4 mb-5 flex flex-col gap-2"
        >
          <div className="flex justify-between items-center text-xs text-gray-500">
            <span>Harga Produk (x{quantity})</span>
            <span className="font-semibold text-gray-700">Rp {itemsTotal.toLocaleString("id-ID")}</span>
          </div>
          <div className="flex justify-between items-center text-xs text-gray-500">
            <span>Biaya Layanan ({pm?.label})</span>
            <span className="font-semibold text-gray-700">Rp {feeAmount.toLocaleString("id-ID")}</span>
          </div>
          <div className="h-px border-t border-dashed border-primary/25 my-1" />
          <div className="flex justify-between items-center text-sm font-bold text-gray-800">
            <span>Total Bayar</span>
            <span className="text-primary font-extrabold text-base">
              Rp {finalPrice.toLocaleString("id-ID")}
            </span>
          </div>
        </motion.div>
      ) : (
        <div className="bg-gray-50/50 border border-dashed border-gray-200 rounded-2xl p-4 mb-5 text-center text-xs text-gray-400">
          Pilih metode pembayaran di atas untuk rincian biaya.
        </div>
      )}

      {errorMsg && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 mb-4 flex flex-col items-center gap-2 text-center shadow-sm">
          <p className="text-red-600 text-[11px] font-medium leading-relaxed">{errorMsg}</p>
          {pendingOrderId && (
            <button
              onClick={() => {
                onClose();
                router.push(`/checkout/${pendingOrderId}`);
              }}
              className="bg-red-100 hover:bg-red-200 text-red-700 text-[11px] font-bold py-1.5 px-4 rounded-lg transition-colors border border-red-200/50"
            >
              Selesaikan Pembayaran Lama
            </button>
          )}
        </div>
      )}

      <motion.button
        whileTap={selectedMethod && !isLoading ? { scale: 0.98 } : {}}
        onClick={onPay}
        disabled={!selectedMethod || isLoading}
        className={`w-full font-bold text-base py-3.5 rounded-[14px] flex items-center justify-center gap-2 transition-all ${
          !selectedMethod || isLoading
            ? "bg-gray-100 text-gray-400 cursor-not-allowed border border-gray-200"
            : "bg-gradient-to-r from-primary to-primary-hover text-white shadow-primary-soft"
        }`}
      >
        {isLoading ? (
          <>
            <Loader2 size={18} className="animate-spin" /> Memproses...
          </>
        ) : (
          <>Bayar Sekarang - Rp {finalPrice.toLocaleString("id-ID")}</>
        )}
      </motion.button>
      
      <div className="mt-4 flex items-center justify-center gap-1 text-[10px] text-gray-400 font-medium">
        <span>🔒 Pembayaran Aman & Terenkripsi</span>
      </div>
    </div>
  );
}
