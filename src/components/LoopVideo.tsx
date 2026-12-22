"use client";

import { useT } from "@/lib/i18n";

import { useRef, useState } from "react";

/** Muted looping clip with a visible pause control (WCAG 2.2.2). Starts paused under reduced motion. */
export default function LoopVideo({ src, poster, label, className }: { src: string; poster: string; label: string; className?: string }) {
  const t = useT();
  const ref = useRef<HTMLVideoElement>(null);
  const [playing, setPlaying] = useState(true);
  const toggle = () => {
    const v = ref.current!;
    if (v.paused) v.play().catch(() => {}); // interrupted by a pause
    else v.pause();
  };
  return (
    <div className={`relative ${className ?? ""}`}>
      <video
        ref={ref}
        src={src}
        poster={poster}
        muted
        loop
        playsInline
        autoPlay
        aria-label={label}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onLoadedMetadata={(e) => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) e.currentTarget.pause();
        }}
        className="h-full w-full object-cover"
      />
      <button type="button" onClick={toggle} className="btn absolute bottom-3 left-3 !px-4 !py-2 text-[length:var(--step-small)]">
        {playing ? t("Pausar vídeo", "Pause video") : t("Ver vídeo", "Play video")}
      </button>
    </div>
  );
}
