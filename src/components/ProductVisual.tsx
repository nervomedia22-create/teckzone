import { useState } from 'react';
import type { ArtworkKey } from '../types.ts';
import { isSafeImageUrl } from '../lib/i18n.ts';

interface ProductVisualProps {
  imageUrl?: string | null;
  artworkKey: ArtworkKey;
  alt: string;
  brand?: string;
  className?: string;
}

function HardwareArtwork({ artworkKey }: { artworkKey: ArtworkKey }) {
  switch (artworkKey) {
    case 'smartphone':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="phoneBody" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#27272A" />
              <stop offset="100%" stopColor="#09090B" />
            </linearGradient>
            <linearGradient id="phoneScreen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#18181B" />
              <stop offset="55%" stopColor="#27272A" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.45" />
            </linearGradient>
          </defs>
          <ellipse cx="160" cy="212" rx="76" ry="10" fill="#18181B" opacity="0.1" />
          {/* Back titanium phone */}
          <rect x="98" y="34" width="84" height="168" rx="16" fill="#3F3F46" stroke="#71717A" strokeWidth="1.5" />
          <rect x="108" y="46" width="32" height="58" rx="10" fill="#27272A" />
          <circle cx="124" cy="60" r="8" fill="#09090B" stroke="#F59E0B" strokeWidth="1.2" />
          <circle cx="124" cy="80" r="8" fill="#09090B" stroke="#A1A1AA" strokeWidth="1" />
          <circle cx="148" cy="70" r="5" fill="#18181B" />
          {/* Front display phone */}
          <rect x="136" y="26" width="88" height="176" rx="17" fill="url(#phoneBody)" stroke="#A1A1AA" strokeWidth="2" />
          <rect x="142" y="33" width="76" height="162" rx="12" fill="url(#phoneScreen)" />
          <rect x="167" y="40" width="26" height="6" rx="3" fill="#09090B" />
          <circle cx="180" cy="112" r="24" fill="#F59E0B" opacity="0.18" />
          <path d="M158 148 L202 104" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" opacity="0.7" />
        </svg>
      );
    case 'laptop':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="lapLid" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#18181B" />
              <stop offset="100%" stopColor="#27272A" />
            </linearGradient>
            <linearGradient id="lapGlow" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#F59E0B" stopOpacity="0.65" />
              <stop offset="50%" stopColor="#27272A" />
              <stop offset="100%" stopColor="#09090B" />
            </linearGradient>
          </defs>
          <ellipse cx="160" cy="196" rx="118" ry="11" fill="#18181B" opacity="0.12" />
          <rect x="64" y="46" width="192" height="122" rx="10" fill="url(#lapLid)" stroke="#52525B" strokeWidth="2" />
          <rect x="72" y="54" width="176" height="106" rx="5" fill="url(#lapGlow)" />
          <circle cx="160" cy="50" r="1.8" fill="#71717A" />
          <path d="M40 168 L280 168 L272 184 C270 187 266 189 262 189 L58 189 C54 189 50 187 48 184 Z" fill="#D4D4D8" stroke="#A1A1AA" strokeWidth="1.5" />
          <rect x="136" y="168" width="48" height="4" rx="2" fill="#71717A" />
          <rect x="92" y="84" width="68" height="8" rx="4" fill="#FFFFFF" opacity="0.85" />
          <rect x="92" y="100" width="108" height="5" rx="2.5" fill="#F59E0B" opacity="0.8" />
          <rect x="92" y="112" width="84" height="5" rx="2.5" fill="#FFFFFF" opacity="0.3" />
        </svg>
      );
    case 'headphones':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="206" rx="78" ry="10" fill="#18181B" opacity="0.12" />
          <path d="M96 132 C96 68 224 68 224 132" fill="none" stroke="#18181B" strokeWidth="14" strokeLinecap="round" />
          <path d="M104 130 C104 78 216 78 216 130" fill="none" stroke="#3F3F46" strokeWidth="4" strokeLinecap="round" />
          {/* Hinges */}
          <rect x="89" y="118" width="12" height="22" rx="4" fill="#F59E0B" />
          <rect x="219" y="118" width="12" height="22" rx="4" fill="#F59E0B" />
          {/* Ear cups */}
          <rect x="76" y="130" width="38" height="62" rx="18" fill="#18181B" stroke="#52525B" strokeWidth="2" />
          <rect x="108" y="136" width="12" height="50" rx="6" fill="#3F3F46" />
          <rect x="206" y="130" width="38" height="62" rx="18" fill="#18181B" stroke="#52525B" strokeWidth="2" />
          <rect x="200" y="136" width="12" height="50" rx="6" fill="#3F3F46" />
          <circle cx="95" cy="161" r="8" fill="#27272A" stroke="#F59E0B" strokeWidth="1.2" />
          <circle cx="225" cy="161" r="8" fill="#27272A" stroke="#F59E0B" strokeWidth="1.2" />
        </svg>
      );
    case 'earbuds':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="202" rx="84" ry="10" fill="#18181B" opacity="0.1" />
          <rect x="92" y="76" width="136" height="108" rx="34" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="2.5" />
          <line x1="94" y1="116" x2="226" y2="116" stroke="#E4E4E7" strokeWidth="2" />
          <circle cx="160" cy="134" r="4" fill="#F59E0B" />
          {/* Buds resting in foreground */}
          <rect x="122" y="54" width="22" height="46" rx="11" fill="#F4F4F5" stroke="#A1A1AA" strokeWidth="1.5" />
          <circle cx="133" cy="68" r="7" fill="#18181B" />
          <rect x="176" y="54" width="22" height="46" rx="11" fill="#F4F4F5" stroke="#A1A1AA" strokeWidth="1.5" />
          <circle cx="187" cy="68" r="7" fill="#18181B" />
        </svg>
      );
    case 'gaming':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="208" rx="96" ry="10" fill="#18181B" opacity="0.12" />
          {/* Console tower */}
          <path d="M126 36 L194 30 L188 194 L132 194 Z" fill="#18181B" />
          <path d="M114 42 L134 36 L136 194 L120 194 Z" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
          <path d="M186 34 L206 42 L200 194 L184 194 Z" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="1.5" />
          <line x1="136" y1="48" x2="137" y2="180" stroke="#F59E0B" strokeWidth="2.5" />
          <line x1="184" y1="48" x2="183" y2="180" stroke="#F59E0B" strokeWidth="2.5" />
          {/* Controller */}
          <path d="M98 164 C98 150 116 146 130 152 L190 152 C204 146 222 150 222 164 L228 190 C228 198 214 202 206 194 L194 182 L126 182 L114 194 C106 202 92 198 92 190 Z" fill="#F4F4F5" stroke="#71717A" strokeWidth="2" />
          <circle cx="136" cy="168" r="7" fill="#18181B" />
          <circle cx="184" cy="168" r="7" fill="#18181B" />
          <circle cx="204" cy="162" r="3" fill="#F59E0B" />
        </svg>
      );
    case 'tv':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="oledScreen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#09090B" />
              <stop offset="60%" stopColor="#18181B" />
              <stop offset="100%" stopColor="#D97706" stopOpacity="0.65" />
            </linearGradient>
          </defs>
          <ellipse cx="160" cy="202" rx="94" ry="8" fill="#18181B" opacity="0.12" />
          <rect x="44" y="44" width="232" height="134" rx="6" fill="#09090B" stroke="#3F3F46" strokeWidth="2.5" />
          <rect x="49" y="49" width="222" height="124" rx="3" fill="url(#oledScreen)" />
          <circle cx="212" cy="106" r="38" fill="#F59E0B" opacity="0.22" />
          <rect x="148" y="178" width="24" height="16" fill="#52525B" />
          <rect x="112" y="192" width="96" height="6" rx="3" fill="#27272A" />
        </svg>
      );
    case 'smartwatch':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="212" rx="54" ry="8" fill="#18181B" opacity="0.12" />
          <rect x="136" y="26" width="48" height="186" rx="14" fill="#27272A" />
          <rect x="114" y="64" width="92" height="110" rx="24" fill="#D4D4D8" stroke="#71717A" strokeWidth="2.5" />
          <rect x="122" y="72" width="76" height="94" rx="18" fill="#09090B" />
          <rect x="206" y="96" width="8" height="22" rx="3" fill="#F59E0B" />
          <circle cx="160" cy="119" r="24" fill="none" stroke="#F59E0B" strokeWidth="4" strokeDasharray="110 40" />
          <circle cx="160" cy="119" r="15" fill="none" stroke="#3F3F46" strokeWidth="3" />
          <line x1="160" y1="119" x2="160" y2="104" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
          <line x1="160" y1="119" x2="173" y2="124" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
        </svg>
      );
    case 'camera':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="198" rx="96" ry="10" fill="#18181B" opacity="0.12" />
          <path d="M126 62 L144 48 L184 48 L198 62 Z" fill="#27272A" />
          <rect x="74" y="62" width="172" height="118" rx="14" fill="#18181B" stroke="#52525B" strokeWidth="2" />
          <rect x="86" y="54" width="26" height="8" rx="3" fill="#F59E0B" />
          <circle cx="168" cy="122" r="46" fill="#27272A" stroke="#71717A" strokeWidth="3" />
          <circle cx="168" cy="122" r="34" fill="#09090B" stroke="#F59E0B" strokeWidth="1.5" />
          <circle cx="168" cy="122" r="18" fill="#18181B" />
          <circle cx="158" cy="112" r="6" fill="#FFFFFF" opacity="0.22" />
          <circle cx="102" cy="84" r="5" fill="#F59E0B" />
        </svg>
      );
    case 'smarthome':
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <ellipse cx="160" cy="202" rx="92" ry="10" fill="#18181B" opacity="0.1" />
          {/* Mesh router cylinder pair */}
          <rect x="82" y="72" width="70" height="116" rx="18" fill="#FFFFFF" stroke="#D4D4D8" strokeWidth="2" />
          <ellipse cx="117" cy="76" rx="33" ry="9" fill="#F4F4F5" stroke="#D4D4D8" strokeWidth="1.5" />
          <rect x="111" y="164" width="12" height="4" rx="2" fill="#F59E0B" />
          <rect x="168" y="88" width="70" height="100" rx="18" fill="#18181B" stroke="#3F3F46" strokeWidth="2" />
          <ellipse cx="203" cy="92" rx="33" ry="9" fill="#27272A" stroke="#52525B" strokeWidth="1.5" />
          <rect x="197" y="166" width="12" height="4" rx="2" fill="#F59E0B" />
          <path d="M138 56 Q160 40 182 56" fill="none" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M148 66 Q160 56 172 66" fill="none" stroke="#F59E0B" strokeWidth="2" strokeLinecap="round" opacity="0.65" />
        </svg>
      );
    case 'tablet':
    default:
      return (
        <svg viewBox="0 0 320 240" className="w-full h-full" aria-hidden="true">
          <defs>
            <linearGradient id="tabScreen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#18181B" />
              <stop offset="100%" stopColor="#F59E0B" stopOpacity="0.4" />
            </linearGradient>
          </defs>
          <ellipse cx="160" cy="204" rx="102" ry="9" fill="#18181B" opacity="0.1" />
          <rect x="64" y="42" width="192" height="142" rx="14" fill="#18181B" stroke="#71717A" strokeWidth="2" />
          <rect x="72" y="50" width="176" height="126" rx="8" fill="url(#tabScreen)" />
          <line x1="94" y1="196" x2="226" y2="196" stroke="#18181B" strokeWidth="6" strokeLinecap="round" />
          <circle cx="228" cy="196" r="3" fill="#F59E0B" />
        </svg>
      );
  }
}

