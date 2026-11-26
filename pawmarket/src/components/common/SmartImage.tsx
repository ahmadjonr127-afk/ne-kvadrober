import { useState, useCallback } from 'react';
import { getImageFallback } from '../../utils/imageFallback';
import { cn } from '../../utils/cn';

interface SmartImageProps {
  src: string;
  alt: string;
  category?: string;
  className?: string;
  imgClassName?: string;
}

export default function SmartImage({
  src,
  alt,
  category = 'dogs',
  className,
  imgClassName,
}: SmartImageProps) {
  const [imgState, setImgState] = useState<{ src: string; loaded: boolean; error: boolean }>({
    src,
    loaded: false,
    error: false,
  });

  const loaded = imgState.src === src && imgState.loaded;
  const error = imgState.src === src && imgState.error;

  const handleLoad = useCallback(
    () => setImgState({ src, loaded: true, error: false }),
    [src],
  );
  const handleError = useCallback(
    () => setImgState({ src, loaded: false, error: true }),
    [src],
  );

  const fallback = getImageFallback(category);

  return (
    <div className={cn('relative overflow-hidden bg-gray-100 dark:bg-gray-800', className)}>
      {!loaded && !error && <div className="absolute inset-0 skeleton-shimmer" />}
      <img
        src={error ? fallback : src}
        alt={alt}
        onLoad={handleLoad}
        onError={handleError}
        decoding="async"
        loading="lazy"
        className={cn(
          'w-full h-full object-cover transition-opacity duration-200',
          loaded || error ? 'opacity-100' : 'opacity-0',
          imgClassName,
        )}
      />
    </div>
  );
}
