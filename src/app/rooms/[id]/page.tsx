import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PageContainer } from "@/components/layout";
import { RoomDetailSkeleton, RoomDetailView } from "@/features/rooms";
import { getRoomDetail } from "@/features/rooms/server/room-repository";

export async function generateMetadata({ params }: PageProps<"/rooms/[id]">): Promise<Metadata> {
  const { id } = await params;
  const room = await getRoomDetail(id);
  return { title: room ? `${room.branchName} ${room.name}` : "공간을 찾을 수 없어요" };
}

async function RoomDetailContent({ params }: { params: PageProps<"/rooms/[id]">["params"] }) {
  const { id } = await params;
  const room = await getRoomDetail(id);
  if (!room) notFound();
  return <RoomDetailView room={room} />;
}

export default function RoomDetailPage({ params }: PageProps<"/rooms/[id]">) {
  return (
    <PageContainer>
      <Suspense fallback={<RoomDetailSkeleton />}>
        <RoomDetailContent params={params} />
      </Suspense>
    </PageContainer>
  );
}
