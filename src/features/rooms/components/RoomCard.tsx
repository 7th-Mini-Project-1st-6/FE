import Link from "next/link";
import { Icon } from "@/components/ui";
import type { RoomSummary } from "../types";

type RoomCardProps = {
  room: RoomSummary;
  /** 상세 화면으로 넘길 쿼리 (날짜·시간·인원) */
  query?: string;
  /** 날짜 필터가 걸려 있으면 "예약 가능" 배지 표시 */
  showAvailable?: boolean;
};

export function RoomCard({ room, query, showAvailable }: RoomCardProps) {
  const href = query ? `/rooms/${room.id}?${query}` : `/rooms/${room.id}`;

  return (
    <Link href={href} className="group block">
      <div className="bg-surface relative aspect-[4/3] overflow-hidden rounded-xl">
        {room.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- 이미지 도메인이 정해지면 next/image로 교체
          <img
            src={room.imageUrl}
            alt=""
            className="size-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="size-full" aria-hidden="true" />
        )}
        {showAvailable && (
          <span className="bg-accent text-on-accent absolute top-2 left-2 rounded-full px-2 py-0.5 text-xs font-semibold">
            예약 가능
          </span>
        )}
      </div>

      <div className="mt-3 space-y-1">
        <p className="text-sub text-xs">{room.floor}층</p>
        <h3 className="line-clamp-1 font-semibold group-hover:underline">{room.name}</h3>
        <div className="text-sub flex items-center gap-2 text-xs">
          <span className="inline-flex items-center gap-0.5">
            <Icon name="users" size={13} />
            최대 {room.capacity}명
          </span>
          <span className="inline-flex items-center gap-0.5">
            <Icon name="star" size={13} />
            {room.rating.toFixed(1)} ({room.reviewCount})
          </span>
        </div>
        <p className="pt-1 text-sm">
          <strong className="text-base font-bold">{room.pricePer30min.toLocaleString()}</strong>{" "}
          크레딧 <span className="text-sub">/ 30분</span>
          {room.type === "SEAT" && <span className="text-accent text-xs"> · Pro 무료</span>}
        </p>
      </div>
    </Link>
  );
}
