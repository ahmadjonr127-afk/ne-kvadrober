import { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { cn } from '../../utils/cn';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import { banners } from '../../data/banners';
import type { Banner } from '../../data/banners';
import SmartImage from '../common/SmartImage';

const AUTOPLAY_MS = 4500;

export default function BannerCarousel() {
  const [current, setCurrent] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const { haptic } = useTelegram();
  const setSelectedPetId = useAppStore((s) => s.setSelectedPetId);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const setMatchmakerOpen = useAppStore((s) => s.setMatchmakerOpen);
  const showToast = useAppStore((s) => s.showToast);

  const startAutoplay = useCallback(() => {
    clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setCurrent((prev) => (prev + 1) % banners.length);
    }, AUTOPLAY_MS);
  }, []);

  useEffect(() => {
    startAutoplay();
    return () => clearInterval(intervalRef.current);
  }, [startAutoplay]);

  const handleAction = (banner: Banner) => {
    haptic.impact('medium');
    clearInterval(intervalRef.current);
    startAutoplay();

    switch (banner.action) {
      case 'open_pet':
        if (banner.payload) setSelectedPetId(banner.payload);
        break;
      case 'copy_promo':
        if (banner.payload) {
          navigator.clipboard?.writeText(banner.payload).catch(() => {});
          showToast(`Промокод ${banner.payload} скопирован!`, 'success');
        }
        break;
      case 'go_catalog':
        setActiveTab('catalog');
        break;
      case 'open_matchmaker':
        setMatchmakerOpen(true);
        break;
    }
  };

  const goTo = (index: number) => {
    haptic.selection();
    clearInterval(intervalRef.current);
    setCurrent((index + banners.length) % banners.length);
    startAutoplay();
  };

  const touchStartX = useRef(0);
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0]?.clientX ?? 0;
    clearInterval(intervalRef.current);
  };
  const handleTouchEnd = (e: React.TouchEvent) => {
    const diff = touchStartX.current - (e.changedTouches[0]?.clientX ?? 0);
    if (Math.abs(diff) > 45) {
      goTo(diff > 0 ? current + 1 : current - 1);
    } else {
      startAutoplay();
    }
  };

  return (
    <div className="relative w-full min-w-0">
      <div
        className="w-full overflow-hidden rounded-3xl shadow-soft"
        onTouchStart={handleTouchStart}
        onTouchEnd={handleTouchEnd}
      >
        <motion.div
          animate={{ x: `-${current * 100}%` }}
          transition={{ type: 'spring', stiffness: 300, damping: 32 }}
          className="flex w-full"
        >
          {banners.map((banner) => (
            <div key={banner.id} className="w-full min-w-full flex-[0_0_100%]">
              <div
                className={cn(
                  'relative overflow-hidden bg-gradient-to-br rounded-3xl p-4 sm:p-5 min-h-[160px] flex items-center justify-between gap-3',
                  banner.gradient,
                )}
              >
                {/* Zero-cost radial highlight & subtle SVG paw watermark */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_85%_18%,rgba(255,255,255,0.28),transparent_48%),radial-gradient(circle_at_20%_95%,rgba(0,0,0,0.12),transparent_50%)]"
                />
                <svg
                  aria-hidden="true"
                  viewBox="0 0 64 64"
                  className="pointer-events-none absolute -right-3 -bottom-4 w-28 h-28 fill-white/[0.08] -rotate-12"
                >
                  <ellipse cx="19.5" cy="25.5" rx="4.5" ry="6" transform="rotate(-16 19.5 25.5)" />
                  <ellipse cx="27.5" cy="18.5" rx="4.2" ry="5.8" transform="rotate(-6 27.5 18.5)" />
                  <ellipse cx="36.5" cy="18.5" rx="4.2" ry="5.8" transform="rotate(6 36.5 18.5)" />
                  <ellipse cx="44.5" cy="25.5" rx="4.5" ry="6" transform="rotate(16 44.5 25.5)" />
                  <path d="M32 28.5c-7.2 0-13.2 5.4-13.2 11.4 0 4.2 3.3 7.1 7.6 7.1 2.2 0 3.7-.7 5.6-.7s3.4.7 5.6.7c4.3 0 7.6-2.9 7.6-7.1 0-6-6-11.4-13.2-11.4Z" />
                </svg>

                <div className="relative z-10 flex-1 min-w-0 flex flex-col justify-between min-h-[126px]">
                  <div>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider bg-white/22 text-white px-2.5 py-0.5 rounded-full">
                      <span>{banner.emoji}</span>
                      <span>{banner.tag}</span>
                    </span>
                    <h3 className="font-display text-white font-extrabold text-base leading-snug mt-2 drop-shadow-sm">
                      {banner.title}
                    </h3>
                    <p className="text-white/90 text-xs mt-1 leading-relaxed line-clamp-2">
                      {banner.subtitle}
                    </p>
                  </div>

                  <button
                    onClick={() => handleAction(banner)}
                    className="self-start mt-3 inline-flex items-center gap-1 bg-white text-gray-900 font-bold text-xs px-3.5 py-2 rounded-xl hover:bg-white/95 shadow-sm transition-transform active:scale-95 min-h-[36px]"
                  >
                    <span>{banner.buttonText}</span>
                    <ArrowUpRight size={14} />
                  </button>
                </div>

                {banner.image ? (
                  <div className="relative z-10 w-24 h-24 rounded-2xl overflow-hidden border-2 border-white/35 shadow-lg shrink-0 rotate-2">
                    <SmartImage
                      src={banner.image}
                      alt={banner.title}
                      category="dogs"
                      className="w-full h-full"
                    />
                  </div>
                ) : (
                  <div className="relative z-10 w-20 h-20 rounded-2xl bg-white/18 border border-white/25 flex items-center justify-center text-4xl shrink-0">
                    {banner.emoji}
                  </div>
                )}
              </div>
            </div>
          ))}
        </motion.div>
      </div>

      {/* Animated Progress Dots */}
      <div className="flex justify-center gap-1.5 mt-2">
        {banners.map((_, i) => {
          const active = i === current;
          return (
            <button
              key={i}
              onClick={() => goTo(i)}
              aria-label={`Слайд ${i + 1}`}
              className="py-1 px-0.5 flex items-center justify-center"
            >
              <span
                className={cn(
                  'h-1.5 rounded-full overflow-hidden block transition-all bg-gray-300 dark:bg-gray-600',
                  active ? 'w-7' : 'w-1.5',
                )}
              >
                {active && (
                  <motion.span
                    key={current}
                    initial={{ scaleX: 0 }}
                    animate={{ scaleX: 1 }}
                    transition={{ duration: AUTOPLAY_MS / 1000, ease: 'linear' }}
                    style={{ transformOrigin: 'left' }}
                    className="block w-full h-full bg-brand rounded-full"
                  />
                )}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
