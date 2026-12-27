import React from 'react';
import { AvatarId, MemberStatus } from '../types/chat';
import { getAvatarMeta } from '../data/avatars';

interface AvatarIconProps {
  avatarId: AvatarId;
  size?: 'xs' | 'sm' | 'md' | 'lg' | 'xl' | '2xl';
  status?: MemberStatus;
  statusBorderColor?: string;
  dimmed?: boolean;
  className?: string;
  alt?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarIconProps['size']>, string> = {
  xs: 'w-6 h-6',
  sm: 'w-8 h-8',
  md: 'w-10 h-10',
  lg: 'w-12 h-12',
  xl: 'w-16 h-16',
  '2xl': 'w-20 h-20',
};

const STATUS_DOT_SIZES: Record<NonNullable<AvatarIconProps['size']>, string> = {
  xs: 'w-2 h-2 border-[1.5px]',
  sm: 'w-2.5 h-2.5 border-2',
  md: 'w-3 h-3 border-2',
  lg: 'w-3.5 h-3.5 border-[2.5px]',
  xl: 'w-4 h-4 border-[3px]',
  '2xl': 'w-5 h-5 border-[3px]',
};

function renderCharacterSvg(avatarId: AvatarId) {
  switch (avatarId) {
    case 'fox':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#FF7A59" />
          <circle cx="32" cy="40" r="24" fill="#FF967A" opacity="0.35" />
          {/* Ears */}
          <polygon points="14,26 17,10 29,21" fill="#D94E28" />
          <polygon points="50,26 47,10 35,21" fill="#D94E28" />
          <polygon points="17,23 19,14 26,20" fill="#FFE8DF" />
          <polygon points="47,23 45,14 38,20" fill="#FFE8DF" />
          {/* Head */}
          <ellipse cx="32" cy="36" rx="19" ry="16" fill="#E85D35" />
          {/* Cheeks */}
          <path d="M13 37 Q22 33 32 45 Q42 33 51 37 Q48 52 32 52 Q16 52 13 37 Z" fill="#FFF3ED" />
          {/* Eyes */}
          <circle cx="24" cy="34" r="2.7" fill="#1E1F22" />
          <circle cx="40" cy="34" r="2.7" fill="#1E1F22" />
          <circle cx="25" cy="33" r="0.9" fill="#FFFFFF" />
          <circle cx="41" cy="33" r="0.9" fill="#FFFFFF" />
          {/* Nose & smile */}
          <ellipse cx="32" cy="41" rx="3.2" ry="2.2" fill="#1E1F22" />
          <path d="M29 45 Q32 48 35 45" stroke="#1E1F22" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'frog':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#90E0EF" />
          <circle cx="32" cy="44" r="20" fill="#CAF0F8" opacity="0.45" />
          {/* Eye bumps */}
          <circle cx="22" cy="24" r="7.5" fill="#4AD295" />
          <circle cx="42" cy="24" r="7.5" fill="#4AD295" />
          {/* Face */}
          <ellipse cx="32" cy="38" rx="20" ry="15" fill="#4AD295" />
          <ellipse cx="32" cy="43" rx="14" ry="9" fill="#B7F4D8" />
          {/* Eyes */}
          <circle cx="22" cy="24" r="4.6" fill="#FFFFFF" />
          <circle cx="42" cy="24" r="4.6" fill="#FFFFFF" />
          <circle cx="22.8" cy="24" r="2.5" fill="#1E1F22" />
          <circle cx="42.8" cy="24" r="2.5" fill="#1E1F22" />
          <circle cx="23.6" cy="23" r="0.9" fill="#FFFFFF" />
          <circle cx="43.6" cy="23" r="0.9" fill="#FFFFFF" />
          {/* Blush & smile */}
          <ellipse cx="18" cy="38" rx="3.2" ry="1.8" fill="#FF8FA3" opacity="0.7" />
          <ellipse cx="46" cy="38" rx="3.2" ry="1.8" fill="#FF8FA3" opacity="0.7" />
          <path d="M26 39 Q32 44 38 39" stroke="#1B4332" strokeWidth="2.2" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'duck':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#4A67FF" />
          {/* Tuft */}
          <path d="M29 14 Q32 8 36 14 Q39 11 38 17 L27 17 Z" fill="#FFD166" />
          {/* Head */}
          <circle cx="32" cy="36" r="18" fill="#FFD166" />
          {/* Cool Sunglasses */}
          <rect x="16" y="27" width="14" height="9" rx="3" fill="#18191C" />
          <rect x="34" y="27" width="14" height="9" rx="3" fill="#18191C" />
          <rect x="29" y="30" width="6" height="2.4" fill="#18191C" />
          <line x1="19" y1="30" x2="23" y2="33" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />
          <line x1="37" y1="30" x2="41" y2="33" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />
          {/* Beak */}
          <ellipse cx="32" cy="42" rx="9" ry="5" fill="#F97316" />
          <path d="M26 42 Q32 45 38 42" stroke="#9A3412" strokeWidth="1.5" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'bunny':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#FFC857" />
          {/* Ears */}
          <ellipse cx="23" cy="18" rx="5.5" ry="12" transform="rotate(-10 23 18)" fill="#FF6B9D" />
          <ellipse cx="41" cy="18" rx="5.5" ry="12" transform="rotate(10 41 18)" fill="#FF6B9D" />
          <ellipse cx="23" cy="19" rx="2.6" ry="7.5" transform="rotate(-10 23 19)" fill="#FBCFE8" />
          <ellipse cx="41" cy="19" rx="2.6" ry="7.5" transform="rotate(10 41 19)" fill="#FBCFE8" />
          {/* Head */}
          <ellipse cx="32" cy="40" rx="17" ry="15" fill="#FF6B9D" />
          <ellipse cx="32" cy="44" rx="10" ry="7" fill="#FBCFE8" />
          {/* Eyes */}
          <circle cx="25" cy="37" r="2.6" fill="#1E1F22" />
          <circle cx="39" cy="37" r="2.6" fill="#1E1F22" />
          <circle cx="25.8" cy="36.2" r="0.9" fill="#FFFFFF" />
          <circle cx="39.8" cy="36.2" r="0.9" fill="#FFFFFF" />
          {/* Nose & cheeks */}
          <polygon points="30,41 34,41 32,43.5" fill="#9D174D" />
          <path d="M29 45 Q32 47.5 35 45" stroke="#9D174D" strokeWidth="1.6" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'bot':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#34D399" />
          {/* Antenna */}
          <line x1="32" y1="11" x2="32" y2="19" stroke="#1E293B" strokeWidth="2.8" strokeLinecap="round" />
          <circle cx="32" cy="10" r="3.4" fill="#FBBF24" />
          {/* Bot chassis */}
          <rect x="14" y="19" width="36" height="29" rx="8" fill="#3B82F6" />
          <rect x="18" y="23" width="28" height="21" rx="5" fill="#1E293B" />
          {/* Glowing screen eyes */}
          <rect x="22" y="29" width="6" height="7" rx="3" fill="#67E8F9" />
          <rect x="36" y="29" width="6" height="7" rx="3" fill="#67E8F9" />
          {/* Digital smile */}
          <path d="M26 39 Q32 42 38 39" stroke="#67E8F9" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          {/* Side headphones/bolts */}
          <rect x="10" y="28" width="4" height="11" rx="2" fill="#1E293B" />
          <rect x="50" y="28" width="4" height="11" rx="2" fill="#1E293B" />
        </svg>
      );

    case 'cat':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#6D597A" />
          {/* Ears */}
          <polygon points="15,28 17,12 29,22" fill="#232428" />
          <polygon points="49,28 47,12 35,22" fill="#232428" />
          <polygon points="18,25 19,16 26,22" fill="#F4A261" opacity="0.8" />
          <polygon points="46,25 45,16 38,22" fill="#F4A261" opacity="0.8" />
          {/* Head */}
          <ellipse cx="32" cy="37" rx="18" ry="15" fill="#232428" />
          {/* Gold Eyes */}
          <ellipse cx="24" cy="35" rx="3.4" ry="3.8" fill="#FDE68A" />
          <ellipse cx="40" cy="35" rx="3.4" ry="3.8" fill="#FDE68A" />
          <ellipse cx="24" cy="35" rx="1.4" ry="2.7" fill="#111214" />
          <ellipse cx="40" cy="35" rx="1.4" ry="2.7" fill="#111214" />
          {/* Nose & Whiskers */}
          <polygon points="30,40 34,40 32,42.5" fill="#F4A261" />
          <line x1="12" y1="38" x2="20" y2="39" stroke="#949BA4" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="12" y1="42" x2="20" y2="41.5" stroke="#949BA4" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="44" y1="39" x2="52" y2="38" stroke="#949BA4" strokeWidth="1.2" strokeLinecap="round" />
          <line x1="44" y1="41.5" x2="52" y2="42" stroke="#949BA4" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      );

