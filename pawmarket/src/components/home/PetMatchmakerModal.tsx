import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, X, ArrowLeft, RotateCcw, ShoppingBag, CheckCircle2 } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { useTelegram } from '../../hooks/useTelegram';
import { pets } from '../../data/pets';
import { formatPrice } from '../../utils/format';
import { cn } from '../../utils/cn';
import SmartImage from '../common/SmartImage';

interface Answers {
  home: 'apartment' | 'spacious' | 'house';
  experience: 'beginner' | 'experienced';
  lifestyle: 'active' | 'cozy' | 'busy';
  budget: 'any' | 'under20' | 'mid' | 'premium';
}

const initialAnswers: Answers = {
  home: 'apartment',
  experience: 'beginner',
  lifestyle: 'cozy',
  budget: 'any',
};

const steps = [
  {
    key: 'home' as const,
    title: 'Где будет жить ваш будущий друг?',
    options: [
      { value: 'apartment', emoji: '🏢', label: 'Уютная квартира', desc: 'Важна компактность и тишина' },
      { value: 'spacious', emoji: '🛋️', label: 'Просторная квартира', desc: 'Много места для игр' },
      { value: 'house', emoji: '🏡', label: 'Частный дом', desc: 'Есть двор или терраса' },
    ],
  },
  {
    key: 'experience' as const,
    title: 'Какой у вас опыт ухода за питомцами?',
    options: [
      { value: 'beginner', emoji: '🌱', label: 'Первый питомец', desc: 'Нужен неприхотливый характер' },
      { value: 'experienced', emoji: '🎓', label: 'Уже был опыт', desc: 'Готов к активным породам и уходу' },
    ],
  },
  {
    key: 'lifestyle' as const,
    title: 'Какой у вас ритм жизни?',
    options: [
      { value: 'active', emoji: '🏃', label: 'Активный', desc: 'Люблю прогулки и движение' },
      { value: 'cozy', emoji: '☕', label: 'Домашний уют', desc: 'Вечера дома с ласковым другом' },
      { value: 'busy', emoji: '💼', label: 'Занятой график', desc: 'Нужен максимально спокойный уход' },
    ],
  },
  {
    key: 'budget' as const,
    title: 'Комфортный бюджет?',
    options: [
      { value: 'under20', emoji: '✨', label: 'До 20 000 ₽', desc: 'Птицы, грызуны, экзотика' },
      { value: 'mid', emoji: '💎', label: '20 000 – 65 000 ₽', desc: 'Кошки, редкие породы' },
      { value: 'premium', emoji: '👑', label: 'От 65 000 ₽', desc: 'Элитные щенки с родословной' },
      { value: 'any', emoji: '🌈', label: 'Без ограничений', desc: 'Главное — идеальное совпадение' },
    ],
  },
];

