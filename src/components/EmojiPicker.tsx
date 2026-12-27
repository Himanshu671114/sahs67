import React, { useEffect, useRef, useState } from 'react';

interface EmojiPickerProps {
  onSelect: (emoji: string) => void;
  onClose: () => void;
}

const EMOJI_CATEGORIES: { label: string; emojis: string[] }[] = [
  {
    label: 'Smileys',
    emojis: [
      '😀', '😂', '🥹', '😊', '😎', '🤩', '🥳', '🤔',
      '😅', '😭', '🤯', '😴', '🫡', '🤝', '🫶', '🙏',
    ],
  },
  {
    label: 'Study',
    emojis: [
      '📚', '✏️', '📝', '💻', '🧪', '📐', '🎓', '📌',
      '📅', '⏰', '💡', '🔍', '📊', '🗂️', '☕', '🎧',
    ],
  },
  {
    label: 'React',
    emojis: [
      '👍', '👎', '🔥', '✨', '💯', '🎉', '🙌', '👏',
      '❤️', '💙', '✅', '⚡', '🚀', '👀', '💬', '🏆',
    ],
  },
];

export const EmojiPicker: React.FC<EmojiPickerProps> = ({
  onSelect,
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState(0);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, [onClose]);

  const currentCategory = EMOJI_CATEGORIES[activeTab];

  return (
    <div
      ref={containerRef}
      role="dialog"
      aria-label="Emoji picker"
      className="absolute bottom-full right-0 mb-3 w-72 rounded-xl bg-[#2B2D31] border border-white/[0.08] shadow-2xl overflow-hidden z-40 animate-modal-in"
    >
      {/* Category tabs */}
      <div className="flex items-center gap-1 p-1.5 bg-[#1E1F22] border-b border-white/[0.06]">
        {EMOJI_CATEGORIES.map((category, idx) => (
          <button
            key={category.label}
            type="button"
            onClick={() => setActiveTab(idx)}
            className={`flex-1 py-1.5 px-2 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
              activeTab === idx
                ? 'bg-[#383A40] text-[#F2F3F5]'
                : 'text-[#949BA4] hover:text-[#DBDEE1]'
            }`}
          >
            {category.label}
          </button>
        ))}
      </div>

      {/* Emoji grid */}
      <div className="p-2.5 grid grid-cols-8 gap-1">
        {currentCategory.emojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onSelect(emoji)}
            aria-label={`Insert ${emoji}`}
            className="flex h-8 w-8 items-center justify-center rounded-lg text-lg hover:bg-[#383A40] active:scale-90 transition-all cursor-pointer"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
};
