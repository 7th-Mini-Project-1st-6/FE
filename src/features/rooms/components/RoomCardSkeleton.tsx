import { Skeleton } from "@/components/ui";

export function RoomCardSkeleton() {
  return (
    <div>
      <Skeleton className="aspect-[4/3] rounded-xl" />
      <div className="mt-3 space-y-2">
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-4 w-4/5" />
        <Skeleton className="h-3 w-2/3" />
        <Skeleton className="h-4 w-1/3" />
      </div>
    </div>
  );
}
