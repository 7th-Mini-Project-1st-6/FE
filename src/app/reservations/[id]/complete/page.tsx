import type { Metadata } from "next";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui";
import { ReservationComplete } from "@/features/reservations";

export const metadata: Metadata = { title: "예약 완료" };

async function Content({ params }: { params: PageProps<"/reservations/[id]/complete">["params"] }) {
  const { id } = await params;
  return <ReservationComplete id={id} />;
}

export default function ReservationCompletePage({
  params,
}: PageProps<"/reservations/[id]/complete">) {
  return (
    <PageContainer width="narrow">
      <Suspense fallback={<Skeleton className="mt-10 h-72 rounded-2xl" />}>
        <Content params={params} />
      </Suspense>
    </PageContainer>
  );
}
