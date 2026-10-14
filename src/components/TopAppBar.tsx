import React from 'react';
import { Menu, ArrowLeft, RotateCw, Sparkles, Star, Search, RefreshCw } from 'lucide-react';
import { ScreenType } from '../types';

interface TopAppBarProps {
  currentScreen: ScreenType;
  title: string;
  subtitle?: string;
  isSyncing?: boolean;
  onOpenDrawer: () => void;
  onNavigateBack: () => void;
  onRefresh?: () => void;
  isStarredView?: boolean;
  onQuickToggleStarred?: () => void;
  onReloadArticleImages?: () => void;
  isReloadingArticle?: boolean;
}

export const TopAppBar: React.FC<TopAppBarProps> = ({
  currentScreen,
  title,
  subtitle,
  isSyncing = false,
  onOpenDrawer,
  onNavigateBack,
  onRefresh,
  isStarredView,
  onQuickToggleStarred,
  onReloadArticleImages,
  isReloadingArticle = false,
}) => {
  const isLanding = currentScreen === 'landing';

  return (
    <header className="sticky top-0 z-30 w-full h-14 bg-[#FAF9F5] dark:bg-[#262624] border-b border-[#E8E6DF] dark:border-[#3D3D3A] transition-colors select-none">
      <div className="max-w-4xl mx-auto h-full px-3 flex items-center justify-between gap-2">
        {/* Navigation Action Zone */}
        <div className="flex items-center gap-2 min-w-0">
          {isLanding ? (
            <button
              onClick={onOpenDrawer}
              aria-label="Open navigation drawer"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#1C1B1F] dark:text-[#E6E1E5] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all"
            >
              <Menu className="w-5 h-5" />
            </button>
          ) : (
            <button
              onClick={onNavigateBack}
              aria-label="Navigate back"
              className="w-10 h-10 rounded-full flex items-center justify-center text-[#1C1B1F] dark:text-[#E6E1E5] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
          )}

          {/* Title Area */}
          <div className="flex flex-col min-w-0">
            <h1 className="text-base font-semibold text-[#1C1B1F] dark:text-[#E6E1E5] truncate leading-tight tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <span className="text-[11px] text-[#79747E] dark:text-[#938F99] truncate">
                {subtitle}
              </span>
            )}
          </div>
        </div>

        {/* Contextual Action Zone */}
        <div className="flex items-center gap-1 shrink-0">
          {isLanding && (
            <>
              {onQuickToggleStarred && (
                <button
                  onClick={onQuickToggleStarred}
                  aria-label="Starred articles"
                  className={`w-10 h-10 rounded-full flex items-center justify-center transition-colors ${
                    isStarredView
                      ? 'text-[#2F6FDE] dark:text-[#7AA7F5] bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/15'
                      : 'text-[#1C1B1F] dark:text-[#E6E1E5] hover:bg-black/5 dark:hover:bg-white/5'
                  }`}
                  title="Starred articles"
                >
                  <Star className={`w-4 h-4 ${isStarredView ? 'fill-current' : ''}`} />
                </button>
              )}

              {onRefresh && (
                <button
                  onClick={onRefresh}
                  disabled={isSyncing}
                  aria-label="Refresh feeds"
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[#1C1B1F] dark:text-[#E6E1E5] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all disabled:opacity-50"
                  title="Refresh all feeds (max 4 concurrent)"
                >
                  <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin text-[#2F6FDE] dark:text-[#7AA7F5]' : ''}`} />
                </button>
              )}
            </>
          )}

          {currentScreen === 'article' && onReloadArticleImages && (
            <button
              onClick={onReloadArticleImages}
              disabled={isReloadingArticle}
              aria-label="Reload article and load images"
              className="h-9 px-3 rounded-full flex items-center gap-1.5 text-xs font-medium text-[#2F6FDE] dark:text-[#7AA7F5] bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/15 hover:bg-[#2F6FDE]/20 active:scale-95 transition-all disabled:opacity-50"
              title="Re-fetch article to load images (FR4)"
            >
              <RotateCw className={`w-3.5 h-3.5 ${isReloadingArticle ? 'animate-spin' : ''}`} />
              <span>{isReloadingArticle ? 'Reloading...' : 'Reload Images'}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
