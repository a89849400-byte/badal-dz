export function ListingSkeleton() {
  return (
    <div className="liquid-glass overflow-hidden rounded-3xl p-2.5">
      <div className="skeleton-shimmer aspect-[4/3] w-full rounded-2xl" />
      <div className="mt-3 space-y-2.5 px-1.5 pb-1.5">
        <div className="skeleton-shimmer h-4 w-4/5 rounded-full" />
        <div className="skeleton-shimmer h-5 w-1/2 rounded-full" />
        <div className="flex items-center justify-between pt-2">
          <div className="skeleton-shimmer h-3 w-24 rounded-full" />
          <div className="skeleton-shimmer h-3 w-12 rounded-full" />
        </div>
      </div>
    </div>
  );
}