export default function PetMatchmakerModal() {
  const isOpen = useAppStore((s) => s.isMatchmakerOpen);
  const setMatchmakerOpen = useAppStore((s) => s.setMatchmakerOpen);
  const setSelectedPetId = useAppStore((s) => s.setSelectedPetId);
  const addToCart = useAppStore((s) => s.addToCart);
  const showToast = useAppStore((s) => s.showToast);
  const { haptic } = useTelegram();

  const [stepIndex, setStepIndex] = useState(0);
  const [answers, setAnswers] = useState<Answers>(initialAnswers);
  const [showResults, setShowResults] = useState(false);

  const reset = () => {
    setStepIndex(0);
    setAnswers(initialAnswers);
    setShowResults(false);
  };

  const handleClose = () => {
    setMatchmakerOpen(false);
  };

  const results = useMemo(() => {
    const candidates = pets.filter((p) => p.category !== 'accessories');
    const scored = candidates.map((pet) => {
      let score = 62;
      const reasons: string[] = [];

      if (answers.home === 'apartment') {
        if (pet.traits.quietness >= 80 || pet.compatibility.includes('Для квартиры')) {
          score += 12;
          reasons.push('Идеален для квартиры');
        }
      } else if (answers.home === 'house' && (pet.category === 'dogs' || pet.id === 'cat-2')) {
        score += 10;
        reasons.push('Оценит простор дома');
      } else {
        score += 7;
      }

      if (answers.experience === 'beginner') {
        if (pet.careLevel === 'Лёгкий') {
          score += 12;
          reasons.push('Лёгкий уход для новичка');
        }
      } else {
        score += 8;
        if (pet.traits.intelligence >= 88) reasons.push('Высокий интеллект');
      }

      if (answers.lifestyle === 'active' && pet.traits.playfulness >= 85) {
        score += 11;
        reasons.push('Энергичный компаньон');
      } else if (answers.lifestyle === 'cozy' && pet.traits.friendliness >= 90) {
        score += 11;
        reasons.push('Очень ласковый характер');
      } else if (answers.lifestyle === 'busy' && pet.traits.quietness >= 92) {
        score += 12;
        reasons.push('Спокойный и самостоятельный');
      }

      if (answers.budget === 'under20' && pet.price <= 20000) {
        score += 8;
      } else if (answers.budget === 'mid' && pet.price > 20000 && pet.price <= 65000) {
        score += 8;
      } else if (answers.budget === 'premium' && pet.price > 65000) {
        score += 8;
      } else if (answers.budget === 'any') {
        score += 5;
      } else {
        score -= 12;
      }

      const clamped = Math.min(99, Math.max(68, score));
      if (reasons.length === 0) reasons.push(pet.compatibility[0] ?? 'Проверенный питомник');
      return { pet, match: clamped, reason: reasons.slice(0, 2).join(' • ') };
    });

    return scored.sort((a, b) => b.match - a.match).slice(0, 3);
  }, [answers]);

  const currentStep = steps[stepIndex]!;

  const handleSelectOption = (value: string) => {
    haptic.selection();
    setAnswers((prev) => ({ ...prev, [currentStep.key]: value }));
    if (stepIndex < steps.length - 1) {
      setStepIndex((prev) => prev + 1);
    } else {
      haptic.notification('success');
      setShowResults(true);
    }
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[60] flex items-end justify-center">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
          />

          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            className="relative w-full max-w-[430px] max-h-[90vh] bg-white dark:bg-surface-dark rounded-t-[28px] shadow-2xl overflow-hidden flex flex-col border-t border-white/10"
          >
            <div className="flex justify-center pt-3 pb-1">
              <div className="w-10 h-1 rounded-full bg-gray-300 dark:bg-gray-600" />
            </div>

            <div className="px-4 py-3 border-b border-gray-100 dark:border-white/10 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-violet-500 to-brand flex items-center justify-center text-white">
                  <Sparkles size={15} />
                </div>
                <div>
                  <h2 className="font-display font-bold text-sm text-gray-900 dark:text-white">
                    Умный подбор друга
                  </h2>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400">
                    {showResults
                      ? 'Персональные рекомендации'
                      : `Шаг ${stepIndex + 1} из ${steps.length}`}
                  </p>
                </div>
              </div>
              <button
                onClick={handleClose}
                aria-label="Закрыть"
                className="w-8 h-8 rounded-full bg-gray-100 dark:bg-card-dark flex items-center justify-center text-gray-600 dark:text-gray-300"
              >
                <X size={16} />
              </button>
            </div>

            {!showResults && (
              <div className="h-1 bg-gray-100 dark:bg-card-dark">
                <motion.div
                  animate={{ width: `${((stepIndex + 1) / steps.length) * 100}%` }}
                  className="h-full bg-gradient-to-r from-violet-500 to-brand"
                />
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-4 pb-6">
              {!showResults ? (
                <div className="space-y-3.5">
                  <h3 className="font-display font-extrabold text-lg text-gray-900 dark:text-white">
                    {currentStep.title}
                  </h3>

                  <div className="space-y-2">
                    {currentStep.options.map((opt) => {
                      const active = answers[currentStep.key] === opt.value;
                      return (
                        <button
                          key={opt.value}
                          onClick={() => handleSelectOption(opt.value)}
                          className={cn(
                            'w-full flex items-center gap-3 p-3.5 rounded-2xl text-left border-2 transition-all',
                            active
                              ? 'border-brand bg-brand/5 dark:bg-brand/10'
                              : 'border-gray-100 dark:border-white/10 bg-gray-50/70 dark:bg-card-dark',
                          )}
                        >
                          <span className="text-2xl shrink-0">{opt.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <p className="font-bold text-sm text-gray-900 dark:text-white">
                              {opt.label}
                            </p>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                              {opt.desc}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {stepIndex > 0 && (
                    <button
                      onClick={() => setStepIndex((prev) => prev - 1)}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-500 pt-1"
                    >
                      <ArrowLeft size={14} />
                      Назад к вопросу
                    </button>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 size={14} />
                      Топ-3 для вас
                    </span>
                    <button
                      onClick={reset}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-brand"
                    >
                      <RotateCcw size={12} />
                      Заново
                    </button>
                  </div>

                  {results.map(({ pet, match, reason }, idx) => (
                    <div
                      key={pet.id}
                      onClick={() => {
                        handleClose();
                        setSelectedPetId(pet.id);
                      }}
                      className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-card-dark border border-black/[0.05] dark:border-white/10 cursor-pointer"
                    >
                      <div className="relative w-16 h-16 rounded-xl overflow-hidden shrink-0">
                        <SmartImage
                          src={pet.image}
                          alt={pet.name}
                          category={pet.category}
                          className="w-full h-full"
                        />
                        <span className="absolute top-1 left-1 bg-black/65 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-md">
                          #{idx + 1}
                        </span>
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <h4 className="font-display font-bold text-sm text-gray-900 dark:text-white truncate">
                            {pet.name}
                          </h4>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 shrink-0">
                            {match}%
                          </span>
                        </div>
                        <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate mt-0.5">
                          {pet.breed}
                        </p>
                        <p className="text-[11px] text-brand font-medium mt-0.5 truncate">
                          {reason}
                        </p>
                        <p className="font-bold text-xs text-gray-900 dark:text-white mt-1">
                          {formatPrice(pet.price)}
                        </p>
                      </div>

                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          haptic.impact('medium');
                          addToCart(pet.id);
                          showToast(`${pet.name} добавлен в корзину`, 'success');
                        }}
                        aria-label={`Добавить ${pet.name}`}
                        className="w-9 h-9 rounded-xl bg-brand text-white flex items-center justify-center shrink-0 shadow-sm"
                      >
                        <ShoppingBag size={15} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
