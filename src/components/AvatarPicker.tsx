import React from 'react';
import { Check } from 'lucide-react';
import { PREDEFINED_AVATARS } from '../data/avatars';
import { AvatarId } from '../types/chat';
import { AvatarIcon } from './AvatarIcon';

interface AvatarPickerProps {
  selectedAvatarId: AvatarId;
  onSelect: (avatarId: AvatarId) => void;
  ringOffsetClass?: string;
}

export const AvatarPicker: React.FC<AvatarPickerProps> = ({
  selectedAvatarId,
  onSelect,
  ringOffsetClass = 'ring-offset-[#2B2D31]',
}) => {
  return (
    <div
      className="grid grid-cols-5 gap-2.5 sm:gap-3"
      role="radiogroup"
      aria-label="Choose a profile avatar"
    >
      {PREDEFINED_AVATARS.map((avatar) => {
        const isSelected = avatar.id === selectedAvatarId;
        return (
          <button
            key={avatar.id}
            type="button"
            role="radio"
            aria-checked={isSelected}
            aria-label={avatar.name}
            onClick={() => onSelect(avatar.id)}
            className={`group relative flex flex-col items-center justify-center rounded-xl p-2 transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5865F2] ${
              isSelected
                ? `bg-[#383A40] ring-2 ring-[#5865F2] ring-offset-2 ${ringOffsetClass} scale-[1.03]`
                : 'bg-[#1E1F22]/70 hover:bg-[#35373C] hover:scale-[1.02] active:scale-[0.98]'
            }`}
          >
            <div className="relative">
              <AvatarIcon avatarId={avatar.id} size="lg" />
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-[#5865F2] text-white shadow-sm"
                >
                  <Check className="h-3 w-3 stroke-[3]" />
                </span>
              )}
            </div>
            <span
              className={`mt-1.5 w-full truncate text-center text-[11px] font-medium transition-colors ${
                isSelected
                  ? 'text-[#F2F3F5]'
                  : 'text-[#949BA4] group-hover:text-[#DBDEE1]'
              }`}
            >
              {avatar.name.split(' ')[1] ?? avatar.name}
            </span>
          </button>
        );
      })}
    </div>
  );
};
