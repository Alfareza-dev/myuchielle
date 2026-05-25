"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  User, ShoppingBag, LogOut, Save, Phone, Mail, Package,
  Clock, CheckCircle, XCircle, Lock, Eye, EyeOff, KeyRound, Crown, LayoutDashboard,
  Copy, ChevronRight, Ban, ShieldCheck
} from "lucide-react";

import { toast } from "sonner";

type Order = {
  id: number;
  product_id: number | null;
  product_name: string | null;
  amount: number;
  status: "pending" | "settled" | "failed" | "cancelled";
  reference_id: string | null;
  payment_method: string | null;
  created_at: string;
  inventory_content?: string | null;
};

type UserData = {
  id: string;
  email: string;
  full_name: string;
  whatsapp_number: string;
  role?: string;
};

const inputCls =
  "w-full pl-11 pr-4 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary,#F472B6)]/50 focus:border-[var(--theme-primary,#F472B6)] transition-all text-gray-700";
const iconCls =
  "absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400";

export function DashboardClient({ user, orders }: { user: UserData; orders: Order[] }) {
  const [activeTab, setActiveTab] = useState<"profil" | "pesanan">("profil");
  const router = useRouter();

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      toast.success("Berhasil logout 👋");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Gagal logout");
    }
  };

  const tabs = [
    { id: "profil" as const, label: "Profil", icon: User },
    { id: "pesanan" as const, label: "Pesanan", icon: ShoppingBag },
  ];

  return (
    <div className="animate-fade-in">
      {/* Dashboard Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 flex items-center gap-2">
            {user.role === "admin" ? (
              <>
                <Crown size={20} className="text-yellow-500" />
                Hai, Admin! 👑
              </>
            ) : (
              <>Hai, {user.full_name || "User"}! 👋</>
            )}
          </h1>
          <p className="text-sm text-gray-500">{user.email}</p>
        </div>
        <div className="flex items-center gap-2">
          {user.role === "admin" && (
            <Link
              href="/admin/dashboard"
              className="flex items-center gap-2 text-sm font-semibold text-[var(--theme-primary,#F472B6)] hover:opacity-80 transition-colors bg-[var(--theme-bg-soft,#FDE7F3)] rounded-2xl px-4 py-2.5 border border-[var(--theme-primary,#F472B6)]/20"
            >
              <LayoutDashboard size={16} />
              <span className="hidden sm:inline">Panel Admin</span>
            </Link>
          )}
          <button
            onClick={handleLogout}
            className="flex items-center gap-2 text-sm text-gray-400 hover:text-red-500 transition-colors bg-white rounded-2xl px-4 py-2.5 shadow-sm border border-gray-100 hover:border-red-200"
          >
            <LogOut size={16} />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex gap-2 mb-6">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-5 py-2.5 rounded-2xl text-sm font-semibold transition-all ${
                isActive
                  ? "bg-gradient-to-r from-[var(--theme-primary,#F472B6)] to-[var(--theme-hover,#DB2777)] text-white shadow-[0_4px_16px_color-mix(in_srgb,var(--theme-primary,#F472B6)_30%,transparent)]"
                  : "bg-white text-gray-600 border border-gray-100 hover:border-[var(--theme-primary,#F472B6)]/30 hover:text-[var(--theme-primary,#F472B6)]"
              }`}
            >
              <Icon size={16} />
              {tab.label}
              {tab.id === "pesanan" && orders.length > 0 && (
                <span
                  className={`text-xs px-1.5 py-0.5 rounded-full ${
                    isActive
                      ? "bg-white/20"
                      : "bg-[var(--theme-bg-soft,#FDF2F8)] text-[var(--theme-primary,#F472B6)]"
                  }`}
                >
                  {orders.length}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "profil" ? <ProfileTab user={user} /> : <OrdersTab orders={orders} />}
    </div>
  );
}

/* ─── Profile Tab ──────────────────────────────────────────── */
function ProfileTab({ user }: { user: UserData }) {
  const [fullName, setFullName] = useState(user.full_name);
  const [whatsapp, setWhatsapp] = useState(user.whatsapp_number);
  const [isSaving, setIsSaving] = useState(false);

  // Change password states
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isChangingPw, setIsChangingPw] = useState(false);
  const [pwError, setPwError] = useState("");

  const router = useRouter();

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const formData = new FormData();
      formData.set("full_name", fullName);
      formData.set("whatsapp_number", whatsapp);
      const res = await fetch("/api/auth/update-profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ full_name: fullName, whatsapp_number: whatsapp }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan profil");
      toast.success("Profil berhasil diperbarui! ✨", {
        style: {
          background: "var(--theme-primary, #F472B6)",
          color: "white",
          border: "none",
        },
      });
      router.refresh();
    } catch (err) {
      console.error("[Dashboard Profile PATCH Error]:", err);
      toast.error("Gagal menyimpan profil. Coba lagi ya! 😔");
    } finally {
      setIsSaving(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPwError("");
    if (newPassword.length < 6) { setPwError("Password minimal 6 karakter"); return; }
    if (newPassword !== confirmPassword) { setPwError("Konfirmasi password tidak cocok"); return; }
    setIsChangingPw(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ new_password: newPassword }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal mengubah password");
      setNewPassword("");
      setConfirmPassword("");
      toast.success("Password berhasil diubah! 🔐");
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "Gagal mengubah password";
      setPwError(msg);
      toast.error("Gagal mengubah password");
    } finally {
      setIsChangingPw(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      {/* ── Informasi Profil ── */}
      <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
        <h2 className="text-lg font-bold text-gray-800 mb-1">Informasi Profil</h2>
        <p className="text-sm text-gray-500 mb-6">Perbarui data diri kamu di sini</p>
        <form onSubmit={handleSave} className="flex flex-col gap-5">
          {/* Email — read only */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Email</label>
            <div className="relative">
              <div className={iconCls}><Mail size={18}/></div>
              <input
                type="email"
                disabled
                value={user.email}
                className="w-full pl-11 pr-4 py-3 bg-gray-100 border border-gray-200 rounded-2xl text-sm text-gray-500 cursor-not-allowed"
              />
            </div>
            <p className="text-xs text-gray-400 mt-1 pl-1">Email tidak bisa diubah</p>
          </div>

          {/* Full name */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Nama</label>
            <div className="relative">
              <div className={iconCls}><User size={18}/></div>
              <input
                type="text"
                value={fullName}
                onChange={e => setFullName(e.target.value)}
                placeholder="Nama"
                className={inputCls}
              />
            </div>
          </div>

          {/* WhatsApp */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Nomor WhatsApp</label>
            <div className="relative">
              <div className={iconCls}><Phone size={18}/></div>
              <input
                type="tel"
                value={whatsapp}
                onChange={e => setWhatsapp(e.target.value)}
                placeholder="08xxxxxxxxxx"
                className={inputCls}
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isSaving}
            className="w-full sm:w-auto sm:self-end bg-gradient-to-r from-[var(--theme-primary,#F472B6)] to-[var(--theme-hover,#DB2777)] hover:opacity-90 disabled:opacity-70 disabled:cursor-not-allowed text-white font-bold py-3 px-8 rounded-2xl shadow-[0_4px_16px_color-mix(in_srgb,var(--theme-primary,#F472B6)_30%,transparent)] transition-all transform hover:-translate-y-0.5 disabled:hover:translate-y-0 flex items-center justify-center gap-2"
          >
            {isSaving ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Menyimpan...</>
            ) : (
              <><Save size={16}/>Simpan Profil</>
            )}
          </button>
        </form>
      </div>

      {/* ── Ganti Password ── */}
      <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
        <div className="flex items-center gap-2 mb-1">
          <KeyRound size={18} className="text-[var(--theme-primary,#F472B6)]"/>
          <h2 className="text-lg font-bold text-gray-800">Ganti Password</h2>
        </div>
        <p className="text-sm text-gray-500 mb-6">Buat password baru untuk akun kamu</p>
        <form onSubmit={handleChangePassword} className="flex flex-col gap-5">
          {pwError && (
            <div className="bg-red-50 text-red-500 text-sm p-3 rounded-xl border border-red-100">
              {pwError}
            </div>
          )}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Password Baru</label>
            <div className="relative">
              <div className={iconCls}><Lock size={18}/></div>
              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={e => setNewPassword(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="w-full pl-11 pr-12 py-3 bg-gray-50 border border-gray-200 rounded-2xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary,#F472B6)]/50 focus:border-[var(--theme-primary,#F472B6)] transition-all text-gray-700"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 pr-4 flex items-center text-gray-400 hover:text-gray-600 transition-colors"
              >
                {showPassword ? <EyeOff size={18}/> : <Eye size={18}/>}
              </button>
            </div>
          </div>
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Konfirmasi Password Baru</label>
            <div className="relative">
              <div className={iconCls}><Lock size={18}/></div>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={e => setConfirmPassword(e.target.value)}
                placeholder="Ulangi password baru"
                className={inputCls}
              />
            </div>
            {confirmPassword && newPassword !== confirmPassword && (
              <p className="text-xs text-red-400 mt-1 pl-1">Password tidak cocok</p>
            )}
          </div>
          <button
            type="submit"
            disabled={!newPassword || !confirmPassword || isChangingPw}
            className="w-full sm:w-auto sm:self-end bg-gray-800 hover:bg-gray-700 disabled:opacity-70 disabled:cursor-not-allowed text-white font-bold py-3 px-8 rounded-2xl transition-all transform hover:-translate-y-0.5 disabled:hover:translate-y-0 flex items-center justify-center gap-2"
          >
            {isChangingPw ? (
              <><div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"/>Menyimpan...</>
            ) : (
              <><Lock size={16}/>Ganti Password</>
            )}
          </button>
        </form>
      </div>
    </div>
  );
}

/* ─── Orders Tab ──────────────────────────────────────────── */
function OrdersTab({ orders }: { orders: Order[] }) {
  const router = useRouter();
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [copiedField, setCopiedField] = useState("");

  const statusConfig: Record<string, { label: string; icon: typeof Clock; color: string; bg: string; border: string; dot: string }> = {
    pending: { label: "Pending", icon: Clock, color: "text-amber-600", bg: "bg-amber-50", border: "border-amber-200", dot: "bg-amber-400" },
    settled: { label: "Berhasil", icon: CheckCircle, color: "text-emerald-600", bg: "bg-emerald-50", border: "border-emerald-200", dot: "bg-emerald-400" },
    failed: { label: "Gagal", icon: XCircle, color: "text-red-500", bg: "bg-red-50", border: "border-red-200", dot: "bg-red-400" },
    cancelled: { label: "Dibatalkan", icon: Ban, color: "text-gray-500", bg: "bg-gray-50", border: "border-gray-200", dot: "bg-gray-400" },
  };

  const handleCopy = (text: string, field: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(field);
    toast.success("Disalin!");
    setTimeout(() => setCopiedField(""), 2000);
  };

  const parseContent = (raw: string): { label: string; value: string }[] => {
    try {
      const parsed = JSON.parse(raw);
      if (typeof parsed === "object" && parsed !== null) {
        return Object.entries(parsed).map(([key, val]) => ({
          label: key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, " "),
          value: String(val),
        }));
      }
    } catch { /* not JSON */ }
    const lines = raw.split("\n").filter(Boolean);
    return lines.map((line) => {
      const idx = line.indexOf(":");
      if (idx > 0) return { label: line.slice(0, idx).trim(), value: line.slice(idx + 1).trim() };
      return { label: "Info", value: line.trim() };
    });
  };

  if (orders.length === 0) {
    return (
      <div className="bg-white rounded-[24px] p-8 shadow-sm border border-gray-100 text-center">
        <div className="w-20 h-20 mx-auto bg-[var(--theme-bg-soft,#FDF2F8)] rounded-full flex items-center justify-center mb-4">
          <Package size={36} className="text-[var(--theme-primary,#F472B6)]" />
        </div>
        <h2 className="text-lg font-bold text-gray-800 mb-2">Belum Ada Pesanan</h2>
        <p className="text-sm text-gray-500 mb-4">Pesanan kamu akan muncul di sini setelah melakukan pembelian.</p>
        <a href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--theme-primary,#F472B6)] hover:text-[var(--theme-hover,#DB2777)] transition-colors">
          🛍️ Mulai Belanja
        </a>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-[24px] p-6 shadow-sm border border-gray-100">
      <h2 className="text-lg font-bold text-gray-800 mb-1">Riwayat Pesanan</h2>
      <p className="text-sm text-gray-500 mb-4">{orders.length} pesanan</p>
      <div className="flex flex-col gap-3">
        {orders.map((order) => {
          const sc = statusConfig[order.status] || statusConfig.pending;
          const Icon = sc.icon;
          const date = new Date(order.created_at);
          const isPending = order.status === "pending";
          const isSettled = order.status === "settled";
          const isExpanded = expandedId === order.id;

          return (
            <div key={order.id} className="flex flex-col">
              <button
                onClick={() => {
                  if (isPending) {
                    router.push(`/checkout/${order.id}`);
                  } else if (isSettled && order.inventory_content) {
                    setExpandedId(isExpanded ? null : order.id);
                  }
                }}
                className={`group flex items-center justify-between p-4 rounded-2xl border ${sc.border} ${sc.bg} transition-all w-full text-left ${
                  (isPending || (isSettled && order.inventory_content)) ? "cursor-pointer hover:shadow-sm" : "cursor-default"
                } ${isExpanded ? "rounded-b-none" : ""}`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className={`w-10 h-10 rounded-full flex items-center justify-center ${sc.bg} shrink-0`}>
                    <Icon size={20} className={sc.color} />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-800 truncate">{order.product_name || `Order #${order.id}`}</p>
                    <p className="text-xs text-gray-500">{date.toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0 ml-3">
                  <div className="text-right">
                    <p className="text-sm font-bold text-gray-800">Rp{order.amount.toLocaleString("id-ID")}</p>
                    <span className={`inline-flex items-center gap-1 text-xs font-semibold ${sc.color}`}>
                      <span className={`w-1.5 h-1.5 rounded-full ${sc.dot}`} />
                      {sc.label}
                    </span>
                  </div>
                  {(isPending || (isSettled && order.inventory_content)) && (
                    <div className="hidden sm:flex items-center gap-1 bg-white px-3 py-1.5 rounded-xl border border-gray-100 shadow-sm group-hover:border-primary/20 transition-colors">
                      <span className={`text-xs font-bold ${isPending ? "text-primary" : "text-gray-600"}`}>
                        {isPending ? "Lanjutkan Pembayaran" : isExpanded ? "Tutup Detail" : "Lihat Detail"}
                      </span>
                      <ChevronRight size={16} className={`${isPending ? "text-primary" : "text-gray-400"} transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                    </div>
                  )}
                  {(isPending || (isSettled && order.inventory_content)) && (
                    <div className="sm:hidden flex items-center">
                      <ChevronRight size={18} className={`text-gray-400 transition-transform ${isExpanded ? "rotate-90" : ""}`} />
                    </div>
                  )}
                </div>
              </button>

              {/* Expanded: show product details for settled orders */}
              {isExpanded && isSettled && order.inventory_content && (
                <div className="bg-emerald-50/50 border border-t-0 border-emerald-200 rounded-b-2xl p-4">
                  <div className="flex items-center gap-2 mb-3">
                    <ShieldCheck size={14} className="text-emerald-600" />
                    <span className="text-xs font-bold text-emerald-700">Detail Produk</span>
                  </div>
                  <div className="flex flex-col gap-2">
                    {parseContent(order.inventory_content).map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between bg-white rounded-xl px-3 py-2.5 border border-gray-100">
                        <span className="text-xs font-medium text-gray-500">{item.label}</span>
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-bold text-gray-800 font-mono select-all">{item.value}</span>
                          <button
                            onClick={(e) => { e.stopPropagation(); handleCopy(item.value, `${order.id}-${idx}`); }}
                            className="shrink-0 p-1 rounded-md hover:bg-emerald-100 transition-colors"
                          >
                            {copiedField === `${order.id}-${idx}` ? (
                              <CheckCircle size={12} className="text-emerald-500" />
                            ) : (
                              <Copy size={12} className="text-gray-400" />
                            )}
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
