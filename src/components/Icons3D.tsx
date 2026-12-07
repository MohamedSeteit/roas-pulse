import React from 'react';
import type { LucideIcon } from 'lucide-react';

export type Gradient3DVariant =
  | 'indigo'
  | 'emerald'
  | 'violet'
  | 'cyan'
  | 'amber'
  | 'rose';

const VARIANT_STYLES: Record<
  Gradient3DVariant,
  {
    bg: string;
    bevel: string;
    glow: string;
    ring: string;
  }
> = {
  indigo: {
    bg: 'from-indigo-500 via-blue-600 to-violet-700',
    bevel: 'shadow-[0_6px_0_#312e81,0_12px_22px_-4px_rgba(79,70,229,0.55)]',
    glow: 'from-white/45 via-white/10 to-transparent',
    ring: 'border-indigo-300/40',
  },
  emerald: {
    bg: 'from-emerald-400 via-teal-500 to-emerald-700',
    bevel: 'shadow-[0_6px_0_#064e3b,0_12px_22px_-4px_rgba(16,185,129,0.5)]',
    glow: 'from-white/45 via-white/10 to-transparent',
    ring: 'border-emerald-200/45',
  },
  violet: {
    bg: 'from-fuchsia-500 via-purple-600 to-indigo-800',
    bevel: 'shadow-[0_6px_0_#3b0764,0_12px_22px_-4px_rgba(147,51,234,0.55)]',
    glow: 'from-white/45 via-white/10 to-transparent',
    ring: 'border-purple-200/45',
  },
  cyan: {
    bg: 'from-cyan-400 via-sky-500 to-indigo-700',
    bevel: 'shadow-[0_6px_0_#0c4a6e,0_12px_22px_-4px_rgba(6,182,212,0.5)]',
    glow: 'from-white/45 via-white/10 to-transparent',
    ring: 'border-cyan-200/45',
  },
  amber: {
    bg: 'from-amber-400 via-orange-500 to-rose-600',
    bevel: 'shadow-[0_6px_0_#78350f,0_12px_22px_-4px_rgba(245,158,11,0.5)]',
    glow: 'from-white/45 via-white/10 to-transparent',
    ring: 'border-amber-200/45',
  },
  rose: {
    bg: 'from-rose-400 via-pink-600 to-purple-800',
    bevel: 'shadow-[0_6px_0_#881337,0_12px_22px_-4px_rgba(244,63,94,0.5)]',
    glow: 'from-white/45 via-white/10 to-transparent',
    ring: 'border-rose-200/45',
  },
};

interface Icon3DProps {
  icon: LucideIcon;
  variant?: Gradient3DVariant;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * 3D Extruded Gradient Badge Icon with glassmorphic specular reflection.
 */
export const Icon3D: React.FC<Icon3DProps> = ({
  icon: Icon,
  variant = 'indigo',
  size = 'md',
  className = '',
}) => {
  const style = VARIANT_STYLES[variant];
  const sizeClasses =
    size === 'sm'
      ? 'w-8 h-8 rounded-xl'
      : size === 'lg'
      ? 'w-12 h-12 rounded-2xl'
      : 'w-10 h-10 rounded-xl';
  const iconSize =
    size === 'sm' ? 'w-4 h-4' : size === 'lg' ? 'w-6 h-6' : 'w-5 h-5';

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 bg-gradient-to-br ${style.bg} ${style.bevel} border ${style.ring} text-white select-none transform-gpu transition-transform duration-200 hover:-translate-y-0.5 ${sizeClasses} ${className}`}
    >
      {/* Top-left glossy highlight */}
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-0 rounded-[inherit] bg-gradient-to-br ${style.glow}`}
      />
      {/* Inner bottom rim */}
      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-[1px] rounded-[inherit] border-b border-black/25"
      />
      <Icon className={`${iconSize} relative z-10 drop-shadow-[0_2px_3px_rgba(0,0,0,0.4)]`} />
    </div>
  );
};

/**
 * 3D Isometric Brand Logo SVG for ROAS Pulse (Header, Modals, PDF White-Label).
 */
export const BrandLogo3D: React.FC<{ size?: number; className?: string }> = ({
  size = 42,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 drop-shadow-[0_10px_18px_rgba(79,70,229,0.45)] ${className}`}
      aria-label="ROAS Pulse 3D Logo"
    >
      <defs>
        <linearGradient id="rp_base_grad" x1="12" y1="8" x2="108" y2="112" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#1E1B4B" />
          <stop offset="50%" stopColor="#312E81" />
          <stop offset="100%" stopColor="#064E3B" />
        </linearGradient>
        <linearGradient id="rp_rim_grad" x1="10" y1="10" x2="110" y2="110" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#818CF8" />
          <stop offset="50%" stopColor="#C084FC" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id="rp_bar_1" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#60A5FA" />
          <stop offset="100%" stopColor="#3730A3" />
        </linearGradient>
        <linearGradient id="rp_bar_2" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#A78BFA" />
          <stop offset="100%" stopColor="#5B21B6" />
        </linearGradient>
        <linearGradient id="rp_bar_3" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#34D399" />
          <stop offset="100%" stopColor="#047857" />
        </linearGradient>
        <linearGradient id="rp_pulse_line" x1="22" y1="68" x2="98" y2="28" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#38BDF8" />
          <stop offset="50%" stopColor="#E879F9" />
          <stop offset="100%" stopColor="#34D399" />
        </linearGradient>
        <linearGradient id="rp_glass_sheen" x1="14" y1="10" x2="88" y2="74" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0" />
        </linearGradient>
      </defs>

      {/* 3D Extruded Bottom Shadow Layer */}
      <rect x="12" y="16" width="96" height="96" rx="26" fill="#0F172A" />

      {/* Main 3D Rounded Tile */}
      <rect
        x="12"
        y="10"
        width="96"
        height="96"
        rx="26"
        fill="url(#rp_base_grad)"
        stroke="url(#rp_rim_grad)"
        strokeWidth="3"
      />

      {/* 3D Extruded Analytics Bars */}
      <rect x="28" y="68" width="14" height="24" rx="4" fill="url(#rp_bar_1)" />
      <rect x="52" y="54" width="14" height="38" rx="4" fill="url(#rp_bar_2)" />
      <rect x="76" y="38" width="14" height="54" rx="4" fill="url(#rp_bar_3)" />

      {/* Glowing Pulse + Growth Arrow */}
      <path
        d="M24 62H38L46 44L56 70L68 42L92 26"
        stroke="url(#rp_pulse_line)"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M80 24H94V38"
        stroke="#34D399"
        strokeWidth="5.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {/* Top Glassmorphic Specular Sheen */}
      <path
        d="M14 34C14 21.85 23.85 12 36 12H84C91.5 12 98 15.8 102 21.5C82 36 46 44 14 46V34Z"
        fill="url(#rp_glass_sheen)"
      />
    </svg>
  );
};
