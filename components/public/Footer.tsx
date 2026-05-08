import { MessageCircle, Send, Camera } from "lucide-react";
import Image from "next/image";

export function Footer({ storeConfig }: { storeConfig: any }) {
  const waNumber = storeConfig?.contact_whatsapp || "";
  const telegram = storeConfig?.contact_telegram || "";
  const instagram = storeConfig?.contact_instagram || "";

  return (
    <footer id="kontak" className="bg-pink-100/50 border-t-2 border-dashed border-pink-300 py-10 px-4 mt-auto">
      <div className="max-w-[1200px] mx-auto">

        {/* Multi-column grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">

          {/* Kolom 1: Hubungi Kami */}
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
              Hubungi Kami
            </h3>
            <div className="flex flex-col gap-3">
              {waNumber && (
                <a
                  href={`https://wa.me/${waNumber}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-sm text-gray-600 hover:text-[#25D366] transition-colors"
                >
                  <MessageCircle size={18} className="shrink-0" style={{ color: "#25D366" }} />
                  <span>WhatsApp</span>
                </a>
              )}
              {telegram && (
                <a
                  href={`https://t.me/${telegram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-sm text-gray-600 hover:text-[#0088cc] transition-colors"
                >
                  <Send size={18} className="shrink-0" style={{ color: "#0088cc" }} />
                  <span>Telegram</span>
                </a>
              )}
              {instagram && (
                <a
                  href={`https://instagram.com/${instagram}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-3 text-sm text-gray-600 hover:text-[#E4405F] transition-colors"
                >
                  <Camera size={18} className="shrink-0" style={{ color: "#E4405F" }} />
                  <span>Instagram</span>
                </a>
              )}
            </div>
          </div>

          {/* Kolom 2: Metode Pembayaran */}
          <div className="flex flex-col gap-4">
            <h3 className="text-sm font-bold text-gray-700 uppercase tracking-wider">
              Metode Pembayaran
            </h3>
            <div className="inline-flex items-center gap-3 border border-pink-300 rounded-2xl px-4 py-3 w-fit bg-white/60">
              <Image
                src="/qris-logo.svg"
                alt="QRIS"
                width={60}
                height={24}
                style={{ width: "auto", height: "auto" }}
                className="shrink-0 h-auto max-w-[120px] w-full"
              />
              <div className="flex flex-col">
                <span className="text-xs text-gray-400">Scan & bayar dari semua e-wallet</span>
              </div>
            </div>
          </div>

        </div>

        {/* Bottom bar */}
        <div className="border-t border-pink-200 mt-8 pt-4 flex flex-col sm:flex-row items-center justify-between gap-1 text-xs text-gray-400">
          <p>© {new Date().getFullYear()} {storeConfig?.name || "Myuchielle"}. All rights reserved.</p>
        </div>

      </div>
    </footer>
  );
}
