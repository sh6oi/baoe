export function HeroSkeleton() {
  return (
    <div className="w-full min-h-[70vh] sm:min-h-[76vh] bg-[#0A0B0E] flex items-end">
      <div className="w-full max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 pb-16 space-y-4">
        <div className="h-4 w-44 rounded skeleton-shimmer" />
        <div className="h-12 w-3/4 max-w-lg rounded-lg skeleton-shimmer" />
        <div className="h-16 w-full max-w-xl rounded-lg skeleton-shimmer" />
        <div className="flex gap-3 pt-2">
          <div className="h-12 w-44 rounded-lg skeleton-shimmer" />
          <div className="h-12 w-36 rounded-lg skeleton-shimmer" />
        </div>
      </div>
    </div>
  );
}

export function RowSkeleton() {
  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 space-y-4">
      <div className="h-7 w-48 rounded-lg skeleton-shimmer" />
      <div className="flex gap-4 overflow-hidden">
        {Array.from({ length: 7 }).map((_, idx) => (
          <div key={idx} className="w-[148px] sm:w-[176px] lg:w-[196px] shrink-0 space-y-2.5">
            <div className="aspect-[2/3] w-full rounded-xl skeleton-shimmer" />
            <div className="h-4 w-3/4 rounded skeleton-shimmer" />
            <div className="h-3 w-1/2 rounded skeleton-shimmer" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function GridSkeleton({ count = 12 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-4 sm:gap-5">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="space-y-2.5">
          <div className="aspect-[2/3] w-full rounded-xl skeleton-shimmer" />
          <div className="h-4 w-3/4 rounded skeleton-shimmer" />
          <div className="h-3 w-1/2 rounded skeleton-shimmer" />
        </div>
      ))}
    </div>
  );
}