    case 'shiba':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#2A9D8F" />
          {/* Ears */}
          <polygon points="14,27 18,12 28,21" fill="#E07A2E" />
          <polygon points="50,27 46,12 36,21" fill="#E07A2E" />
          {/* Head */}
          <ellipse cx="32" cy="36" rx="18.5" ry="16" fill="#F4A261" />
          {/* White Cream Face Mask */}
          <path d="M15 37 Q24 34 32 42 Q40 34 49 37 Q46 51 32 52 Q18 51 15 37 Z" fill="#FFF8EC" />
          {/* Eyebrows */}
          <ellipse cx="24" cy="29" rx="2.6" ry="1.5" fill="#FFF8EC" />
          <ellipse cx="40" cy="29" rx="2.6" ry="1.5" fill="#FFF8EC" />
          {/* Eyes */}
          <circle cx="24" cy="34" r="2.5" fill="#1E1F22" />
          <circle cx="40" cy="34" r="2.5" fill="#1E1F22" />
          <circle cx="24.8" cy="33.2" r="0.8" fill="#FFFFFF" />
          <circle cx="40.8" cy="33.2" r="0.8" fill="#FFFFFF" />
          {/* Nose & happy mouth */}
          <ellipse cx="32" cy="40" rx="3" ry="2" fill="#1E1F22" />
          <path d="M28.5 44 Q32 47 35.5 44" stroke="#1E1F22" strokeWidth="1.8" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'owl':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#5865F2" />
          {/* Ear tufts */}
          <polygon points="15,24 17,14 26,20" fill="#312E81" />
          <polygon points="49,24 47,14 38,20" fill="#312E81" />
          {/* Body/Head */}
          <ellipse cx="32" cy="37" rx="18" ry="17" fill="#4338CA" />
          <ellipse cx="32" cy="46" rx="11" ry="8" fill="#C7D2FE" />
          {/* Glasses circles */}
          <circle cx="23.5" cy="33" r="7.5" fill="#FFFFFF" stroke="#FBBF24" strokeWidth="2.2" />
          <circle cx="40.5" cy="33" r="7.5" fill="#FFFFFF" stroke="#FBBF24" strokeWidth="2.2" />
          <line x1="31" y1="33" x2="33" y2="33" stroke="#FBBF24" strokeWidth="2.2" />
          {/* Pupils */}
          <circle cx="24" cy="33" r="3" fill="#1E1F22" />
          <circle cx="40" cy="33" r="3" fill="#1E1F22" />
          <circle cx="25" cy="32" r="1" fill="#FFFFFF" />
          <circle cx="41" cy="32" r="1" fill="#FFFFFF" />
          {/* Beak */}
          <polygon points="29,38 35,38 32,43" fill="#F59E0B" />
        </svg>
      );

    case 'axolotl':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#EC4899" />
          {/* Gill fronds left */}
          <path d="M16 28 L8 24 M15 34 L6 34 M16 40 L9 44" stroke="#FB7185" strokeWidth="4.2" strokeLinecap="round" />
          {/* Gill fronds right */}
          <path d="M48 28 L56 24 M49 34 L58 34 M48 40 L55 44" stroke="#FB7185" strokeWidth="4.2" strokeLinecap="round" />
          {/* Head */}
          <ellipse cx="32" cy="36" rx="18" ry="15" fill="#FBCFE8" />
          {/* Eyes */}
          <circle cx="24" cy="34" r="2.7" fill="#1E1F22" />
          <circle cx="40" cy="34" r="2.7" fill="#1E1F22" />
          <circle cx="24.8" cy="33.2" r="0.9" fill="#FFFFFF" />
          <circle cx="40.8" cy="33.2" r="0.9" fill="#FFFFFF" />
          {/* Cheeks & smile */}
          <ellipse cx="20" cy="39" rx="2.8" ry="1.6" fill="#F472B6" opacity="0.65" />
          <ellipse cx="44" cy="39" rx="2.8" ry="1.6" fill="#F472B6" opacity="0.65" />
          <path d="M27 40 Q32 44 37 40" stroke="#831843" strokeWidth="2" strokeLinecap="round" fill="none" />
        </svg>
      );

    case 'bear':
      return (
        <svg viewBox="0 0 64 64" className="w-full h-full" aria-hidden="true">
          <circle cx="32" cy="32" r="32" fill="#818CF8" />
          {/* Ears */}
          <circle cx="18" cy="22" r="6" fill="#92400E" />
          <circle cx="46" cy="22" r="6" fill="#92400E" />
          <circle cx="18" cy="22" r="3" fill="#FDE68A" />
          <circle cx="46" cy="22" r="3" fill="#FDE68A" />
          {/* Head */}
          <circle cx="32" cy="37" r="17" fill="#B45309" />
          {/* Muzzle */}
          <ellipse cx="32" cy="42" rx="8" ry="6.5" fill="#FDE68A" />
          {/* Eyes */}
          <circle cx="25" cy="34" r="2.5" fill="#1E1F22" />
          <circle cx="39" cy="34" r="2.5" fill="#1E1F22" />
          <circle cx="25.8" cy="33.2" r="0.8" fill="#FFFFFF" />
          <circle cx="39.8" cy="33.2" r="0.8" fill="#FFFFFF" />
          {/* Nose & smile */}
          <ellipse cx="32" cy="40" rx="3" ry="2" fill="#1E1F22" />
          <path d="M29 44 Q32 46.5 35 44" stroke="#1E1F22" strokeWidth="1.7" strokeLinecap="round" fill="none" />
        </svg>
      );
  }
}

export const AvatarIcon: React.FC<AvatarIconProps> = ({
  avatarId,
  size = 'md',
  status,
  statusBorderColor = '#2B2D31',
  dimmed = false,
  className = '',
  alt,
}) => {
  const meta = getAvatarMeta(avatarId);

  return (
    <div
      className={`relative inline-flex shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
      role="img"
      aria-label={alt ?? `${meta.name} avatar`}
    >
      <div
        className={`w-full h-full rounded-full overflow-hidden transition-opacity duration-150 ${
          dimmed ? 'opacity-45 grayscale-[25%]' : 'opacity-100'
        }`}
      >
        {renderCharacterSvg(meta.id)}
      </div>

      {status && (
        <span
          title={status === 'online' ? 'Online' : 'Offline'}
          style={{ borderColor: statusBorderColor }}
          className={`absolute -bottom-0.5 -right-0.5 rounded-full ${STATUS_DOT_SIZES[size]} ${
            status === 'online' ? 'bg-[#23A55A]' : 'bg-[#80848E]'
          }`}
        />
      )}
    </div>
  );
};
