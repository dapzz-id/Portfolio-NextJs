"use client";

import { useState } from "react";

interface HeroBioTextProps {
  fullName: string;
  bio: string;
}

export default function HeroBioText({ fullName, bio }: HeroBioTextProps) {
  const [expanded, setExpanded] = useState(false);
  const canCollapse = bio.length > 150;

  return (
    <div className="mb-3.5 sm:mb-4 max-w-2xl mx-auto lg:mx-0">
      <p
        className={`text-sm sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed font-medium ${
          canCollapse && !expanded ? "max-sm:line-clamp-3" : ""
        }`}
      >
        Halo, saya <strong className="text-slate-900 dark:text-white">{fullName}</strong>. {bio}
      </p>
      {canCollapse && (
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          aria-expanded={expanded}
          className="sm:hidden mt-1.5 inline-flex items-center text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
        >
          {expanded ? "Ringkas" : "Selengkapnya"}
        </button>
      )}
    </div>
  );
}
