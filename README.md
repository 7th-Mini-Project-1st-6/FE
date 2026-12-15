# Meetroom (가칭)

필요할 때 바로 빌리는 회의실 예약 서비스 프론트엔드.

- 일반 회원: 필요할 때마다 시간 단위로 단기 예약
- 입주 회원: 한 달 이상 월 단위로 예약해 계속 사용

## 실행

```bash
npm install
npm run dev        # http://localhost:3000
npm run lint
npm run format
```

## 스택

Next.js App Router · React · TypeScript · Tailwind CSS v4 · TanStack Query

## 폴더 구조

```
src/
├─ app/                      페이지(라우트)와 Route Handler
│  ├─ layout.tsx             AppShell(헤더·메뉴)로 모든 화면을 감싼다
│  ├─ page.tsx               메인: 필터 바 + 회의실 목록
│  ├─ api/rooms/route.ts     GET /api/rooms (지금은 목업)
│  ├─ rooms/[id]/            공간 상세 (준비 중)
│  ├─ mypage/*               내 프로필 · 예약 현황 · 크레딧 관리 (준비 중)
│  └─ login/                 로그인 (준비 중)
├─ components/
│  ├─ layout/                공통 레이아웃 — AppShell, AppHeader, MenuDrawer, PageContainer
│  └─ ui/                    공용 UI — Button, Chip, Modal, Stepper, EmptyState, Skeleton, Icon …
├─ features/
│  ├─ rooms/                 회의실 목록·필터 (메인)
│  └─ member/                회원 등급·현재 사용자
├─ lib/                      cn, 시드 난수, 서비스명 상수
└─ mocks/                    목업 데이터
```

## 새 화면 만들기

헤더와 메뉴(☰) 드로어는 루트 레이아웃에 이미 들어 있다. 페이지는 본문만 그리면 된다.

```tsx
// src/app/mypage/reservations/page.tsx
import { PageContainer } from "@/components/layout";
import { Button, EmptyState } from "@/components/ui";

export default function Page() {
  return (
    <PageContainer title="예약 현황" width="narrow">
      {/* 본문 */}
    </PageContainer>
  );
}
```

- 화면 전용 컴포넌트·훅은 `src/features/{영역}/` 아래에 둔다 (예: `features/booking`, `features/chat`)
- 두 곳 이상에서 쓰는 UI는 `src/components/ui`로 올린다
- 회의실 카드가 필요하면 `import { RoomCard, RoomGrid } from "@/features/rooms"`

## 백엔드 연결 지점

| 지점        | 지금                           | 바꿀 곳                                                    |
| ----------- | ------------------------------ | ---------------------------------------------------------- |
| 회의실 목록 | `mocks/rooms.ts`를 걸러서 반환 | `features/rooms/server/room-repository.ts`의 `searchRooms` |
| 현재 사용자 | `mocks/user.ts` 고정값         | `features/member/hooks/useCurrentUser.ts`                  |

`GET /api/rooms` 쿼리: `q`, `region`(쉼표 구분), `date`(YYYY-MM-DD), `start`·`end`(HH:mm), `people`, `equipment`(쉼표 구분), `cursor`, `seed`
응답: `{ items, nextCursor, total, seed }`. 메인 URL 쿼리와 이름이 같다.

## 규칙

- 색상은 테마 토큰 클래스만 쓴다: `bg-bg`, `bg-surface`, `bg-surface-strong`, `text-text`, `text-sub`, `border-border`, `bg-accent`, `text-accent`, `bg-accent-soft`, `text-on-accent`, `text-danger`. `bg-[#...]`나 `bg-gray-800` 같은 값은 쓰지 않는다 (다크 모드가 깨진다)
- 필터 상태는 URL 쿼리에 둔다 (`useRoomFilters`). 새로고침·공유·뒤로가기에도 유지된다
- 검색은 입력 중에 조회하지 않고 제출할 때만 조회한다
- 커밋 전 `npm run lint`, `npm run format`
