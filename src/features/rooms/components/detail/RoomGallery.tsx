"use client";

import { useRef, useState } from "react";
import { Icon, IconButton } from "@/components/ui";

type Props = {
  images: string[];
  alt: string;
};

/** 공간 사진. 모든 사진을 같은 큰 크기로 옆으로 넘겨 본다 */
export function RoomGallery({ images, alt }: Props) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState(0);

  if (images.length === 0) {
    return (
      <div className="bg-surface text-sub flex aspect-[16/10] items-center justify-center rounded-2xl">
        <Icon name="building" size={48} />
      </div>
    );
  }

  function go(next: number) {
    const track = trackRef.current;
    if (!track) return;
    const clamped = Math.max(0, Math.min(images.length - 1, next));
    track.scrollTo({ left: clamped * track.clientWidth, behavior: "smooth" });
  }

  return (
    <div className="relative" aria-roledescription="carousel" aria-label={`${alt} 사진`}>
      <div
        ref={trackRef}
        onScroll={(e) => {
          const el = e.currentTarget;
          setIndex(Math.round(el.scrollLeft / el.clientWidth));
        }}
        className="flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto rounded-2xl [&::-webkit-scrollbar]:hidden"
      >
        {images.map((src, i) => (
          <div
            key={`${src}-${i}`}
            className="bg-surface aspect-[16/10] w-full shrink-0 snap-center"
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${images.length}`}
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- 이미지 도메인이 정해지면 next/image로 교체 */}
            <img
              src={src}
              alt={`${alt} 사진 ${i + 1}`}
              className="size-full object-cover"
              loading={i === 0 ? "eager" : "lazy"}
            />
          </div>
        ))}
      </div>

      {images.length > 1 && (
        <>
          <IconButton
            icon="chevronRight"
            label="이전 사진"
            onClick={() => go(index - 1)}
            disabled={index === 0}
            className="bg-bg/90 absolute top-1/2 left-3 hidden -translate-y-1/2 rotate-180 shadow-sm disabled:opacity-0 sm:inline-flex"
          />
          <IconButton
            icon="chevronRight"
            label="다음 사진"
            onClick={() => go(index + 1)}
            disabled={index === images.length - 1}
            className="bg-bg/90 absolute top-1/2 right-3 hidden -translate-y-1/2 shadow-sm disabled:opacity-0 sm:inline-flex"
          />
          <span className="bg-bg/90 absolute right-3 bottom-3 rounded-full px-2.5 py-1 text-xs font-semibold tabular-nums">
            {index + 1} / {images.length}
          </span>
        </>
      )}
    </div>
  );
}