export function ProductVisual({
  imageUrl,
  artworkKey,
  alt,
  brand,
  className = '',
}: ProductVisualProps) {
  const [failed, setFailed] = useState(false);
  const canRenderPhoto = isSafeImageUrl(imageUrl) && !failed;

  return (
    <div
      className={`relative overflow-hidden bg-zinc-100 flex items-center justify-center ${className}`}
    >
      {canRenderPhoto ? (
        <img
          src={imageUrl!}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center p-4 bg-gradient-to-br from-zinc-50 via-zinc-100 to-amber-50/40 transition-transform duration-300 group-hover:scale-[1.03]">
          <HardwareArtwork artworkKey={artworkKey} />
          {brand && (
            <span className="sr-only">
              {brand} — {alt}
            </span>
          )}
        </div>
      )}
    </div>
  );
}

export function HeroEditorialVisual() {
  return (
    <div className="relative w-full h-full min-h-[280px] lg:min-h-[380px] rounded-2xl overflow-hidden bg-zinc-900 border border-zinc-800 flex items-center justify-center p-6">
      <div
        className="absolute inset-0 opacity-60"
        style={{
          background:
            'radial-gradient(circle at 75% 25%, rgba(245, 158, 11, 0.28), transparent 55%), radial-gradient(circle at 20% 80%, rgba(255, 255, 255, 0.08), transparent 50%)',
        }}
      />
      <svg
        viewBox="0 0 560 360"
        className="relative z-10 w-full h-full max-w-[520px]"
        aria-label="TECHZONE Flagship Hardware Showcase"
      >
        <defs>
          <linearGradient id="heroLaptop" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#27272A" />
            <stop offset="100%" stopColor="#09090B" />
          </linearGradient>
          <linearGradient id="heroAmber" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#F59E0B" />
            <stop offset="100%" stopColor="#D97706" />
          </linearGradient>
        </defs>
        {/* Architectural plinth */}
        <rect x="44" y="276" width="472" height="14" rx="7" fill="#27272A" />
        <rect x="74" y="290" width="412" height="6" rx="3" fill="#09090B" opacity="0.6" />

        {/* Ultrabook centerpiece */}
        <rect x="118" y="68" width="276" height="178" rx="14" fill="url(#heroLaptop)" stroke="#52525B" strokeWidth="2.5" />
        <rect x="128" y="78" width="256" height="158" rx="8" fill="#111113" />
        <path d="M128 236 L256 112 L384 236 Z" fill="url(#heroAmber)" opacity="0.22" />
        <circle cx="314" cy="134" r="34" fill="#F59E0B" opacity="0.28" />
        <rect x="150" y="106" width="96" height="10" rx="5" fill="#FAFAFA" opacity="0.9" />
        <rect x="150" y="126" width="138" height="6" rx="3" fill="#F59E0B" />
        <rect x="150" y="142" width="112" height="6" rx="3" fill="#71717A" />
        <path d="M84 246 L428 246 L416 270 C414 274 409 276 404 276 L108 276 C103 276 98 274 96 270 Z" fill="#D4D4D8" />
        <rect x="220" y="246" width="72" height="5" rx="2.5" fill="#71717A" />

        {/* Titanium Flagship Smartphone */}
        <rect x="366" y="114" width="102" height="162" rx="20" fill="#18181B" stroke="#F59E0B" strokeWidth="2.2" />
        <rect x="373" y="122" width="88" height="146" rx="14" fill="#09090B" />
        <rect x="401" y="130" width="32" height="6" rx="3" fill="#27272A" />
        <circle cx="417" cy="192" r="24" fill="url(#heroAmber)" opacity="0.32" />
        <path d="M394 226 L440 176" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />

        {/* Wireless Headphones Left */}
        <path d="M88 228 C88 164 166 164 166 228" fill="none" stroke="#FAFAFA" strokeWidth="9" strokeLinecap="round" />
        <rect x="74" y="220" width="26" height="48" rx="12" fill="#27272A" stroke="#F59E0B" strokeWidth="1.8" />
        <rect x="154" y="220" width="26" height="48" rx="12" fill="#27272A" stroke="#F59E0B" strokeWidth="1.8" />
      </svg>
    </div>
  );
}
