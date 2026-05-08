"use client";

import { useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, Send, Camera } from "lucide-react";

interface StoreContact {
  whatsapp?: string;
  telegram?: string;
  instagram?: string;
}

interface OrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  productId: number;
  productSlug: string;
  productName: string;
  storeContact: StoreContact;
}

const channels = [
  {
    id: "whatsapp",
    label: "WhatsApp",
    sublabel: "Chat otomatis dikirim ✓",
    icon: MessageCircle,
    bgColor: "bg-[#F0FDF4] hover:bg-[#DCFCE7]",
    borderColor: "border-[#BBF7D0]",
    iconBg: "bg-white",
    iconColor: "text-[#16A34A]",
    textColor: "text-[#16A34A]",
    subColor: "text-[#15803D]",
  },
  {
    id: "telegram",
    label: "Telegram",
    sublabel: "Langsung ke chat kami",
    icon: Send,
    bgColor: "bg-[#F0F9FF] hover:bg-[#E0F2FE]",
    borderColor: "border-[#BAE6FD]",
    iconBg: "bg-white",
    iconColor: "text-[#0284C7]",
    textColor: "text-[#0284C7]",
    subColor: "text-[#0369A1]",
  },
  {
    id: "instagram",
    label: "Instagram",
    sublabel: "DM Instagram kami",
    icon: Camera,
    bgColor: "bg-[#FAF5FF] hover:bg-[#F3E8FF]",
    borderColor: "border-[#E9D5FF]",
    iconBg: "bg-white",
    iconColor: "text-[#DB2777]",
    textColor: "text-[#DB2777]",
    subColor: "text-[#BE185D]",
  },
];

export function OrderModal({
  isOpen,
  onClose,
  productId,
  productSlug,
  productName,
  storeContact,
}: OrderModalProps) {
  // Close on ESC
  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    if (isOpen) document.addEventListener("keydown", handleKey);
    return () => document.removeEventListener("keydown", handleKey);
  }, [isOpen, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleOrderClick = useCallback(
    async (channelId: string) => {
      // Track the click first
      try {
        await fetch("/api/track-order-click", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ productId, productSlug, channel: channelId }),
        });
      } catch (err) {
        console.error("[OrderModal] Failed to track order click:", err);
      }

      // Build URL and open
      const waMessage = encodeURIComponent(`Halo kak, saya mau order ${productName} 🛍️`);

      const urls: Record<string, string> = {
        whatsapp: `https://wa.me/${storeContact.whatsapp || ""}?text=${waMessage}`,
        telegram: `https://t.me/${storeContact.telegram || ""}`,
        instagram: `https://instagram.com/${storeContact.instagram || ""}`,
      };

      window.open(urls[channelId], "_blank", "noopener,noreferrer");
    },
    [productId, productSlug, productName, storeContact]
  );

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          {/* Overlay */}
          <motion.div
            key="overlay"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50"
            onClick={onClose}
          />

          {/* ──────── MOBILE: Bottom Sheet ──────── */}
          <motion.div
            key="sheet-mobile"
            className="fixed bottom-0 left-0 right-0 z-50 md:hidden"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={{ type: "spring", damping: 28, stiffness: 300 }}
          >
            <div className="bg-white rounded-t-[30px] shadow-[0_-4px_32px_rgba(244,114,182,0.2)] w-full max-w-lg mx-auto">
              {/* Handle bar */}
              <div className="flex justify-center pt-3 pb-1">
                <div className="w-9 h-1 rounded-full bg-pink-200" />
              </div>

              <ModalContent
                productName={productName}
                onClose={onClose}
                onChannelClick={handleOrderClick}
              />
            </div>
          </motion.div>

          {/* ──────── DESKTOP: Centered Modal ──────── */}
          <motion.div
            key="modal-desktop"
            className="fixed inset-0 z-50 hidden md:flex items-center justify-center p-4"
            initial={{ scale: 0.92, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.92, opacity: 0 }}
            transition={{ type: "spring", damping: 25, stiffness: 300 }}
          >
            <div className="bg-white rounded-[28px] shadow-[0_8px_48px_rgba(244,114,182,0.25)] w-full max-w-sm relative">
              <ModalContent
                productName={productName}
                onClose={onClose}
                onChannelClick={handleOrderClick}
              />
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}

function ModalContent({
  productName,
  onClose,
  onChannelClick,
}: {
  productName: string;
  onClose: () => void;
  onChannelClick: (channel: string) => void;
}) {
  return (
    <div className="px-6 pt-6 pb-8 text-center sm:text-left">
      {/* Title */}
      <h3 className="text-xl font-bold text-gray-800 mb-2">Mau order via mana? 💬</h3>

      {/* Product pill */}
      <div className="mb-5">
        <span className="inline-flex items-center bg-pink-50 text-pink-600 text-sm font-medium px-3 py-1.5 rounded-full border border-pink-100">
          {productName}
        </span>
      </div>

      {/* Channel buttons */}
      <div className="flex flex-col gap-3">
        {channels.map((ch) => {
          const Icon = ch.icon;
          return (
            <motion.button
              key={ch.id}
              whileTap={{ scale: 0.97 }}
              onClick={() => onChannelClick(ch.id)}
              className={`flex items-center gap-4 ${ch.bgColor} transition-colors rounded-2xl px-3 py-3 h-[64px] border ${ch.borderColor} w-full text-left`}
            >
              <div
                className={`flex items-center justify-center shrink-0 w-10 h-10 rounded-full ${ch.iconBg} ${ch.iconColor} shadow-sm`}
              >
                <Icon size={20} />
              </div>
              <div className="flex flex-col">
                <span className={`${ch.textColor} font-semibold text-base leading-tight`}>
                  {ch.label}
                </span>
                <span className={`${ch.subColor} text-xs opacity-80 mt-0.5`}>
                  {ch.sublabel}
                </span>
              </div>
            </motion.button>
          );
        })}
      </div>

      {/* Close text button */}
      <button
        onClick={onClose}
        className="w-full text-center text-gray-400 text-sm font-medium mt-5 py-2 hover:bg-pink-50 hover:text-pink-400 rounded-xl transition-colors"
      >
        Tutup
      </button>
    </div>
  );
}
