import { FaWhatsapp, FaInstagram, FaTelegram } from "react-icons/fa";

export function Footer({ storeConfig }: { storeConfig: any }) {
  const waNumber = storeConfig?.contact_whatsapp || "";
  const telegram = storeConfig?.contact_telegram || "";
  const instagram = storeConfig?.contact_instagram || "";

  return (
    <footer id="kontak" className="bg-primary-bg-soft/50 border-t-2 border-dashed border-primary/20 py-10 px-4 mt-auto">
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
                  <FaWhatsapp size={18} className="shrink-0" style={{ color: "#25D366" }} />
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
                  <FaTelegram size={18} className="shrink-0" style={{ color: "#0088cc" }} />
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
                  <FaInstagram size={18} className="shrink-0" style={{ color: "#E4405F" }} />
                  <span>Instagram</span>
                </a>
              )}
            </div>
          </div>



        </div>

        {/* Bottom bar */}
        <div className="border-t border-primary/20 mt-8 pt-4 flex flex-col sm:flex-row items-center justify-between gap-1 text-xs text-gray-400">
          <p>© {new Date().getFullYear()} {storeConfig?.name || "Katalog Digital"}. All rights reserved.</p>
        </div>

      </div>
    </footer>
  );
}
