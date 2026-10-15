import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Plus,
  Rss,
  Trash2,
  AlertCircle,
  Download,
  Upload,
  CheckCircle2,
  Check,
  Pencil,
} from 'lucide-react';
import { FeedEntity } from '../types';
import { parseOpml } from '../utils/opmlParser';

interface FeedManagementModalProps {
  isOpen: boolean;
  onClose: () => void;
  feeds: FeedEntity[];
  onAddFeed: (url: string, name?: string) => Promise<boolean>;
  onDeleteFeed: (feedId: string) => Promise<void>;
  onRenameFeed: (feedId: string, newName: string) => Promise<void>;
  onImportOpml: (feeds: { title: string; xmlUrl: string }[]) => Promise<number>;
  isAdding: boolean;
  initialTab?: 'add' | 'manage';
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
  initialTab = 'add',
}) => {
  const [feedUrl, setFeedUrl] = useState('');
  const [feedName, setFeedName] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'add' | 'manage'>(initialTab);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Rename states in "My Feeds"
  const [editingFeedId, setEditingFeedId] = useState<string | null>(null);
  const [editingName, setEditingName] = useState('');

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
      setErrorMessage(null);
      setSuccessMessage(null);
    }
  }, [isOpen, initialTab]);

  if (!isOpen) return null;

  const handleSubmitCustomUrl = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);

    let trimmedUrl = feedUrl.trim();
    if (!trimmedUrl) {
      setErrorMessage('Please enter an RSS or Atom feed URL');
      return;
    }

    if (!trimmedUrl.startsWith('http://') && !trimmedUrl.startsWith('https://')) {
      trimmedUrl = `https://${trimmedUrl}`;
    }

    const alreadyExists = feeds.some(
      (f) => f.url.toLowerCase() === trimmedUrl.toLowerCase()
    );
    if (alreadyExists) {
      setErrorMessage('This feed is already added.');
      return;
    }

    const success = await onAddFeed(trimmedUrl, feedName.trim() || undefined);
    if (success) {
      setFeedUrl('');
      setFeedName('');
      setSuccessMessage('Successfully subscribed to feed!');
      setTimeout(() => {
        onClose();
      }, 600);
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
      <div className="relative z-10 w-full max-w-lg bg-[#FAF9F5] dark:bg-[#262624] text-[#1C1B1F] dark:text-[#E6E1E5] rounded-[24px] shadow-2xl border border-[#E8E6DF] dark:border-[#3D3D3A] overflow-hidden flex flex-col max-h-[88vh]">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#E8E6DF] dark:border-[#3D3D3A] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2">
            <Rss className="w-5 h-5 text-[#2F6FDE] dark:text-[#7AA7F5]" />
            <h2 className="text-base font-bold">Manage Feeds</h2>
          </div>
          <button
            onClick={onClose}
            aria-label="Close dialog"
            className="w-8 h-8 rounded-full flex items-center justify-center text-[#79747E] dark:text-[#938F99] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Tab Switcher: Add Feed, My Feeds */}
        <div className="px-5 pt-3 border-b border-[#E8E6DF] dark:border-[#3D3D3A] flex gap-2 shrink-0">
          <button
            onClick={() => setActiveTab('add')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all shrink-0 flex items-center gap-1.5 ${
              activeTab === 'add'
                ? 'border-[#2F6FDE] dark:border-[#7AA7F5] text-[#2F6FDE] dark:text-[#7AA7F5]'
                : 'border-transparent text-[#79747E] dark:text-[#938F99] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5]'
            }`}
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Feed</span>
          </button>
          <button
            onClick={() => setActiveTab('manage')}
            className={`pb-2.5 px-3 text-xs font-semibold border-b-2 transition-all shrink-0 flex items-center gap-1.5 ${
              activeTab === 'manage'
                ? 'border-[#2F6FDE] dark:border-[#7AA7F5] text-[#2F6FDE] dark:text-[#7AA7F5]'
                : 'border-transparent text-[#79747E] dark:text-[#938F99] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5]'
            }`}
          >
            <Rss className="w-3.5 h-3.5" />
            <span>My Feeds ({feeds.length})</span>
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

          {/* TAB: ADD BY URL & IMPORT OPML */}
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

          {/* TAB: MANAGE FEEDS */}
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
                <div className="text-center py-8 space-y-2">
                  <p className="text-xs text-[#79747E] dark:text-[#938F99]">
                    No feed subscriptions yet.
                  </p>
                  <button
                    onClick={() => setActiveTab('add')}
                    className="text-xs font-semibold text-[#2F6FDE] dark:text-[#7AA7F5] hover:underline"
                  >
                    + Add your first RSS or Atom feed
                  </button>
                </div>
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
