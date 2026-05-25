"use client";

import Link from "next/link";
import { UserCircle } from "lucide-react";
import { useState, useEffect } from "react";

type HeaderProps = {
  storeName: string;
  userName?: string | null;
  isLoggedIn?: boolean;
};

export function Header({ storeName, userName, isLoggedIn }: HeaderProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="px-4 pt-4 pb-3 animate-fade-in flex items-center justify-between">
      <Link href="/">
        <h1 className="text-2xl font-extrabold text-primary tracking-tight">
          {storeName}
        </h1>
      </Link>

      {/* User identity / Login link */}
      <div className="flex items-center gap-2">
        {mounted && (
          isLoggedIn ? (
            <Link
              href="/dashboard"
              className="flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-[var(--theme-primary,#F472B6)] transition-colors bg-white/80 backdrop-blur-sm rounded-full px-3 py-1.5 border border-gray-100 hover:border-[var(--theme-primary,#F472B6)]/30 shadow-sm"
            >
              <div className="w-6 h-6 rounded-full bg-gradient-to-br from-[var(--theme-primary,#F472B6)] to-[var(--theme-hover,#DB2777)] flex items-center justify-center text-white text-xs font-bold">
                {userName ? userName.charAt(0).toUpperCase() : "U"}
              </div>
              <span className="max-w-[100px] truncate hidden sm:inline">
                {userName || "Dashboard"}
              </span>
            </Link>
          ) : (
            <Link
              href="/auth/login"
              className="flex items-center gap-1.5 text-sm font-semibold text-gray-500 hover:text-[var(--theme-primary,#F472B6)] transition-colors bg-white/80 backdrop-blur-sm rounded-full px-3 py-1.5 border border-gray-100 hover:border-[var(--theme-primary,#F472B6)]/30 shadow-sm"
            >
              <UserCircle size={18} />
              <span className="hidden sm:inline">Masuk</span>
            </Link>
          )
        )}
      </div>
    </header>
  );
}

