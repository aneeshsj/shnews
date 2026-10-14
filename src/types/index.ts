export interface FeedEntity {
  id: string;
  url: string;
  name: string;
  siteUrl?: string;
  description?: string;
  iconUrl?: string;
  category?: string;
  lastFetchedAt?: number;
  itemCount?: number;
  unreadCount?: number;
  error?: string;
}

export interface ArticleEntity {
  id: string; // unique ID or guid/link hash
  feedId: string;
  feedName?: string;
  title: string;
  date: string; // formatted or ISO
  pubDateTimestamp: number;
  contentHtml: string;
  plainText?: string;
  fetchedAt: number; // timestamp in ms
  read: number; // 0 = unread, 1 = read
  starred: number; // 0 = not starred, 1 = starred
  link: string;
  author?: string;
  imagesLoaded?: boolean;
  images?: string[];
}

export type ContentBlockType = 'paragraph' | 'heading' | 'quote' | 'list' | 'image' | 'code';

export interface ContentBlock {
  type: ContentBlockType;
  text?: string;
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  items?: string[];
  ordered?: boolean;
  src?: string;
  alt?: string;
  caption?: string;
  language?: string;
}

export type ScreenType = 'landing' | 'article' | 'settings' | 'manual' | 'about';

export interface AppPreferences {
  theme: 'light' | 'dark' | 'system';
  maxConcurrentFetches: number;
  autoCleanupDays: number;
  loadImagesOnReloadOnly: boolean;
  lastCleanupTimestamp: number;
  fontSize: 'small' | 'medium' | 'large';
}
