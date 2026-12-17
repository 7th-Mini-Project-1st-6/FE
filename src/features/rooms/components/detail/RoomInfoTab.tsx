import type { ReactNode } from "react";
import { formatCredit } from "@/lib/credit";
import { Icon } from "@/components/ui";
import { BOOKING_RULES, REFUND_RULES } from "@/lib/policy";
import { OFFICE_ADDRESS, OFFICE_NAME } from "@/lib/site";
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

function RuleList({ rules }: { rules: string[] }) {
  return (
    <ul className="list-disc space-y-2 pl-5 text-sm leading-6">
      {rules.map((rule) => (
        <li key={rule}>{rule}</li>
      ))}
    </ul>
  );
}

/**
 * 장소 안내 탭: 공간 소개 · 기본 정보 · 대여 가능 장비 · 이용 수칙 · 예약 · 환불 규정 · 위치
 * 이용 수칙은 공간 관리자가 등록하고, 예약 · 환불 규정은 서비스 운영 정책(lib/policy)을 보여준다.
 */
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
          <dd>{room.floor}층</dd>
          <dt className="text-sub">운영 시간</dt>
          <dd>
            {room.openTime} ~ {room.closeTime}
          </dd>
        </dl>
      </InfoSection>

      <InfoSection title="대여 가능 장비">
        {room.equipments.length > 0 ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            {room.equipments.map((e) => (
              <li
                key={e.id}
                className="bg-surface flex items-center gap-2 rounded-xl px-3 py-3 text-sm"
              >
                <Icon name="device" size={18} className="text-accent" />
                <span className="flex-1">{e.name}</span>
                <span className="text-sub text-xs">{formatCredit(e.pricePer30min)}/30분</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sub text-sm">
            {room.type === "SEAT"
              ? "공용 장비는 회의실 예약과 함께만 빌릴 수 있어요."
              : "이 공간에서 빌릴 수 있는 장비가 없어요."}
          </p>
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

      <InfoSection title="예약 규정">
        <RuleList rules={BOOKING_RULES} />
      </InfoSection>

      <InfoSection title="취소 · 환불 규정">
        <RuleList rules={REFUND_RULES} />
      </InfoSection>

      <InfoSection title="위치">
        <p className="flex items-start gap-2 text-sm">
          <Icon name="pin" size={18} className="text-sub mt-0.5 shrink-0" />
          <span>
            {OFFICE_ADDRESS}
            <span className="text-sub">
              {" "}
              · {OFFICE_NAME} {room.floor}층
            </span>
          </span>
        </p>
      </InfoSection>
    </div>
  );
}
