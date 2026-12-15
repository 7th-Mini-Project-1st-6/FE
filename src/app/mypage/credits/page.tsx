import type { Metadata } from "next";
import { PageContainer } from "@/components/layout";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "크레딧 관리" };

// TODO: 담당자가 구현. PageContainer 안에 본문만 그리면 헤더·메뉴는 자동으로 붙는다.
export default function Page() {
  return (
    <PageContainer title="크레딧 관리" width="narrow">
      <EmptyState
        icon="building"
        title="준비 중인 화면이에요"
        description="잔액, 사용 · 환불 내역, 충전이 들어갈 자리예요."
      />
    </PageContainer>
  );
}
