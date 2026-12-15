import type { ReactNode } from "react";
import { Icon } from "@/components/ui";
import { EQUIPMENT_LABEL } from "../../constants";
import type { RoomDetail } from "../../types";

function InfoSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-border border-b py-8 last:border-b-0">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

function NotRegistered({ what }: { what: string }) {
  return <p className="text-sub text-sm">공간 관리자가 등록한 {what}이 여기에 표시돼요.</p>;
}

/** 장소 안내 탭: 공간 소개 · 기본 정보 · 구비 시설 · 이용 수칙 · 환불 규정 · 위치 */
export function RoomInfoTab({ room }: { room: RoomDetail }) {
  return (
    <div>
      <InfoSection title="공간 소개">
        <p className="leading-7 whitespace-pre-line">{room.description}</p>
      </InfoSection>

      <InfoSection title="기본 정보">
        <dl className="grid grid-cols-[6rem_1fr] gap-y-3 text-sm">
          <dt className="text-sub">최대 인원</dt>
          <dd>{room.capacity}명</dd>
          <dt className="text-sub">위치</dt>
          <dd>
            {room.branchName} {room.floor}층
          </dd>
          <dt className="text-sub">운영 시간</dt>
          <dd>
            {room.openTime} ~ {room.closeTime}
          </dd>
        </dl>
      </InfoSection>

      <InfoSection title="구비 시설 · 대여 장비">
        {room.equipment.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {room.equipment.map((id) => (
              <li
                key={id}
                className="bg-surface flex items-center gap-2 rounded-xl px-3 py-3 text-sm"
              >
                <Icon name="device" size={18} className="text-accent" />
                {EQUIPMENT_LABEL[id]}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sub text-sm">등록된 시설이 없어요.</p>
        )}
      </InfoSection>

      <InfoSection title="이용 수칙">
        {room.rules?.length ? (
          <ol className="list-decimal space-y-2 pl-5 text-sm leading-6">
            {room.rules.map((rule) => (
              <li key={rule}>{rule}</li>
            ))}
          </ol>
        ) : (
          <NotRegistered what="이용 수칙" />
        )}
      </InfoSection>

      <InfoSection title="환불 규정">
        {room.refundPolicy ? (
          <p className="text-sm leading-6 whitespace-pre-line">{room.refundPolicy}</p>
        ) : (
          <NotRegistered what="환불 규정" />
        )}
      </InfoSection>

      <InfoSection title="위치">
        <p className="flex items-start gap-2 text-sm">
          <Icon name="pin" size={18} className="text-sub mt-0.5 shrink-0" />
          <span>
            {room.address}
            <span className="text-sub">
              {" "}
              · {room.branchName} {room.floor}층
            </span>
          </span>
        </p>
      </InfoSection>
    </div>
  );
}
