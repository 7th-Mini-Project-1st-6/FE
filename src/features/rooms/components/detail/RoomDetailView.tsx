import type { RoomDetail } from "../../types";
import { BookingPanel } from "./BookingPanel";
import { RoomGallery } from "./RoomGallery";
import { RoomHeader } from "./RoomHeader";
import { RoomTabs } from "./RoomTabs";

/**
 * 공간 상세 화면.
 * PC: 왼쪽 본문 + 오른쪽 따라다니는 예약 카드 / 모바일: 본문 + 하단 고정 예약 바
 */
export function RoomDetailView({ room }: { room: RoomDetail }) {
  const title = `${room.branchName} ${room.name}`;
  return (
    <div className="pb-40 lg:pb-0">
      <div className="lg:grid lg:grid-cols-[1fr_340px] lg:gap-10">
        <div className="min-w-0">
          <RoomGallery images={room.images} alt={title} />
          <div className="mt-6">
            <RoomHeader room={room} />
          </div>
          <div className="mt-8">
            <RoomTabs room={room} />
          </div>
        </div>
        <div>
          {/* 모바일에서는 sticky를 빼야 하단 바(fixed)가 탭 위로 올라온다 */}
          <div className="lg:sticky lg:top-24">
            <BookingPanel room={room} />
          </div>
        </div>
      </div>
    </div>
  );
}
