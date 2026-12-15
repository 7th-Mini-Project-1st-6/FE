import type { Metadata } from "next";
import { PageContainer } from "@/components/layout";
import { EmptyState } from "@/components/ui";

export const metadata: Metadata = { title: "로그인" };

// TODO: 담당자가 구현. PageContainer 안에 본문만 그리면 헤더·메뉴는 자동으로 붙는다.
export default function Page() {
  return (
    <PageContainer title="로그인" width="narrow">
      <EmptyState
        icon="building"
        title="준비 중인 화면이에요"
        description="로그인 화면이 들어갈 자리예요."
      />
    </PageContainer>
  );
}
