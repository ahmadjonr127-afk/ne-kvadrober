import { stories } from '../../data/stories';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import { cn } from '../../utils/cn';
import SmartImage from '../common/SmartImage';

export default function StoryRail() {
  const viewedStories = useAppStore((s) => s.viewedStories);
  const setActiveStoryId = useAppStore((s) => s.setActiveStoryId);
  const { haptic } = useTelegram();

  return (
    <div className="flex items-center justify-between gap-2 overflow-x-auto scrollbar-none py-0.5">
      {stories.map((story, idx) => {
        const isViewed = viewedStories.includes(story.id);
        return (
          <button
            key={story.id}
            onClick={() => {
              haptic.selection();
              setActiveStoryId(story.id);
            }}
            className="flex flex-col items-center gap-1.5 shrink-0 w-[68px] group active:scale-95 transition-transform"
          >
            <div className="relative">
              <div
                className={cn(
                  'w-16 h-16 rounded-full p-[2.5px] transition-colors',
                  isViewed
                    ? 'bg-gray-200 dark:bg-white/15'
                    : cn('bg-gradient-to-tr', story.ringGradient),
                )}
              >
                <div className="w-full h-full rounded-full bg-surface-light dark:bg-surface-dark p-[2px] overflow-hidden">
                  {story.image ? (
                    <SmartImage
                      src={story.image}
                      alt={story.title}
                      className="w-full h-full rounded-full"
                      imgClassName="group-hover:scale-105 transition-transform duration-300"
                    />
                  ) : (
                    <div
                      className={cn(
                        'w-full h-full rounded-full bg-gradient-to-br flex items-center justify-center text-2xl',
                        story.bgGradient,
                      )}
                    >
                      {story.emoji}
                    </div>
                  )}
                </div>
              </div>
              {!isViewed && idx === 0 && (
                <span className="absolute -bottom-0.5 left-1/2 -translate-x-1/2 bg-brand text-white text-[8px] font-extrabold uppercase tracking-wider px-1.5 py-0.5 rounded-full border-2 border-surface-light dark:border-surface-dark leading-none">
                  NEW
                </span>
              )}
            </div>
            <span className="text-[11px] font-semibold text-gray-700 dark:text-gray-300 text-center leading-tight">
              {story.title}
            </span>
          </button>
        );
      })}
    </div>
  );
}
