import React, { useState, useRef, useMemo } from 'react';
import {
  X,
  Plus,
  Rss,
  Trash2,
  AlertCircle,
  Download,
  Upload,
  CheckCircle2,
  Sparkles,
  Search,
  Check,
  ChevronDown,
  ChevronUp,
  Pencil,
} from 'lucide-react';
import { FeedEntity } from '../types';
import { parseOpml } from '../utils/opmlParser';
import { CURATED_FEEDS } from '../data/db';

type CategoryType = 'News' | 'Economics' | 'Productivity' | 'Technology' | 'Sports' | 'Satire';

const ACCORDION_CATEGORIES: CategoryType[] = [
  'Technology',
  'News',
  'Economics',
  'Productivity',
  'Sports',
  'Satire',
];

interface FeedManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  feeds: FeedEntity[];
  onAddFeed: (url: string, name?: string) => Promise<boolean>;
  onDeleteFeed: (feedId: string) => Promise<void>;
  onRenameFeed: (feedId: string, newName: string) => Promise<void>;
  onImportOpml: (feeds: { title: string; xmlUrl: string }[]) => Promise<number>;
  isAdding: boolean;
}

export const FeedManagementModal: React.FC<FeedManagementModalProps> = ({
  isOpen,
  onClose,
  feeds,
  onAddFeed,
  onDeleteFeed,
  onRenameFeed,
  onImportOpml,
  isAdding,
}) => {
  const [feedUrl, setFeedUrl] = useState('');
  const [feedName, setFeedName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'discover' | 'add' | 'manage'>('discover');
  const [discoverSearch, setDiscoverSearch] = useState('');
  const [subscribingUrl, setSubscribingUrl] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Rename states in "My Feeds"
  const [editingFeedId, setEditingFeedId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  // Accordion open/close state for Discover categories
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    Technology: true,
    News: true,
    Economics: false,
    Productivity: false,
    Sports: false,
    Satire: false,
  });

  const toggleAccordion = (cat: string) => {
    setOpenAccordions((prev) => ({
      ...prev,
      [cat]: !prev[cat],
    }));
  };

  // Set of subscribed URLs for fast lookup
  const subscribedUrlSet = useMemo(() => {
    return new Set(feeds.map((f) => f.url.toLowerCase()));
  }, [feeds]);

  // Grouped curated feeds by accordion category with search filtering
  const categorizedFeeds = useMemo(() => {
    const q = discoverSearch.trim().toLowerCase();
    const grouped: Record<CategoryType, typeof CURATED_FEEDS> = {
      Technology: [],
      News: [],
      Economics: [],
      Productivity: [],
      Sports: [],
      Satire: [],
    };

    CURATED_FEEDS.forEach((feed) => {
      const matchesSearch =
        !q ||
        feed.name.toLowerCase().includes(q) ||
        feed.description.toLowerCase().includes(q) ||
        feed.category.toLowerCase().includes(q);

      if (matchesSearch) {
        if (grouped[feed.category]) {
          grouped[feed.category].push(feed);
        }
      }
    });

    return grouped;
  }, [discoverSearch]);

  // Total matching discover feeds
  const totalMatchingDiscover = useMemo(() => {
    return Object.values(categorizedFeeds).reduce((sum, list) => sum + list.length, 0);
  }, [categorizedFeeds]);

  // ALL hooks defined above. Safe to do conditional return now.
  if (!isOpen) return null;

  const handleSubscribePreset = async (preset: { name: string; url: string }) => {
    if (subscribedUrlSet.has(preset.url.toLowerCase())) return;
    setErrorMessage(null);
    setSuccessMessage(null);
    setSubscribingUrl(preset.url);

    try {
      const success = await onAddFeed(preset.url, preset.name);
      if (success) {
        setSuccessMessage(`Subscribed to ${preset.name}!`);
        setTimeout(() => setSuccessMessage(null), 3000);
      } else {
        setErrorMessage(`Could not reach feed for ${preset.name}.`);
      }
    } finally {
      setSubscribingUrl(null);
    }
  };

  const handleSubmitCustomUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    const trimmedUrl = feedUrl.trim();
    if (!trimmedUrl) {
      setErrorMessage('Please enter an RSS or Atom feed URL');
      return;
    }

    if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      setErrorMessage('URL must start with http:// or https://');
      return;
    }

    if (subscribedUrlSet.has(trimmedUrl.toLowerCase())) {
      setErrorMessage('This feed is already added.');
      return;
    }

    const success = await onAddFeed(trimmedUrl, feedName.trim() || undefined);
    if (success) {
      setFeedUrl('');
      setFeedName('');
      onClose();
    } else {
      setErrorMessage('Failed to fetch or parse this feed. Please verify the URL.');
    }
  };

  const handleStartRename = (feed: FeedEntity) => {
    setEditingFeedId(feed.id);
    setEditingName(feed.name);
  };

  const handleSaveRename = async (feedId: string) => {
    if (!editingName.trim()) return;
    await onRenameFeed(feedId, editingName.trim());
    setEditingFeedId(null);
    setEditingName('');
  };

  const handleCancelRename = () => {
    setEditingFeedId(null);
    setEditingName('');
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setErrorMessage(null);
    setSuccessMessage(null);
    setIsImporting(true);

    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const parsed = parseOpml(text);
        if (parsed.length === 0) {
          setErrorMessage('No valid RSS/Atom feed subscriptions found in this OPML file.');
          setIsImporting(false);
          return;
        }

        const count = await onImportOpml(parsed);
        setSuccessMessage(`Successfully imported ${count} feed${count === 1 ? '' : 's'} from OPML!`);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
      } catch (err: any) {
        setErrorMessage(`OPML import failed: ${err.message || 'Invalid file format'}`);
      } finally {
        setIsImporting(false);
      }
    };

    reader.onerror = () => {
      setErrorMessage('Failed to read the selected file.');
      setIsImporting(false);
    };

    reader.readAsText(file);
  };

  // Export OPML
  const handleExportOpml = () => {
    const opmlContent = `<?xml version="1.0" encoding="UTF-8"?>
<opml version="2.0">
  <head>
    <title>ShNews Subscriptions</title>
    <dateCreated>${new Date().toUTCString()}</dateCreated>
  </head>
  <body>
${feeds
  .map(
    (f) =>
      `    <outline text="${f.name.replace(/"/g, '&quot;')}" title="${f.name.replace(
        /"/g,
        '&quot;'
      )}" type="rss" xmlUrl="${f.url.replace(/"/g, '&quot;')}" htmlUrl="${(
        f.siteUrl || f.url
      ).replace(/"/g, '&quot;')}" />`
  )
  .join('\n')}
  </body>
</opml>`;

    const blob = new Blob([opmlContent], { type: 'text/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `shnews_feeds_${Date.now()}.opml`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-xs transition-opacity"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Modal Dialog */}
      <div className="relative z-10 w-full max-w-xl bg-[#FAF9F5] dark:bg-[#262624] text-[#1C1B1F] dark:text-[#E6E1E5] rounded-[24px] shadow-2xl border border-[#E8E6DF] dark:border-[#3D3D3A] overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8E6DF] dark:border-[#3D3D3A] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Rss className="w-5 h-5 text-[#2F6FDE] dark:text-[#7AA7F5]" />
            <h2 className="text-base font-bold">Feed Subscriptions</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#79747E] dark:text-[#938F99] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher: Discover Feeds, Add by URL & OPML, Manage */}
        <div className="px-5 pt-3 border-b border-[#E8E6DF] dark:border-[#3D3D3A] flex gap-2 overflow-x-auto shrink-0">
          <button
            onClick={() => setActiveTab('discover')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-all flex items-center gap-1.5 shrink-0 ${
              activeTab === 'discover'
                ? 'border-[#2F6FDE] dark:border-[#7AA7F5] text-[#2F6FDE] dark:text-[#7AA7F5]'
                : 'border-transparent text-[#79747E] dark:text-[#938F99] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5]'
            }`}
          >
            <Sparkles className="w-3.5 h-3.5" />
            <span>Discover ({CURATED_FEEDS.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('add')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-all shrink-0 ${
              activeTab === 'add'
                ? 'border-[#2F6FDE] dark:border-[#7AA7F5] text-[#2F6FDE] dark:text-[#7AA7F5]'
                : 'border-transparent text-[#79747E] dark:text-[#938F99] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5]'
            }`}
          >
            Add by URL & OPML
          </button>
          <button
            onClick={() => setActiveTab('manage')}
            className={`pb-2.5 px-2 text-xs font-semibold border-b-2 transition-all shrink-0 ${
              activeTab === 'manage'
                ? 'border-[#2F6FDE] dark:border-[#7AA7F5] text-[#2F6FDE] dark:text-[#7AA7F5]'
                : 'border-transparent text-[#79747E] dark:text-[#938F99] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5]'
            }`}
          >
            My Feeds ({feeds.length})
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-5 overflow-y-auto space-y-4 flex-1 min-h-0">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/20 text-red-600 dark:text-red-400 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {successMessage && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-emerald-600 dark:text-emerald-400 text-xs flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{successMessage}</span>
            </div>
          )}

          {/* TAB 1: DISCOVER FEEDS (ACCORDIONS: Technology, News, Economics, Productivity, Sports, Satire) */}
          {activeTab === 'discover' && (
            <div className="space-y-4">
              {/* Search Bar within Discover */}
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-[#79747E] dark:text-[#938F99] absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Filter discover feeds (e.g. Distrowatch, Cricket, Basketball, Economics)..."
                  value={discoverSearch}
                  onChange={(e) => setDiscoverSearch(e.target.value)}
                  className="w-full pl-8 pr-3 py-2 rounded-xl border border-[#E8E6DF] dark:border-[#3D3D3A] bg-white dark:bg-[#2F2F2D] text-xs text-[#1C1B1F] dark:text-[#E6E1E5] placeholder-[#79747E] focus:outline-hidden focus:ring-2 focus:ring-[#2F6FDE]"
                />
              </div>

              {totalMatchingDiscover === 0 ? (
                <p className="text-xs text-center py-6 text-[#79747E] dark:text-[#938F99]">
                  No matching feeds found for "{discoverSearch}".
                </p>
              ) : (
                <div className="space-y-3">
                  {ACCORDION_CATEGORIES.map((category) => {
                    const categoryFeeds = categorizedFeeds[category] || [];
                    if (categoryFeeds.length === 0) return null;

                    const isOpenAccordion = Boolean(
                      discoverSearch.trim() || openAccordions[category]
                    );

                    return (
                      <div
                        key={category}
                        className="rounded-2xl border border-[#E8E6DF] dark:border-[#3D3D3A] overflow-hidden bg-white/60 dark:bg-[#2F2F2D]/60 shadow-xs"
                      >
                        {/* Accordion Header */}
                        <button
                          type="button"
                          onClick={() => toggleAccordion(category)}
                          className="w-full px-4 py-3 bg-black/[0.03] dark:bg-white/[0.03] hover:bg-black/5 dark:hover:bg-white/5 flex items-center justify-between transition-colors text-left select-none"
                        >
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold tracking-tight text-[#1C1B1F] dark:text-[#E6E1E5]">
                              {category}
                            </span>
                            <span className="text-[10px] font-semibold text-[#79747E] dark:text-[#938F99] px-2 py-0.5 rounded-full bg-black/5 dark:bg-white/5">
                              {categoryFeeds.length}
                            </span>
                          </div>
                          {isOpenAccordion ? (
                            <ChevronUp className="w-4 h-4 text-[#79747E] dark:text-[#938F99]" />
                          ) : (
                            <ChevronDown className="w-4 h-4 text-[#79747E] dark:text-[#938F99]" />
                          )}
                        </button>

                        {/* Accordion Content */}
                        {isOpenAccordion && (
                          <div className="p-3 space-y-2.5 divide-y divide-[#E8E6DF]/60 dark:divide-[#3D3D3A]/60">
                            {categoryFeeds.map((preset) => {
                              const isSubscribed = subscribedUrlSet.has(preset.url.toLowerCase());
                              const isCurrentSubscribing = subscribingUrl === preset.url;

                              return (
                                <div
                                  key={preset.url}
                                  className="pt-2.5 first:pt-0 flex items-center justify-between gap-3"
                                >
                                  {/* Clean Source Info: No type bubble clutter, easy to read */}
                                  <div className="min-w-0 flex-1">
                                    <h4 className="text-xs font-bold text-[#1C1B1F] dark:text-[#E6E1E5] truncate mb-0.5">
                                      {preset.name}
                                    </h4>
                                    <p className="text-[11px] text-[#79747E] dark:text-[#938F99] line-clamp-2 leading-relaxed">
                                      {preset.description}
                                    </p>
                                  </div>

                                  <button
                                    onClick={() => handleSubscribePreset(preset)}
                                    disabled={isSubscribed || isCurrentSubscribing}
                                    className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 active:scale-95 ${
                                      isSubscribed
                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 cursor-default'
                                        : 'bg-[#2F6FDE] hover:bg-[#255bc2] dark:bg-[#7AA7F5] text-white dark:text-[#1C1B1F] shadow-xs'
                                    }`}
                                  >
                                    {isCurrentSubscribing ? (
                                      <span className="animate-spin text-[10px]">⏳</span>
                                    ) : isSubscribed ? (
                                      <>
                                        <Check className="w-3.5 h-3.5" />
                                        <span>Subscribed</span>
                                      </>
                                    ) : (
                                      <>
                                        <Plus className="w-3.5 h-3.5" />
                                        <span>Subscribe</span>
                                      </>
                                    )}
                                  </button>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ADD BY URL & IMPORT OPML */}
          {activeTab === 'add' && (
            <div className="space-y-5">
              <form onSubmit={handleSubmitCustomUrl} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-[#1C1B1F] dark:text-[#E6E1E5] mb-1.5">
                    RSS or Atom Feed URL *
                  </label>
                  <input
                    type="url"
                    required
                    placeholder="https://example.com/feed.xml"
                    value={feedUrl}
                    onChange={(e) => setFeedUrl(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6DF] dark:border-[#3D3D3A] bg-white dark:bg-[#2F2F2D] text-xs text-[#1C1B1F] dark:text-[#E6E1E5] focus:outline-hidden focus:ring-2 focus:ring-[#2F6FDE] dark:focus:ring-[#7AA7F5]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#1C1B1F] dark:text-[#E6E1E5] mb-1.5">
                    Custom Title (Optional)
                  </label>
                  <input
                    type="text"
                    placeholder="Leave blank to use feed's auto-detected title"
                    value={feedName}
                    onChange={(e) => setFeedName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E6DF] dark:border-[#3D3D3A] bg-white dark:bg-[#2F2F2D] text-xs text-[#1C1B1F] dark:text-[#E6E1E5] focus:outline-hidden focus:ring-2 focus:ring-[#2F6FDE] dark:focus:ring-[#7AA7F5]"
                  />
                </div>

                <button
                  type="submit"
                  disabled={isAdding}
                  className="w-full py-2.5 rounded-xl bg-[#2F6FDE] hover:bg-[#255bc2] dark:bg-[#7AA7F5] text-white dark:text-[#1C1B1F] text-xs font-bold transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {isAdding ? (
                    <span>Subscribing and fetching...</span>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Subscribe to Feed</span>
                    </>
                  )}
                </button>
              </form>

              {/* OPML Import Section */}
              <div className="pt-4 border-t border-[#E8E6DF] dark:border-[#3D3D3A] space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
                    Import Subscriptions (OPML)
                  </span>
                  <input
                    type="file"
                    ref={fileInputRef}
                    accept=".opml,.xml"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                </div>
                <p className="text-[11px] text-[#79747E] dark:text-[#938F99]">
                  Import your existing feed subscriptions from other RSS readers using a standard OPML file.
                </p>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={isImporting}
                  className="w-full py-2.5 px-3 rounded-xl border border-dashed border-[#2F6FDE]/50 dark:border-[#7AA7F5]/50 hover:bg-[#2F6FDE]/5 dark:hover:bg-[#7AA7F5]/10 text-xs font-semibold text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center justify-center gap-2 transition-all active:scale-95 disabled:opacity-50"
                >
                  <Upload className="w-4 h-4" />
                  <span>{isImporting ? 'Reading & importing OPML...' : 'Select OPML File to Import'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 3: MANAGE FEEDS (WITH RENAME/EDIT OPTION AHEAD OF TRASH BUTTON) */}
          {activeTab === 'manage' && (
            <div className="space-y-3">
              <div className="flex items-center justify-between pb-2 border-b border-[#E8E6DF] dark:border-[#3D3D3A]">
                <span className="text-xs font-semibold text-[#79747E] dark:text-[#938F99]">
                  Subscribed Feeds: {feeds.length}
                </span>
                {feeds.length > 0 && (
                  <button
                    onClick={handleExportOpml}
                    className="flex items-center gap-1 text-xs text-[#2F6FDE] dark:text-[#7AA7F5] hover:underline font-medium"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export OPML</span>
                  </button>
                )}
              </div>

              {feeds.length === 0 ? (
                <p className="text-xs text-center py-6 text-[#79747E] dark:text-[#938F99]">
                  No subscriptions yet. Discover feeds or add by URL.
                </p>
              ) : (
                <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                  {feeds.map((feed) => {
                    const isEditingThis = editingFeedId === feed.id;

                    return (
                      <div
                        key={feed.id}
                        className="p-3 rounded-xl border border-[#E8E6DF] dark:border-[#3D3D3A] bg-white dark:bg-[#2F2F2D] flex items-center justify-between gap-3"
                      >
                        {isEditingThis ? (
                          <div className="flex-1 flex items-center gap-2">
                            <input
                              type="text"
                              value={editingName}
                              onChange={(e) => setEditingName(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') handleSaveRename(feed.id);
                                if (e.key === 'Escape') handleCancelRename();
                              }}
                              autoFocus
                              className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-[#2F6FDE] bg-white dark:bg-[#262624] text-[#1C1B1F] dark:text-[#E6E1E5] focus:outline-hidden"
                            />
                            <button
                              onClick={() => handleSaveRename(feed.id)}
                              className="p-1.5 rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/20 active:scale-95"
                              title="Save name"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={handleCancelRename}
                              className="p-1.5 rounded-lg text-[#79747E] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95"
                              title="Cancel"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="min-w-0 flex-1">
                              <span className="text-xs font-bold text-[#1C1B1F] dark:text-[#E6E1E5] block truncate">
                                {feed.name}
                              </span>
                              <span className="text-[10px] text-[#79747E] dark:text-[#938F99] block truncate font-mono">
                                {feed.url}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              {/* Edit / Rename Button ahead of Trash */}
                              <button
                                onClick={() => handleStartRename(feed)}
                                className="p-2 rounded-lg text-[#79747E] dark:text-[#938F99] hover:text-[#2F6FDE] dark:hover:text-[#7AA7F5] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all"
                                title="Rename feed"
                                aria-label={`Rename ${feed.name}`}
                              >
                                <Pencil className="w-4 h-4" />
                              </button>

                              {/* Trash / Delete Button */}
                              <button
                                onClick={() => onDeleteFeed(feed.id)}
                                className="p-2 rounded-lg text-red-500 hover:bg-red-500/10 active:scale-95 transition-all"
                                title="Delete feed"
                                aria-label={`Delete ${feed.name}`}
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
