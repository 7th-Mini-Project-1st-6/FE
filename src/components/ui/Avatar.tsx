import { cn } from "@/lib/cn";
import { Icon } from "./Icon";

type AvatarProps = {
  src: string | null;
  /** 이미지 대체 텍스트 (보통 닉네임) */
  alt: string;
  size?: number;
  className?: string;
};

/** 프로필 이미지. 이미지가 없으면 기본 사람 아이콘 */
export function Avatar({ src, alt, size = 48, className }: AvatarProps) {
  return (
    <span
      className={cn(
        "bg-surface text-sub inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full",
        className,
      )}
      style={{ width: size, height: size }}
    >
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- 업로드 이미지(data URL)라 next/image를 쓰지 않는다
        <img src={src} alt={alt} className="size-full object-cover" />
      ) : (
        <Icon name="user" size={Math.round(size / 2)} aria-label={alt} />
      )}
    </span>
  );
}
