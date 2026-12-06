"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const LazyLanyardCard = dynamic(() => import("./LanyardCard"), {
  ssr: false,
  loading: () => (
    <div className="w-78 h-104 mt-28 rounded-[1.85rem] bg-slate-200/50 dark:bg-slate-800/40" />
  ),
});

interface DesktopLanyardSlotProps {
  fullName: string;
  avatarUrl: string;
  location: string;
}

export default function DesktopLanyardSlot(props: DesktopLanyardSlotProps) {
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 1024px)");
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Pre-reserve exact desktop box via CSS on SSR to guarantee CLS = 0.000 while keeping 0 KB JS on mobile
  return (
    <div className="hidden lg:flex w-96 min-h-140 shrink-0 items-start justify-center">
      {isDesktop ? (
        <LazyLanyardCard {...props} />
      ) : (
        <div className="w-78 h-104 mt-28 rounded-[1.85rem] bg-slate-200/40 dark:bg-slate-800/30" />
      )}
    </div>
  );
}
