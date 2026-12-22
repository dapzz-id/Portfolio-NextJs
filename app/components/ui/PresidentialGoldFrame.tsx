import Image from "next/image";

interface PresidentialGoldFrameProps {
  fullName: string;
  headline: string;
  avatarUrl: string;
}

export default function PresidentialGoldFrame({
  fullName,
  headline,
  avatarUrl,
}: PresidentialGoldFrameProps) {
  const shortRole = headline.split(/[•|&]/)[0]?.trim() || headline;

  return (
    <div className="relative w-36 sm:w-44 select-none p-[11px] sm:p-[13px] rounded-[2px] shadow-[0_16px_30px_-8px_rgba(15,23,42,0.45),0_5px_12px_-3px_rgba(120,82,10,0.38)]">
      {/* 3D Mitered Carved Antique-Gold Molding */}
      <svg
        aria-hidden="true"
        viewBox="0 0 200 260"
        preserveAspectRatio="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <defs>
          {/* Top rail: top-lit ridge -> carved channel -> raised inner gold lip */}
          <linearGradient id="pf-gold-top" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#7A520A" />
            <stop offset="16%" stopColor="#F5D77F" />
            <stop offset="32%" stopColor="#FFF4B8" />
            <stop offset="52%" stopColor="#D49B27" />
            <stop offset="70%" stopColor="#9A6B10" />
            <stop offset="86%" stopColor="#FFE89E" />
            <stop offset="100%" stopColor="#6E4707" />
          </linearGradient>

          {/* Bottom rail: deeper shadow profile */}
          <linearGradient id="pf-gold-bottom" x1="0" y1="1" x2="0" y2="0">
            <stop offset="0%" stopColor="#5C3B05" />
            <stop offset="18%" stopColor="#B88116" />
            <stop offset="36%" stopColor="#E6BD53" />
            <stop offset="56%" stopColor="#9C6A0C" />
            <stop offset="76%" stopColor="#6E4806" />
            <stop offset="90%" stopColor="#D9A834" />
            <stop offset="100%" stopColor="#543504" />
          </linearGradient>

          {/* Left rail: warm sunlit side */}
          <linearGradient id="pf-gold-left" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stopColor="#7A520A" />
            <stop offset="18%" stopColor="#F0CB68" />
            <stop offset="34%" stopColor="#FFF0AD" />
            <stop offset="54%" stopColor="#C98F1E" />
            <stop offset="72%" stopColor="#8F610C" />
            <stop offset="88%" stopColor="#F6D983" />
            <stop offset="100%" stopColor="#664106" />
          </linearGradient>

          {/* Right rail: shaded antique bronze-gold */}
          <linearGradient id="pf-gold-right" x1="1" y1="0" x2="0" y2="0">
            <stop offset="0%" stopColor="#5E3D05" />
            <stop offset="18%" stopColor="#C48B1B" />
            <stop offset="36%" stopColor="#F2CE6D" />
            <stop offset="56%" stopColor="#A67210" />
            <stop offset="74%" stopColor="#734B07" />
            <stop offset="88%" stopColor="#E2B340" />
            <stop offset="100%" stopColor="#583704" />
          </linearGradient>

          {/* Delicate embossed scrollwork / filigree carving pattern */}
          <pattern
            id="presidential-carving"
            width="12"
            height="12"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M1 6 Q3 2 6 6 T11 6"
              fill="none"
              stroke="rgba(255,248,200,0.38)"
              strokeWidth="0.9"
            />
            <path
              d="M1 7.2 Q3 10.2 6 7.2 T11 7.2"
              fill="none"
              stroke="rgba(92,58,4,0.32)"
              strokeWidth="0.8"
            />
            <circle cx="6" cy="3.2" r="0.7" fill="rgba(255,248,200,0.42)" />
            <circle cx="6" cy="9.2" r="0.6" fill="rgba(92,58,4,0.3)" />
          </pattern>
        </defs>

        {/* 4 Mitered 45° Trapezoidal Gold Planks */}
        <polygon points="0,0 200,0 185,15 15,15" fill="url(#pf-gold-top)" />
        <polygon points="200,0 200,260 185,245 185,15" fill="url(#pf-gold-right)" />
        <polygon points="200,260 0,260 15,245 185,245" fill="url(#pf-gold-bottom)" />
        <polygon points="0,260 0,0 15,15 15,245" fill="url(#pf-gold-left)" />

        {/* Carved filigree overlay along the central molding channel */}
        <path
          d="M4,4 H196 V256 H4 Z M11,11 V249 H189 V11 Z"
          fill="url(#presidential-carving)"
          fillRule="evenodd"
        />

        {/* Subtle crisp outer ridge highlight */}
        <rect
          x="0.5"
          y="0.5"
          width="199"
          height="259"
          fill="none"
          stroke="rgba(255,244,184,0.45)"
          strokeWidth="0.8"
        />

        {/* Inner bronze bevel border */}
        <rect
          x="14.5"
          y="14.5"
          width="171"
          height="231"
          fill="none"
          stroke="#6B4607"
          strokeWidth="1"
        />

        {/* 45° Corner Miter Seam Lines */}
        <line x1="0" y1="0" x2="15" y2="15" stroke="rgba(78,48,4,0.55)" strokeWidth="0.9" />
        <line x1="200" y1="0" x2="185" y2="15" stroke="rgba(78,48,4,0.55)" strokeWidth="0.9" />
        <line x1="200" y1="260" x2="185" y2="245" stroke="rgba(78,48,4,0.55)" strokeWidth="0.9" />
        <line x1="0" y1="260" x2="15" y2="245" stroke="rgba(78,48,4,0.55)" strokeWidth="0.9" />
      </svg>

      {/* Inner Ivory/White Passe-Partout Mat Board */}
      <div className="relative z-10 bg-[#FAF7F0] p-[6px] pb-2 sm:p-[7px] sm:pb-2.5 shadow-[inset_0_1px_4px_rgba(0,0,0,0.28)]">
        {/* Clean Rectangular Portrait Aperture (no border around photo) */}
        <div className="relative w-full aspect-[4/5] overflow-hidden bg-slate-200">
          <Image
            src={avatarUrl}
            alt={fullName}
            fill
            sizes="(max-width: 640px) 144px, 176px"
            priority
            unoptimized={avatarUrl.startsWith("https://")}
            className="object-cover object-top"
          />
        </div>

        {/* Classic Presidential Italic Serif Inscription */}
        <div className="mt-1.5 px-0.5 text-center">
          <p className="font-serif italic font-bold text-[8.5px] sm:text-[10px] leading-tight text-slate-800 truncate">
            {fullName}
          </p>
          <p className="font-serif italic text-[7px] sm:text-[8px] leading-tight text-slate-600 truncate">
            {shortRole}
          </p>
        </div>
      </div>

      {/* Subtle Picture Glass Reflection Sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-[11px] sm:inset-[13px] z-20 bg-linear-to-tr from-transparent via-white/10 to-white/24"
      />
    </div>
  );
}
