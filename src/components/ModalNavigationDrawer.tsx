import React from 'react';
import {
  Rss,
  Star,
  Layers,
  Plus,
  Settings,
  BookOpen,
  Info,
  Trash2,
  X,
  CheckCheck,
} from 'lucide-react';
import { FeedEntity, ScreenType } from '../types';

interface ModalNavigationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  feeds: FeedEntity[];
  selectedFeedId: string; // 'all' | 'starred' | feedId
  unreadCountsByFeed: Record<string, number>;
  totalUnreadCount: number;
  starredCount: number;
  onSelectFeed: (feedId: string) => void;
  onSelectStarred: () => void;
  onSelectAll: () => void;
  onOpenAddFeed: (tab?: 'add' | 'manage') => void;
  onDeleteFeed: (feedId: string) => void;
  onMarkFeedAsRead: (feedId: string) => void;
  onNavigate: (screen: ScreenType) => void;
}

export const ModalNavigationDrawer: React.FC<ModalNavigationDrawerProps> = ({
  isOpen,
  onClose,
  feeds,
  selectedFeedId,
  unreadCountsByFeed,
  totalUnreadCount,
  starredCount,
  onSelectFeed,
  onSelectStarred,
  onSelectAll,
  onOpenAddFeed,
  onDeleteFeed,
  onMarkFeedAsRead,
  onNavigate,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex">
      {/* Backdrop scrim */}
      <div
        className="fixed inset-0 bg-black/40 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Drawer Container (Material 3 Modal Navigation Drawer) */}
      <aside className="relative z-10 w-[300px] max-w-[85vw] h-full bg-[#FAF9F5] dark:bg-[#262624] text-[#1C1B1F] dark:text-[#E6E1E5] flex flex-col shadow-2xl border-r border-[#E8E6DF] dark:border-[#3D3D3A] transform transition-transform duration-200 ease-out">
        {/* Drawer Header */}
        <div className="pt-[max(16px,env(safe-area-inset-top,16px))] pb-3.5 px-5 border-b border-[#E8E6DC] dark:border-[#3F3E3A] flex items-center justify-between shrink-0">
          <span className="text-xl font-bold tracking-tight text-[#2F6FDE] dark:text-[#7AA7F5]">
            ShNews
          </span>
          <button
            onClick={onClose}
            aria-label="Close navigation drawer"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#79747E] dark:text-[#938F99] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Navigation Content Area */}
        <div className="flex-1 flex flex-col min-h-0 px-3 py-3 space-y-3 overflow-hidden">
          {/* Primary Top Filters: All / Starred */}
          <div className="space-y-1 shrink-0">
            <button
              onClick={() => {
                onSelectAll();
                onClose();
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                selectedFeedId === 'all'
                  ? 'bg-[#2F6FDE]/15 dark:bg-[#7AA7F5]/20 text-[#2F6FDE] dark:text-[#7AA7F5]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5 text-[#1C1B1F] dark:text-[#E6E1E5]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Layers className="w-4 h-4" />
                <span>All Articles</span>
              </div>
              {totalUnreadCount > 0 && (
                <span className="text-xs px-2 py-0.5 rounded-full bg-[#2F6FDE] text-white dark:bg-[#7AA7F5] dark:text-[#262624] font-semibold tabular-nums">
                  {totalUnreadCount}
                </span>
              )}
            </button>

            {/* Starred Entry (FR4a) */}
            <button
              onClick={() => {
                onSelectStarred();
                onClose();
              }}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                selectedFeedId === 'starred'
                  ? 'bg-[#2F6FDE]/15 dark:bg-[#7AA7F5]/20 text-[#2F6FDE] dark:text-[#7AA7F5]'
                  : 'hover:bg-black/5 dark:hover:bg-white/5 text-[#1C1B1F] dark:text-[#E6E1E5]'
              }`}
            >
              <div className="flex items-center gap-3">
                <Star className="w-4 h-4 fill-amber-400 text-amber-500" />
                <span>Starred</span>
              </div>
              <span className="text-xs text-[#79747E] dark:text-[#938F99] tabular-nums font-medium">
                {starredCount}
              </span>
            </button>
          </div>

          {/* Sources Section with its OWN DEDICATED SCROLL CONTAINER */}
          <div className="pt-2 border-t border-[#E8E6DF] dark:border-[#3D3D3A] flex flex-col min-h-0 flex-1">
            <div className="flex items-center justify-between px-2 mb-2 shrink-0">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#79747E] dark:text-[#938F99]">
                Sources ({feeds.length})
              </span>
              <div className="flex items-center gap-2">
                {feeds.length > 0 && (
                  <button
                    onClick={() => {
                      onClose();
                      onOpenAddFeed('manage');
                    }}
                    className="text-xs font-medium text-[#79747E] dark:text-[#938F99] hover:text-[#2F6FDE] dark:hover:text-[#7AA7F5] transition-colors"
                    title="Manage and rename feeds"
                  >
                    Manage
                  </button>
                )}
                <button
                  onClick={() => {
                    onClose();
                    onOpenAddFeed('add');
                  }}
                  className="text-xs flex items-center gap-0.5 font-medium text-[#2F6FDE] dark:text-[#7AA7F5] hover:underline"
                  title="Add RSS / Atom feed"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add</span>
                </button>
              </div>
            </div>

            {feeds.length === 0 ? (
              <div className="p-3 text-center rounded-xl bg-black/5 dark:bg-white/5 shrink-0">
                <p className="text-xs text-[#79747E] dark:text-[#938F99]">No feeds added yet.</p>
                <button
                  onClick={() => {
                    onClose();
                    onOpenAddFeed('add');
                  }}
                  className="mt-2 text-xs font-semibold text-[#2F6FDE] dark:text-[#7AA7F5]"
                >
                  + Add your first feed
                </button>
              </div>
            ) : (
              /* Dedicated scroll area for Sources so it scrolls independently */
              <div className="flex-1 overflow-y-auto space-y-0.5 pr-1 min-h-0">
                {feeds.map((feed) => {
                  const isSelected = selectedFeedId === feed.id;
                  const unread = unreadCountsByFeed[feed.id] || 0;

                  return (
                    <div
                      key={feed.id}
                      className={`group flex items-center justify-between px-2.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                        isSelected
                          ? 'bg-[#2F6FDE]/15 dark:bg-[#7AA7F5]/20 text-[#2F6FDE] dark:text-[#7AA7F5]'
                          : 'hover:bg-black/5 dark:hover:bg-white/5 text-[#1C1B1F] dark:text-[#E6E1E5]'
                      }`}
                    >
                      <button
                        onClick={() => {
                          onSelectFeed(feed.id);
                          onClose();
                        }}
                        className="flex items-center gap-2 text-left min-w-0 flex-1 py-0.5"
                      >
                        <Rss className="w-3.5 h-3.5 shrink-0 opacity-70" />
                        <span className="truncate">{feed.name}</span>
                      </button>

                      <div className="flex items-center gap-1 shrink-0 pl-1">
                        {/* Mark Source Read button */}
                        {unread > 0 && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onMarkFeedAsRead(feed.id);
                            }}
                            className="p-1 text-[#79747E] hover:text-[#2F6FDE] dark:hover:text-[#7AA7F5] rounded transition-colors opacity-80 group-hover:opacity-100"
                            title={`Mark all in ${feed.name} as read`}
                            aria-label={`Mark all in ${feed.name} as read`}
                          >
                            <CheckCheck className="w-3.5 h-3.5" />
                          </button>
                        )}

                        {unread > 0 && (
                          <span className="px-1.5 py-0.2 text-[10px] rounded-full bg-black/10 dark:bg-white/10 tabular-nums">
                            {unread}
                          </span>
                        )}

                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            onDeleteFeed(feed.id);
                          }}
                          className="opacity-70 hover:opacity-100 p-1 hover:text-red-500 rounded transition-opacity"
                          title="Remove feed"
                          aria-label={`Remove ${feed.name}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Drawer Bottom Actions: Settings, User Manual, About / Info */}
        <div className="p-3 border-t border-[#E8E6DF] dark:border-[#3D3D3A] space-y-1 bg-[#FAF9F5] dark:bg-[#262624] shrink-0">
          <button
            onClick={() => {
              onClose();
              onNavigate('settings');
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 text-[#1C1B1F] dark:text-[#E6E1E5] transition-colors"
          >
            <Settings className="w-4 h-4 text-[#79747E] dark:text-[#938F99]" />
            <span>Settings</span>
          </button>

          <button
            onClick={() => {
              onClose();
              onNavigate('manual');
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 text-[#1C1B1F] dark:text-[#E6E1E5] transition-colors"
          >
            <BookOpen className="w-4 h-4 text-[#79747E] dark:text-[#938F99]" />
            <span>User Manual</span>
          </button>

          <button
            onClick={() => {
              onClose();
              onNavigate('about');
            }}
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-medium hover:bg-black/5 dark:hover:bg-white/5 text-[#1C1B1F] dark:text-[#E6E1E5] transition-colors"
          >
            <Info className="w-4 h-4 text-[#79747E] dark:text-[#938F99]" />
            <span>About / Info</span>
          </button>
        </div>
      </aside>
    </div>
  );
};
