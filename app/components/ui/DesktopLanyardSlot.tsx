"use client";

import { useEffect, useState } from "react";
import dynamic from "next/dynamic";

const LazyLanyardCard = dynamic(() => import("./LanyardCard"), {
  ssr: false,
  loading: () => (
    <div className="hidden lg:flex w-96 h-124 items-center justify-center">
      <div className="w-78 h-96 rounded-[1.85rem] bg-slate-200/60 dark:bg-slate-800/40 animate-pulse" />
    </div>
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

  if (!isDesktop) {
    return null;
  }

  return <LazyLanyardCard {...props} />;
}
