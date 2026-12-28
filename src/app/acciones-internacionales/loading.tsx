import { Skeleton } from "@/components/ui/Skeleton";

export default function AccionesInternacionalesLoading() {
  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-6 w-64 sm:h-7" />
        <Skeleton className="h-3.5 w-96 max-w-full" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-[140px] w-full rounded-xl" />
        ))}
      </div>

      <Skeleton className="h-24 w-full rounded-xl" />
      <Skeleton className="h-96 w-full rounded-lg" />
    </main>
  );
}
