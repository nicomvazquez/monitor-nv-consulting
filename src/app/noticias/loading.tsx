import { Skeleton } from "@/components/ui/Skeleton";

export default function NoticiasLoading() {
  return (
    <main className="mx-auto flex w-full max-w-[100rem] flex-1 flex-col gap-4 max-sm:gap-3 px-1 py-2 sm:px-6 sm:py-6">
      <div className="flex flex-col gap-1.5">
        <Skeleton className="h-6 w-52 sm:h-7" />
        <Skeleton className="h-3.5 w-80 max-w-full" />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-20 rounded-xl" />
      </div>

      <Skeleton className="h-28 rounded-xl" />

      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[2.6fr_1fr]">
        <div className="flex flex-col gap-2.5">
          <Skeleton className="h-32 rounded-xl" />
          {Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-20 rounded-xl" />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          <Skeleton className="h-32 rounded-xl" />
          <Skeleton className="h-24 rounded-xl" />
          <Skeleton className="h-32 rounded-xl" />
        </div>
      </div>
    </main>
  );
}
