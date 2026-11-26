import { motion } from 'framer-motion';

export default function AppSkeleton() {
  return (
    <motion.div
      initial={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      className="w-full min-h-[100dvh] bg-surface-light dark:bg-surface-dark p-4 space-y-4"
    >
      {/* Header */}
      <div className="flex items-center gap-3">
        <div className="w-11 h-11 rounded-full skeleton-shimmer" />
        <div className="space-y-2 flex-1">
          <div className="h-4 w-32 rounded-lg skeleton-shimmer" />
          <div className="h-3 w-44 rounded-lg skeleton-shimmer" />
        </div>
        <div className="h-9 w-20 rounded-full skeleton-shimmer" />
      </div>

      {/* Stories row */}
      <div className="flex gap-3 overflow-hidden">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="w-16 h-20 rounded-full skeleton-shimmer shrink-0" />
        ))}
      </div>

      {/* Search bar */}
      <div className="h-12 rounded-2xl skeleton-shimmer" />

      {/* Banner */}
      <div className="h-40 rounded-3xl skeleton-shimmer" />

      {/* Product grid */}
      <div className="grid grid-cols-2 gap-3">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="rounded-3xl overflow-hidden bg-white dark:bg-card-dark p-2">
            <div className="aspect-square rounded-2xl skeleton-shimmer" />
            <div className="p-2.5 space-y-2">
              <div className="h-3.5 w-20 rounded skeleton-shimmer" />
              <div className="h-3 w-28 rounded skeleton-shimmer" />
              <div className="h-5 w-16 rounded skeleton-shimmer" />
            </div>
          </div>
        ))}
      </div>
    </motion.div>
  );
}
