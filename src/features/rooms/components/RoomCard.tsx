import Link from "next/link";
import { Icon } from "@/components/ui";
import type { MemberGrade } from "@/features/member/types";
import { cn } from "@/lib/cn";
import { EQUIPMENT_LABEL } from "../constants";
import type { RoomSummary } from "../types";

type RoomCardProps = {
  room: RoomSummary;
  /** 상세 화면으로 넘길 쿼리 (날짜·시간·인원) */
  query?: string;
  grade?: MemberGrade;
  /** 날짜 필터가 걸려 있으면 "예약 가능" 배지 표시 */
  showAvailable?: boolean;
};

const PLACEHOLDER_TONES = ["bg-surface", "bg-accent-soft", "bg-surface-strong"];

export function RoomCard({ room, query, grade = "BASIC", showAvailable }: RoomCardProps) {
  const href = query ? `/rooms/${room.id}?${query}` : `/rooms/${room.id}`;
  const tone = PLACEHOLDER_TONES[room.id.length % PLACEHOLDER_TONES.length];

  return (
    <Link href={href} className="group block">
      <div className={cn("relative aspect-[4/3] overflow-hidden rounded-xl", tone)}>
        {room.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element -- 이미지 도메인이 정해지면 next/image로 교체
          <img
            src={room.imageUrl}
            alt=""
            className="size-full object-cover transition group-hover:scale-105"
          />
        ) : (
          <div className="text-sub flex size-full items-center justify-center">
            <Icon name="building" size={40} />
          </div>
        )}
        {showAvailable && (
          <span className="bg-accent text-on-accent absolute top-2 left-2 rounded-full px-2 py-0.5 text-xs font-semibold">
            예약 가능
          </span>
        )}
      </div>

      <div className="mt-3 space-y-1">
        <p className="text-sub text-xs">
          {room.areaLabel} · {room.floor}층
        </p>
        <h3 className="line-clamp-1 font-semibold group-hover:underline">
          {room.branchName} {room.name}
        </h3>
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
        {room.equipment.length > 0 && (
          <p className="text-sub line-clamp-1 text-xs">
            {room.equipment.map((id) => EQUIPMENT_LABEL[id]).join(" · ")}
          </p>
        )}
        <p className="pt-1 text-sm">
          {grade === "PRO" ? (
            <>
              <strong className="text-base font-bold">
                {room.creditPerMonth.toLocaleString()}
              </strong>{" "}
              크레딧 <span className="text-sub">/ 월</span>
            </>
          ) : (
            <>
              <strong className="text-base font-bold">{room.creditPerHour.toLocaleString()}</strong>{" "}
              크레딧 <span className="text-sub">/ 시간</span>
            </>
          )}
        </p>
      </div>
    </Link>
  );
}
