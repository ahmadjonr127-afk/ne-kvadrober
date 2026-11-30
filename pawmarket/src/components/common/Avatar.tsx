import { useState } from 'react';
import { cn } from '../../utils/cn';

interface AvatarProps {
  src?: string;
  name: string;
  className?: string;
  textClassName?: string;
}

export default function Avatar({ src, name, className, textClassName }: AvatarProps) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const showImage = Boolean(src) && failedSrc !== src;
  const initial = (name || 'Г').trim().charAt(0).toUpperCase();

  return (
    <div
      className={cn(
        'relative overflow-hidden rounded-full bg-gradient-to-br from-lapki-accent to-lapki-accentDeep flex items-center justify-center shrink-0',
        className,
      )}
    >
      {showImage ? (
        <img
          src={src}
          alt={name}
          decoding="async"
          onError={() => setFailedSrc(src || null)}
          className="w-full h-full object-cover"
        />
      ) : (
        <span className={cn('text-white font-bold select-none', textClassName)}>{initial}</span>
      )}
    </div>
  );
}
