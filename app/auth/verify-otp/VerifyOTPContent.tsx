"use client";

import { useState, useEffect, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ShieldCheck, ArrowLeft, RefreshCw } from "lucide-react";
import Link from "next/link";
import { toast } from "sonner";

export default function VerifyOTPContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const [otp, setOtp] = useState(["", "", "", "", "", ""]);
  const [isLoading, setIsLoading] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [cooldown, setCooldown] = useState(60);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const t = setInterval(() => setCooldown(c => c - 1), 1000);
    return () => clearInterval(t);
  }, [cooldown]);

  useEffect(() => { if (!email) router.push("/auth/register"); }, [email, router]);

  const handleChange = (i: number, v: string) => {
    if (!/^\d*$/.test(v)) return;
    const n = [...otp]; n[i] = v.slice(-1); setOtp(n);
    if (v && i < 5) inputRefs.current[i + 1]?.focus();
  };
  const handleKeyDown = (i: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otp[i] && i > 0) inputRefs.current[i - 1]?.focus();
  };
  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const p = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (p.length === 6) { setOtp(p.split("")); inputRefs.current[5]?.focus(); }
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = otp.join("");
    if (code.length !== 6) { setErrorMsg("Masukkan 6 digit kode OTP."); return; }
    setErrorMsg(""); setIsLoading(true);
    try {
      const res = await fetch("/api/auth/verify-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp: code }),
      });
      const data = await res.json();
      if (!res.ok) {
        setIsLoading(false); setErrorMsg(data.error || "Verifikasi gagal.");
        setOtp(["","","","","",""]); inputRefs.current[0]?.focus(); return;
      }
      toast.success(data.message || "Akun berhasil diverifikasi! 🎉");
      router.push("/auth/login");
    } catch { setIsLoading(false); setErrorMsg("Terjadi kesalahan sistem."); }
  };

  const handleResend = async () => {
    if (cooldown > 0 || isResending) return;
    setIsResending(true); setErrorMsg("");
    try {
      const res = await fetch("/api/auth/resend-otp", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (res.status === 429) { setCooldown(data.cooldown || 60); toast.error(data.error); }
      else if (!res.ok) { toast.error(data.error || "Gagal mengirim ulang OTP."); }
      else { toast.success("OTP baru dikirim!"); setCooldown(60); setOtp(["","","","","",""]); inputRefs.current[0]?.focus(); }
    } catch { toast.error("Terjadi kesalahan."); }
    setIsResending(false);
  };

  if (!email) return null;

  return (
    <div className="min-h-screen flex items-center justify-center bg-[var(--theme-bg-soft,#FDF2F8)] p-4 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-15%] left-[20%] w-[40%] h-[40%] rounded-full bg-[var(--theme-primary,#F472B6)] opacity-10 blur-[80px]" />
        <div className="absolute bottom-[-10%] right-[10%] w-[45%] h-[45%] rounded-full bg-[var(--theme-primary,#F472B6)] opacity-8 blur-[100px]" />
      </div>
      <div className="w-full max-w-md relative z-10 flex flex-col gap-4">
        <Link href="/auth/register" className="inline-flex items-center gap-2 text-sm font-semibold text-gray-500 hover:text-[var(--theme-primary)] transition-colors w-fit group">
          <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />Kembali ke Daftar
        </Link>
        <div className="bg-white/90 backdrop-blur-xl rounded-[32px] p-8 shadow-[0_8px_40px_color-mix(in_srgb,var(--theme-primary,#F472B6)_15%,transparent)] border border-[var(--theme-primary,#F472B6)]/10">
          <div className="flex flex-col items-center mb-8">
            <div className="w-20 h-20 bg-[var(--theme-bg-soft,#FDF2F8)] text-[var(--theme-primary,#F472B6)] rounded-full flex items-center justify-center mb-4 shadow-[0_4px_20px_color-mix(in_srgb,var(--theme-primary,#F472B6)_20%,transparent)]">
              <ShieldCheck size={40} />
            </div>
            <h1 className="text-2xl font-extrabold text-gray-800 tracking-tight">Verifikasi Email 🔐</h1>
            <p className="text-sm text-gray-500 mt-2 text-center">Masukkan kode 6 digit yang dikirim ke</p>
            <p className="text-sm font-bold text-[var(--theme-primary,#F472B6)] mt-1">{email}</p>
          </div>
          <form onSubmit={handleVerify} className="flex flex-col gap-6">
            {errorMsg && <div className="bg-red-50 text-red-500 text-sm p-3 rounded-xl border border-red-100 text-center">{errorMsg}</div>}
            <div className="flex justify-center gap-3" onPaste={handlePaste}>
              {otp.map((d, i) => (
                <input key={i} ref={el => { inputRefs.current[i] = el; }} type="text" inputMode="numeric" maxLength={1} value={d}
                  onChange={e => handleChange(i, e.target.value)} onKeyDown={e => handleKeyDown(i, e)}
                  className={`w-12 h-14 text-center text-2xl font-extrabold rounded-2xl border-2 bg-gray-50 transition-all outline-none ${d ? "border-[var(--theme-primary,#F472B6)] bg-[var(--theme-bg-soft,#FDF2F8)] text-[var(--theme-primary,#F472B6)]" : "border-gray-200 text-gray-800"} focus:border-[var(--theme-primary,#F472B6)] focus:ring-2 focus:ring-[var(--theme-primary,#F472B6)]/30`} />
              ))}
            </div>
            <button type="submit" disabled={otp.join("").length !== 6 || isLoading}
              className="w-full bg-gradient-to-r from-[var(--theme-primary,#F472B6)] to-[var(--theme-hover,#DB2777)] hover:opacity-90 disabled:opacity-70 disabled:cursor-not-allowed text-white font-bold py-3.5 rounded-2xl shadow-[0_4px_20px_color-mix(in_srgb,var(--theme-primary,#F472B6)_30%,transparent)] transition-all transform hover:-translate-y-0.5 disabled:hover:translate-y-0 flex justify-center items-center h-[52px]">
              {isLoading ? (<><div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />Memverifikasi...</>) : "Verifikasi Akun ✅"}
            </button>
          </form>
          <div className="text-center mt-6">
            <p className="text-sm text-gray-500 mb-2">Belum menerima kode?</p>
            <button onClick={handleResend} disabled={cooldown > 0 || isResending}
              className={`inline-flex items-center gap-2 text-sm font-bold transition-colors ${cooldown > 0 ? "text-gray-400 cursor-not-allowed" : "text-[var(--theme-primary,#F472B6)] hover:text-[var(--theme-hover,#DB2777)] cursor-pointer"}`}>
              <RefreshCw size={14} className={isResending ? "animate-spin" : ""} />
              {cooldown > 0 ? `Kirim ulang dalam ${cooldown}s` : isResending ? "Mengirim..." : "Kirim Ulang OTP"}
            </button>
          </div>
          <div className="bg-[var(--theme-bg-soft,#FDF2F8)] rounded-2xl p-4 mt-6">
            <p className="text-xs text-gray-500 text-center">💡 <span className="font-semibold">Tips:</span> Cek juga folder <span className="font-semibold">Spam</span> atau <span className="font-semibold">Promosi</span></p>
          </div>
        </div>
      </div>
    </div>
  );
}
