export interface DefaultAvatar {
  id: string;
  label: string;
  url: string;
}

export const DEFAULT_AVATARS: DefaultAvatar[] = [
  { id: 'ivory-king', label: 'Ivory King', url: '/avatars/ivory-king.jpg' },
  { id: 'obsidian-queen', label: 'Obsidian Queen', url: '/avatars/obsidian-queen.jpg' },
  { id: 'cyber-knight', label: 'Cyber Knight', url: '/avatars/cyber-knight.jpg' },
  { id: 'ember-rook', label: 'Ember Rook', url: '/avatars/ember-rook.jpg' },
  { id: 'sakura-bishop', label: 'Sakura Bishop', url: '/avatars/sakura-bishop.jpg' },
  { id: 'mint-pawn', label: 'Mint Pawn', url: '/avatars/mint-pawn.jpg' },
  { id: 'frost-knight', label: 'Frost Knight', url: '/avatars/frost-knight.jpg' },
  { id: 'gold-king', label: 'Sun King', url: '/avatars/gold-king.jpg' },
  { id: 'ink-ronin', label: 'Ink Ronin', url: '/avatars/ink-ronin.jpg' },
  { id: 'carnival-queen', label: 'Wild Queen', url: '/avatars/carnival-queen.jpg' },
];

export const DEFAULT_WHITE_AVATAR = '/avatars/ivory-king.jpg';
export const DEFAULT_BLACK_AVATAR = '/avatars/obsidian-queen.jpg';
