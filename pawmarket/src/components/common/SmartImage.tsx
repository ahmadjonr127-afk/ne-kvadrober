import { useCallback, useState } from 'react';
import { getImageFallback } from '../../utils/imageFallback';
import { cn } from '../../utils/cn';

interface SmartImageProps {
  src: string;
  alt: string;
  category?: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
}

export default function SmartImage({
  src,
  alt,
  category = 'dogs',
  className,
  imgClassName,
  eager = false,
}: SmartImageProps) {
  const [state, setState] = useState<{ src: string; loaded: boolean; error: boolean }>({
    src,
    loaded: false,
    error: false,
  });

  const loaded = state.src === src && state.loaded;
  const error = state.src === src && state.error;

  const handleLoad = useCallback(() => setState({ src, loaded: true, error: false }), [src]);
  const handleError = useCallback(() => setState({ src, loaded: false, error: true }), [src]);

  const fallback = getImageFallback(category);

  return (
    <div className={cn('relative overflow-hidden bg-lapki-elevated', className)}>
      {!loaded && !error && (
        <div className="absolute inset-0 animate-pulse bg-gradient-to-br from-lapki-elevated via-lapki-soft to-lapki-elevated" />
      )}
      <img
        src={error ? fallback : src}
        alt={alt}
        onLoad={handleLoad}
        onError={handleError}
        decoding="async"
        loading={eager ? 'eager' : 'lazy'}
        className={cn(
          'w-full h-full object-cover transition-opacity duration-200',
          loaded || error ? 'opacity-100' : 'opacity-0',
          imgClassName,
        )}
      />
    </div>
  );
}
