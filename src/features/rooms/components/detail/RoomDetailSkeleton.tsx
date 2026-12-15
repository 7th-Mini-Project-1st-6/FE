import { Skeleton } from "@/components/ui";

export function RoomDetailSkeleton() {
  return (
    <div className="lg:grid lg:grid-cols-[1fr_340px] lg:gap-10">
      <div className="space-y-6">
        <Skeleton className="aspect-[16/10] rounded-2xl" />
        <div className="space-y-2">
          <Skeleton className="h-4 w-40" />
          <Skeleton className="h-7 w-64" />
          <Skeleton className="h-4 w-80" />
        </div>
        <Skeleton className="h-12 w-full" />
      </div>
      <Skeleton className="hidden h-64 rounded-2xl lg:block" />
    </div>
  );
}
