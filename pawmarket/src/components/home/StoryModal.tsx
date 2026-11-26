import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { X, ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { stories } from '../../data/stories';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import { cn } from '../../utils/cn';
import SmartImage from '../common/SmartImage';

export default function StoryModal() {
  const activeStoryId = useAppStore((s) => s.activeStoryId);
  const setActiveStoryId = useAppStore((s) => s.setActiveStoryId);
  const markStoryViewed = useAppStore((s) => s.markStoryViewed);
  const setSelectedPetId = useAppStore((s) => s.setSelectedPetId);
  const setMatchmakerOpen = useAppStore((s) => s.setMatchmakerOpen);
  const setActiveTab = useAppStore((s) => s.setActiveTab);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic } = useTelegram();

  const currentIndex = stories.findIndex((s) => s.id === activeStoryId);
  const story = currentIndex >= 0 ? stories[currentIndex] : undefined;

  useEffect(() => {
    if (!story) return;
    markStoryViewed(story.id);
    const timer = setTimeout(() => {
      if (currentIndex < stories.length - 1) {
        setActiveStoryId(stories[currentIndex + 1]!.id);
      } else {
        setActiveStoryId(null);
      }
    }, 5500);
    return () => clearTimeout(timer);
  }, [story, currentIndex, markStoryViewed, setActiveStoryId]);

  const goPrev = () => {
    haptic.selection();
    if (currentIndex > 0) {
      setActiveStoryId(stories[currentIndex - 1]!.id);
    } else {
      setActiveStoryId(null);
    }
  };

  const goNext = () => {
    haptic.selection();
    if (currentIndex < stories.length - 1) {
      setActiveStoryId(stories[currentIndex + 1]!.id);
    } else {
      setActiveStoryId(null);
    }
  };

  const handleCta = () => {
    if (!story) return;
    haptic.impact('medium');
    setActiveStoryId(null);
    switch (story.action) {
      case 'open_pet':
        if (story.payload) setSelectedPetId(story.payload);
        break;
      case 'copy_promo':
        if (story.payload) {
          navigator.clipboard?.writeText(story.payload).catch(() => {});
          showToast(`Промокод ${story.payload} скопирован!`, 'success');
        }
        break;
      case 'open_matchmaker':
        setMatchmakerOpen(true);
        break;
      case 'go_catalog':
        setActiveTab('catalog');
        break;
    }
  };

  return (
    <AnimatePresence>
      {story && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="fixed inset-0 z-[65] bg-black/85 backdrop-blur-md flex items-center justify-center"
        >
          <motion.div
            key={story.id}
            initial={{ scale: 0.96, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.96, opacity: 0 }}
            className={cn(
              'relative w-full max-w-[430px] h-full sm:h-[92vh] sm:rounded-3xl overflow-hidden flex flex-col justify-between p-5 bg-gradient-to-br text-white shadow-2xl',
              story.bgGradient,
            )}
          >
            <div className="relative z-20 space-y-3 pt-2">
              <div className="flex gap-1.5">
                {stories.map((s, idx) => (
                  <div key={s.id} className="h-1 flex-1 rounded-full bg-white/30 overflow-hidden">
                    {idx < currentIndex ? (
                      <div className="h-full w-full bg-white" />
                    ) : idx === currentIndex ? (
                      <motion.div
                        key={story.id}
                        initial={{ width: '0%' }}
                        animate={{ width: '100%' }}
                        transition={{ duration: 5.5, ease: 'linear' }}
                        className="h-full bg-white"
                      />
                    ) : null}
                  </div>
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold bg-white/20 backdrop-blur-md px-3 py-1 rounded-full">
                  <span>{story.emoji}</span>
                  <span>{story.badge}</span>
                </span>
                <button
                  onClick={() => setActiveStoryId(null)}
                  aria-label="Закрыть историю"
                  className="w-9 h-9 rounded-full bg-black/30 backdrop-blur-md flex items-center justify-center"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            <button
              onClick={goPrev}
              aria-label="Назад"
              className="absolute left-0 top-20 bottom-28 w-1/3 z-10 flex items-center justify-start pl-2 opacity-0 hover:opacity-100 transition-opacity"
            >
              <span className="w-8 h-8 rounded-full bg-black/30 flex items-center justify-center">
                <ChevronLeft size={18} />
              </span>
            </button>
            <button
              onClick={goNext}
              aria-label="Вперёд"
              className="absolute right-0 top-20 bottom-28 w-1/3 z-10 flex items-center justify-end pr-2 opacity-0 hover:opacity-100 transition-opacity"
            >
              <span className="w-8 h-8 rounded-full bg-black/30 flex items-center justify-center">
                <ChevronRight size={18} />
              </span>
            </button>

            <div className="relative z-0 flex-1 flex items-center justify-center my-4">
              {story.image ? (
                <div className="w-full aspect-square max-w-[260px] rounded-3xl overflow-hidden border-2 border-white/25 shadow-2xl">
                  <SmartImage src={story.image} alt={story.headline} className="w-full h-full" />
                </div>
              ) : (
                <motion.div
                  initial={{ scale: 0.7, rotate: -6 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 220, damping: 14 }}
                  className="w-32 h-32 rounded-[32px] bg-white/15 backdrop-blur-xl border border-white/25 flex items-center justify-center text-6xl shadow-2xl"
                >
                  {story.emoji}
                </motion.div>
              )}
            </div>

            <div className="relative z-20 space-y-4 pb-3">
              <div>
                <h3 className="font-display font-extrabold text-2xl leading-tight">
                  {story.headline}
                </h3>
                <p className="text-sm text-white/90 mt-2 leading-relaxed">{story.description}</p>
              </div>
              <button
                onClick={handleCta}
                className="w-full bg-white text-gray-900 font-bold text-sm py-3.5 rounded-2xl shadow-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-transform"
              >
                <span>{story.ctaLabel}</span>
                <ArrowRight size={16} />
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
