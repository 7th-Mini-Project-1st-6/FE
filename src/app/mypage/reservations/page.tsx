import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui";
import { ReservationsView } from "@/features/reservations";

export const metadata: Metadata = { title: "예약 현황" };

export default function ReservationsPage() {
  return (
    <PageContainer title="예약 현황" width="narrow">
      <Suspense fallback={<Skeleton className="h-44 rounded-2xl" />}>
        <ReservationsView />
      </Suspense>
    </PageContainer>
  );
}
