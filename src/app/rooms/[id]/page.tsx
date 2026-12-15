import type { Metadata } from "next";
import { PageContainer } from "@/components/layout";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "공간 상세" };

// TODO: 담당자가 구현. PageContainer 안에 본문만 그리면 헤더·메뉴는 자동으로 붙는다.
export default function Page() {
  return (
    <PageContainer title="공간 상세" width="narrow">
      <EmptyState
        icon="building"
        title="준비 중인 화면이에요"
        description="장소 안내 · 이용 후기 · AI 문의 탭과 예약하기가 들어갈 자리예요."
      />
    </PageContainer>
  );
}
