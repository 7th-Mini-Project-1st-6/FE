import { Suspense } from "react";
import { PageContainer } from "@/components/layout";
import { Skeleton } from "@/components/ui";
import { FilterBar, RoomFeed } from "@/features/rooms";

export default function HomePage() {
  return (
    <Suspense fallback={<Skeleton className="h-16 w-full rounded-none" />}>
      <FilterBar />
      <PageContainer>
        <RoomFeed />
      </PageContainer>
    </Suspense>
  );
}
