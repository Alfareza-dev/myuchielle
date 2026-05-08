import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#FDF2F8] px-4 text-center">
      {/* Sad Kawaii Emoji */}
      <div className="text-8xl mb-6 animate-bounce" style={{ animationDuration: "2s" }}>
        🥺
      </div>

      {/* Title */}
      <h1 className="text-4xl font-extrabold text-gray-800 mb-3 tracking-tight">
        Halaman Tidak Ditemukan
      </h1>

      {/* Description */}
      <p className="text-gray-500 text-lg mb-2 max-w-md">
        Ups! Sepertinya halaman yang kamu cari sudah tidak ada atau pindah tempat...
      </p>
      <p className="text-gray-400 text-sm mb-8">
        Tapi tenang, kamu bisa kembali ke beranda kapan saja! 💕
      </p>

      {/* CTA Button */}
      <Link
        href="/"
        className="inline-flex items-center gap-2 bg-primary hover:opacity-90 text-white font-bold px-8 py-4 rounded-2xl shadow-pink-soft transition-all hover:scale-105 text-base"
      >
        ← Kembali ke Beranda
      </Link>

      {/* Decorative */}
      <div className="mt-12 text-gray-300 text-sm">
        Error 404 • Myuchielle
      </div>
    </div>
  );
}
