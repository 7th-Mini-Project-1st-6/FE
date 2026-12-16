import { Icon } from "@/components/ui";
import type { RoomDetail } from "../../types";

/** 사진 아래 공간 이름 · 위치 · 별점 */
export function RoomHeader({ room }: { room: RoomDetail }) {
  return (
    <div>
      <p className="text-sub text-sm">
        {room.areaLabel} · {room.floor}층
      </p>
      <h1 className="mt-1 text-2xl font-bold">
        {room.branchName} {room.name}
      </h1>
      <div className="text-sub mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        <span className="inline-flex items-center gap-1">
          <Icon name="star" size={15} className="text-accent" />
          <span className="text-text font-semibold">{room.rating.toFixed(1)}</span>
          <span>후기 {room.reviewCount}개</span>
        </span>
        <span className="inline-flex items-center gap-1">
          <Icon name="users" size={15} />
          최대 {room.capacity}명
        </span>
        <span className="inline-flex items-center gap-1">
          <Icon name="pin" size={15} />
          {room.address}
        </span>
      </div>
    </div>
  );
}
