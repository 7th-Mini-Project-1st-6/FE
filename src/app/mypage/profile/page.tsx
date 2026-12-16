import type { Metadata } from "next";
import { PageContainer } from "@/components/layout";
import { ProfileView } from "@/features/member";

export const metadata: Metadata = { title: "내 프로필" };

export default function ProfilePage() {
  return (
    <PageContainer title="내 프로필" width="narrow">
      <ProfileView />
    </PageContainer>
  );
}
