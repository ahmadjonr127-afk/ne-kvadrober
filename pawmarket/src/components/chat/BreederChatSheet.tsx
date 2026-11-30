import { useState } from 'react';
import { ArrowLeft, ExternalLink, Send, ShieldCheck } from 'lucide-react';
import { getNurseryById } from '../../data/nurseries';
import { useAppStore } from '../../store/useAppStore';
import { useBackButton, useTelegram } from '../../hooks/useTelegram';
import { cn } from '../../utils/cn';

const QUICK_PROMPTS = [
  'Покажете малыша по видеосвязи?',
  'Какие прививки уже сделаны?',
  'Свободно ли время завтра на встречу?',
];

export default function BreederChatSheet() {
  const nurseryId = useAppStore((s) => s.chatNurseryId);
  const petName = useAppStore((s) => s.chatPetName);
  const closeBreederChat = useAppStore((s) => s.closeBreederChat);
  const chatThreads = useAppStore((s) => s.chatThreads);
  const sendChatMessage = useAppStore((s) => s.sendChatMessage);
  const { haptic, openTelegramLink } = useTelegram();

  const [text, setText] = useState('');

  useBackButton(Boolean(nurseryId), closeBreederChat);

  if (!nurseryId) return null;

  const nursery = getNurseryById(nurseryId);
  const messages = chatThreads[nurseryId] || [
    {
      id: 'welcome',
      sender: 'breeder' as const,
      text: `Здравствуйте! Я ${nursery.ownerName}, питомник «${nursery.name}». С радостью отвечу на вопросы и пришлю свежие видео.`,
      time: 'Онлайн',
    },
  ];

  const handleSend = (value?: string) => {
    const content = (value ?? text).trim();
    if (!content) return;
    haptic.selection();
    sendChatMessage(nurseryId, content);
    if (!value) setText('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-lapki-bg flex flex-col max-w-[440px] mx-auto shadow-2xl">
      <header className="h-14 px-4 glass-bar flex items-center justify-between gap-2 shrink-0 pt-safe">
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={closeBreederChat}
            className="w-9 h-9 -ml-1 rounded-full flex items-center justify-center text-lapki-azure"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-9 h-9 rounded-full overflow-hidden shrink-0 bg-lapki-elevated">
            <img
              src={nursery.ownerAvatar}
              alt={nursery.ownerName}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="min-w-0">
            <div className="text-[14.5px] font-bold text-lapki-ink truncate flex items-center gap-1">
              <span>{nursery.ownerName}</span>
              <ShieldCheck className="w-3.5 h-3.5 text-lapki-emerald shrink-0" />
            </div>
            <div className="text-[11.5px] text-lapki-emerald truncate">
              «{nursery.name}» • онлайн
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => openTelegramLink(`https://t.me/${nursery.telegramHandle || 'telegram'}`)}
          className="px-2.5 py-1.5 rounded-full bg-lapki-azureSoft text-lapki-azure text-[11.5px] font-bold flex items-center gap-1 shrink-0"
        >
          <span>Telegram</span>
          <ExternalLink className="w-3 h-3" />
        </button>
      </header>

      {petName && (
        <div className="px-4 py-2 bg-lapki-card border-b border-black/[0.04] dark:border-white/[0.08] text-[12px] text-lapki-muted">
          Диалог по анкете: <strong className="text-lapki-ink">{petName}</strong>
        </div>
      )}

      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-2.5 no-scrollbar">
        {messages.map((m) => (
          <div
            key={m.id}
            className={cn(
              'max-w-[82%] px-3.5 py-2.5 rounded-[20px] text-[13.5px] leading-snug',
              m.sender === 'user'
                ? 'self-end bg-lapki-accent text-white rounded-br-md'
                : 'self-start bg-lapki-card text-lapki-ink border border-black/[0.04] dark:border-white/[0.08] rounded-bl-md shadow-sm',
            )}
          >
            <p>{m.text}</p>
            <span
              className={cn(
                'block text-[10px] mt-1 text-right',
                m.sender === 'user' ? 'text-white/75' : 'text-lapki-subtle',
              )}
            >
              {m.time}
            </span>
          </div>
        ))}
      </div>

      {/* Quick Prompts & Input */}
      <div className="p-3 pb-safe glass-bar border-t border-black/[0.06] dark:border-white/[0.1] flex flex-col gap-2">
        <div className="flex gap-1.5 overflow-x-auto no-scrollbar">
          {QUICK_PROMPTS.map((qp) => (
            <button
              key={qp}
              type="button"
              onClick={() => handleSend(qp)}
              className="shrink-0 px-3 py-1.5 rounded-full bg-lapki-card border border-black/[0.05] dark:border-white/[0.1] text-[12px] font-medium text-lapki-ink"
            >
              {qp}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="flex items-center gap-2"
        >
          <input
            type="text"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Написать заводчику..."
            className="flex-1 h-11 px-4 rounded-full bg-lapki-card border border-black/[0.06] dark:border-white/[0.12] text-[14px] text-lapki-ink outline-none"
          />
          <button
            type="submit"
            aria-label="Отправить"
            className="w-11 h-11 rounded-full bg-lapki-accent text-white flex items-center justify-center shrink-0 active:scale-95 transition-transform"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}
