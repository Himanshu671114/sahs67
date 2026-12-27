import { AvatarOption } from '../types/chat';

export const PREDEFINED_AVATARS: readonly AvatarOption[] = [
  {
    id: 'fox',
    name: 'Rusty Fox',
    bgColor: '#FF7A59',
    accentColor: '#FFE8DF',
    tagline: 'Quick on the reply',
  },
  {
    id: 'frog',
    name: 'Mint Frog',
    bgColor: '#7BDFF2',
    accentColor: '#2EC4B6',
    tagline: 'Chill study vibes',
  },
  {
    id: 'duck',
    name: 'Sunny Duck',
    bgColor: '#4A67FF',
    accentColor: '#FFD166',
    tagline: 'Cool under pressure',
  },
  {
    id: 'bunny',
    name: 'Berry Bunny',
    bgColor: '#FFC857',
    accentColor: '#FF6B9D',
    tagline: 'Always energized',
  },
  {
    id: 'bot',
    name: 'Pixel Bot',
    bgColor: '#6EE7B7',
    accentColor: '#3B82F6',
    tagline: 'Late-night coder',
  },
  {
    id: 'cat',
    name: 'Midnight Cat',
    bgColor: '#6D597A',
    accentColor: '#FDE68A',
    tagline: 'Quietly observant',
  },
  {
    id: 'shiba',
    name: 'Toast Shiba',
    bgColor: '#38B2AC',
    accentColor: '#F6AD55',
    tagline: 'Loyal teammate',
  },
  {
    id: 'owl',
    name: 'Indigo Owl',
    bgColor: '#5865F2',
    accentColor: '#E0E7FF',
    tagline: 'Quiz prep champion',
  },
  {
    id: 'axolotl',
    name: 'Coral Axolotl',
    bgColor: '#F472B6',
    accentColor: '#FDF2F8',
    tagline: 'Good mood energy',
  },
  {
    id: 'bear',
    name: 'Honey Bear',
    bgColor: '#818CF8',
    accentColor: '#B45309',
    tagline: 'Steady and reliable',
  },
] as const;

export function getAvatarMeta(avatarId: string): AvatarOption {
  return (
    PREDEFINED_AVATARS.find((item) => item.id === avatarId) ??
    PREDEFINED_AVATARS[0]
  );
}
