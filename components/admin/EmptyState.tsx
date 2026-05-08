"use client";

import { motion } from "framer-motion";

interface EmptyStateProps {
  emoji?: string;
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
}

export function EmptyState({
  emoji = "🌸",
  title,
  description,
  actionLabel,
  onAction,
}: EmptyStateProps) {
  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
      className="flex flex-col items-center justify-center py-16 px-6 text-center"
    >
      {/* Emoji illustration */}
      <div className="relative mb-4">
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-pink-50 to-pink-100 flex items-center justify-center shadow-inner">
          <span className="text-4xl" role="img" aria-label={title}>
            {emoji}
          </span>
        </div>
        {/* Decorative dots */}
        <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-pink-200 opacity-70" />
        <span className="absolute -bottom-1 -left-2 w-2 h-2 rounded-full bg-pink-300 opacity-50" />
      </div>

      <p className="text-gray-700 font-bold text-base mt-1">{title}</p>

      {description && (
        <p className="text-gray-400 text-sm mt-1 max-w-xs leading-relaxed">
          {description}
        </p>
      )}

      {actionLabel && onAction && (
        <button
          onClick={onAction}
          className="mt-5 inline-flex items-center gap-2 bg-gradient-to-r from-pink-400 to-pink-500 hover:from-pink-500 hover:to-pink-600 text-white text-sm font-bold px-5 py-2.5 rounded-xl shadow-[0_4px_14px_rgba(244,114,182,0.3)] transition-all hover:scale-105 active:scale-95"
        >
          {actionLabel}
        </button>
      )}
    </motion.div>
  );
}
