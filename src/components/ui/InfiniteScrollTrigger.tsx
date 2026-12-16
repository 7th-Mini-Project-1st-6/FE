"use client";

import { useEffect, useRef } from "react";

type Props = {
  onReach: () => void;
  disabled?: boolean;
  /** 화면 끝에 닿기 전 미리 불러올 거리 */
  rootMargin?: string;
};

/** 목록 끝에 두면 화면에 들어올 때 onReach를 부른다 */
export function InfiniteScrollTrigger({ onReach, disabled, rootMargin = "400px" }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const onReachRef = useRef(onReach);

  useEffect(() => {
    onReachRef.current = onReach;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el || disabled) return;
    const observer = new IntersectionObserver(
      (entries) => entries[0]?.isIntersecting && onReachRef.current(),
      { rootMargin },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [disabled, rootMargin]);

  return <div ref={ref} aria-hidden="true" className="h-px" />;
}
