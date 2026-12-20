import React from 'react';
import { NALA_PHOTO_URL } from '../studio/types';
import { NalaProduct, VALEA_PHOTO_URL } from '../data/nalaCatalog';
import { normalizeImageUrl } from '../lib/githubSync';
import igneusProductImg from '../assets/images/nala_chapter_midnight_1797764292904.jpg';

interface ProductVisualProps {
  visualType: NalaProduct['visualType'];
  alt: string;
  customImageUrl?: string;
  imageUrl?: string;
}

export function ProductVisual({
  visualType,
  alt,
  customImageUrl,
  imageUrl,
}: ProductVisualProps) {
  const resolvedUrl = normalizeImageUrl(customImageUrl || imageUrl);
  if (resolvedUrl) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#060C1B]">
        <img
          src={resolvedUrl}
          alt={alt}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.05]"
        />
      </div>
    );
  }

  if (visualType === 'valea-bottle') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#060C1B]">
        <img
          src={VALEA_PHOTO_URL}
          alt={alt}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-[56%_48%] transition-transform duration-300 group-hover:scale-[1.05]"
        />
      </div>
    );
  }

  if (visualType === 'igneus-bottle') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#060C1B]">
        <img
          src={igneusProductImg}
          alt={alt}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.06]"
        />
      </div>
    );
  }

  if (visualType === 'gift-box') {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#0A1328]">
        <img
          src={NALA_PHOTO_URL}
          alt={alt}
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover object-[50%_58%] transition-transform duration-300 group-hover:scale-[1.04]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#050B18]/60 via-transparent to-[#050B18]/15"
        />
      </div>
    );
  }

  return (
    <div className="relative flex h-full w-full items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_68%,rgba(30,45,88,0.65),#060C1B_72%)] p-8">
      <svg
        viewBox="0 0 220 220"
        className="h-[86%] w-[86%] transition-transform duration-300 group-hover:-translate-y-1"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        role="img"
        aria-label={alt}
      >
        {visualType === 'dossari-jar' && (
          <>
            <ellipse cx="110" cy="186" rx="56" ry="10" fill="rgba(0,0,0,0.45)" />
            <rect x="64" y="62" width="92" height="118" fill="#0B1633" stroke="#94A3B8" strokeOpacity="0.45" strokeWidth="1.2" />
            <rect x="60" y="42" width="100" height="20" fill="#070B14" stroke="#DFC58B" strokeOpacity="0.65" strokeWidth="1.2" />
            <rect x="74" y="92" width="72" height="58" fill="#050B18" stroke="#DFC58B" strokeOpacity="0.45" strokeWidth="1" />
            <circle cx="96" cy="164" r="7" fill="#3B2A1E" stroke="#DFC58B" strokeOpacity="0.3" />
            <circle cx="112" cy="168" r="8" fill="#2A1E15" stroke="#DFC58B" strokeOpacity="0.3" />
            <circle cx="128" cy="163" r="6.5" fill="#463322" stroke="#DFC58B" strokeOpacity="0.3" />
            <text x="110" y="128" textAnchor="middle" fill="#F5F0E6" fontSize="22" fontFamily="'Noto Naskh Arabic', Georgia, serif">
              نالا
            </text>
          </>
        )}

        {visualType === 'mastic-gems' && (
          <>
            <ellipse cx="110" cy="182" rx="64" ry="10" fill="rgba(0,0,0,0.45)" />
            <rect x="52" y="88" width="116" height="86" fill="#0D1936" fillOpacity="0.72" stroke="#CBD5E1" strokeOpacity="0.55" strokeWidth="1.2" />
            <rect x="52" y="76" width="116" height="12" fill="#1C2B54" stroke="#E2E8F0" strokeOpacity="0.55" strokeWidth="1" />
            <polygon points="84,148 96,124 114,132 104,158" fill="#E8D8FA" fillOpacity="0.82" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="0.8" />
            <polygon points="116,154 128,128 148,136 138,160" fill="#DFC58B" fillOpacity="0.85" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="0.8" />
            <polygon points="74,160 88,144 102,158 84,168" fill="#F5F0E6" fillOpacity="0.8" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="0.8" />
            <polygon points="104,120 116,102 132,110 120,128" fill="#CBD5E1" fillOpacity="0.8" stroke="#FFFFFF" strokeOpacity="0.7" strokeWidth="0.8" />
          </>
        )}

        {visualType === 'ceramic-burner' && (
          <>
            <ellipse cx="110" cy="186" rx="54" ry="9" fill="rgba(0,0,0,0.5)" />
            <polygon points="72,68 148,68 134,112 86,112" fill="#E9E5DC" stroke="#FFFFFF" strokeOpacity="0.4" strokeWidth="1" />
            <polygon points="84,74 136,74 126,96 94,96" fill="#0A1328" stroke="#DFC58B" strokeOpacity="0.7" strokeWidth="1" />
            <polygon points="86,112 134,112 150,180 70,180" fill="#101D40" stroke="#94A3B8" strokeOpacity="0.45" strokeWidth="1.2" />
            <line x1="78" y1="142" x2="142" y2="142" stroke="#DFC58B" strokeOpacity="0.55" strokeWidth="1.2" />
            <path d="M108 62 C102 48, 118 44, 110 28" stroke="#E2E8F0" strokeOpacity="0.48" strokeWidth="1.4" />
            <path d="M116 64 C122 52, 108 42, 118 32" stroke="#DFC58B" strokeOpacity="0.35" strokeWidth="1" />
          </>
        )}

        {visualType === 'resin-shavings' && (
          <>
            <ellipse cx="110" cy="186" rx="56" ry="10" fill="rgba(0,0,0,0.45)" />
            <rect x="66" y="72" width="88" height="108" fill="#161214" stroke="#DFC58B" strokeOpacity="0.5" strokeWidth="1.2" />
            <rect x="62" y="54" width="96" height="18" fill="#080C17" stroke="#CBD5E1" strokeOpacity="0.5" strokeWidth="1.2" />
            <path d="M70 150 L96 138 L122 146 L150 134 L150 176 L70 176 Z" fill="#3B291E" />
            <path d="M76 156 L104 146 L132 152 L148 142" stroke="#DFC58B" strokeOpacity="0.45" strokeWidth="1.2" />
            <rect x="78" y="92" width="64" height="44" fill="#050B18" stroke="#DFC58B" strokeOpacity="0.4" strokeWidth="1" />
            <text x="110" y="120" textAnchor="middle" fill="#F5F0E6" fontSize="18" fontFamily="'Noto Naskh Arabic', Georgia, serif">
              بخور
            </text>
          </>
        )}
      </svg>
    </div>
  );
}
