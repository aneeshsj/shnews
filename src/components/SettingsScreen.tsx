import React, { useState, useEffect } from 'react';
import {
  Sun,
  Moon,
  Laptop,
  Trash2,
  Clock,
  Shield,
  RefreshCw,
  HardDrive,
  CheckCircle2,
  Sparkles,
  Sliders,
  Type,
  AlertTriangle,
} from 'lucide-react';
import { AppPreferences } from '../types';
import { dbService } from '../data/db';

interface SettingsScreenProps {
  prefs: AppPreferences;
  onUpdatePrefs: (updated: Partial<AppPreferences>) => void;
  onTriggerCleanup: () => Promise<{ deletedCount: number; preservedUnread: number; preservedStarred: number }>;
  onSimulateAgeAndCleanup: () => Promise<void>;
  onClearReadArticles: () => Promise<void>;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  prefs,
  onUpdatePrefs,
  onTriggerCleanup,
  onSimulateAgeAndCleanup,
  onClearReadArticles,
}) => {
  const [stats, setStats] = useState<{
    totalArticles: number;
    readArticles: number;
    unreadArticles: number;
    starredArticles: number;
    eligibleForCleanup: number;
    feedCount: number;
  }>({
    totalArticles: 0,
    readArticles: 0,
    unreadArticles: 0,
    starredArticles: 0,
    eligibleForCleanup: 0,
    feedCount: 0,
  });

  const [isCleaning, setIsCleaning] = useState(false);
  const [cleanupResult, setCleanupResult] = useState<string | null>(null);

  const loadStats = async () => {
    const s = await dbService.getStorageStats();
    setStats(s);
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleRunCleanup = async () => {
    setIsCleaning(true);
    setCleanupResult(null);
    try {
      const res = await onTriggerCleanup();
      setCleanupResult(
        `Cleanup complete: ${res.deletedCount} read unstarred articles deleted. ${res.preservedUnread} unread & ${res.preservedStarred} starred articles protected.`
      );
      await loadStats();
    } catch {
      setCleanupResult('Cleanup failed to execute.');
    } finally {
      setIsCleaning(false);
    }
  };

  const handleSimulate = async () => {
    setIsCleaning(true);
    setCleanupResult(null);
    try {
      await onSimulateAgeAndCleanup();
      setCleanupResult('Simulation applied: read non-starred articles aged past 5 days and cleaned up.');
      await loadStats();
    } finally {
      setIsCleaning(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full space-y-6">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[#1C1B1F] dark:text-[#E6E1E5]">
          Settings
        </h2>
        <p className="text-xs text-[#79747E] dark:text-[#938F99] mt-0.5">
          Local device preferences and automatic cache governance
        </p>
      </div>

      {/* 1. Appearance / Theme */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            Appearance
          </h3>
        </div>

        <p className="text-xs text-[#79747E] dark:text-[#938F99]">
          Warm neutral background (#FAF9F5 light / #262624 dark) with primary blue.
        </p>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={() => onUpdatePrefs({ theme: 'light' })}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              prefs.theme === 'light'
                ? 'bg-[#2F6FDE] text-white shadow-xs font-bold'
                : 'border border-[#E8E6DF] dark:border-[#3D3D3A] text-[#79747E] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Light</span>
          </button>

          <button
            onClick={() => onUpdatePrefs({ theme: 'dark' })}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              prefs.theme === 'dark'
                ? 'bg-[#2F6FDE] text-white shadow-xs font-bold'
                : 'border border-[#E8E6DF] dark:border-[#3D3D3A] text-[#79747E] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark</span>
          </button>

          <button
            onClick={() => onUpdatePrefs({ theme: 'system' })}
            className={`py-2 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              prefs.theme === 'system'
                ? 'bg-[#2F6FDE] text-white shadow-xs font-bold'
                : 'border border-[#E8E6DF] dark:border-[#3D3D3A] text-[#79747E] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>System</span>
          </button>
        </div>
      </section>

      {/* 2. Text Scaling */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Type className="w-4 h-4 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            Reading Font Size
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['small', 'medium', 'large'] as const).map((size) => (
            <button
              key={size}
              onClick={() => onUpdatePrefs({ fontSize: size })}
              className={`py-2 px-3 rounded-xl text-xs font-semibold capitalize transition-all ${
                prefs.fontSize === size
                  ? 'bg-[#2F6FDE] dark:bg-[#7AA7F5] text-white dark:text-[#262624] shadow-xs font-bold'
                  : 'border border-[#E8E6DF] dark:border-[#3D3D3A] text-[#79747E] hover:text-[#1C1B1F] dark:hover:text-[#E6E1E5] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {size}
            </button>
          ))}
        </div>

        {/* Live Font Preview Box */}
        <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-[#E8E6DF] dark:border-[#3D3D3A] mt-2">
          <span className="text-[10px] uppercase font-semibold text-[#79747E] dark:text-[#938F99] block mb-1">
            Live Typography Preview ({prefs.fontSize}):
          </span>
          <p
            className="text-[#1C1B1F] dark:text-[#E6E1E5] transition-all"
            style={{
              fontSize:
                prefs.fontSize === 'small' ? '14px' : prefs.fontSize === 'large' ? '21px' : '17px',
              lineHeight:
                prefs.fontSize === 'small' ? '1.6' : prefs.fontSize === 'large' ? '1.8' : '1.7',
            }}
          >
            ShNews renders full article text natively without web page frames or trackers.
          </p>
        </div>
      </section>

      {/* 3. Automatic 5-Day Cleanup & Cache Governance (FR5) */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-4 space-y-4">
        <div className="flex items-center gap-2">
          <Clock className="w-4 h-4 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            Automatic 5-Day Cleanup (FR5)
          </h3>
        </div>

        <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-[#E8E6DF] dark:border-[#3D3D3A] space-y-1.5 text-xs text-[#79747E] dark:text-[#938F99]">
          <p className="font-semibold text-[#1C1B1F] dark:text-[#E6E1E5]">
            Database Policy:
          </p>
          <code className="block p-2 rounded-lg bg-black/10 dark:bg-black/30 font-mono text-[11px] text-[#2F6FDE] dark:text-[#7AA7F5]">
            DELETE FROM articles WHERE read = 1 AND starred = 0 AND age &gt; 5 days;
          </code>
          <p>
            • <strong className="text-emerald-600 dark:text-emerald-400">Unread</strong> articles are never deleted.
          </p>
          <p>
            • <strong className="text-amber-600 dark:text-amber-400">Starred</strong> articles are permanently protected from cleanup.
          </p>
          <p>• Feeds and subscription URLs are never removed.</p>
        </div>

        {/* Current Database Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
            <span className="text-xs text-[#79747E] dark:text-[#938F99] block">Total</span>
            <span className="text-base font-bold tabular-nums text-[#1C1B1F] dark:text-[#E6E1E5]">
              {stats.totalArticles}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
            <span className="text-xs text-emerald-600 dark:text-emerald-400 block">Unread (Safe)</span>
            <span className="text-base font-bold tabular-nums text-[#1C1B1F] dark:text-[#E6E1E5]">
              {stats.unreadArticles}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
            <span className="text-xs text-amber-500 block">Starred (Safe)</span>
            <span className="text-base font-bold tabular-nums text-[#1C1B1F] dark:text-[#E6E1E5]">
              {stats.starredArticles}
            </span>
          </div>

          <div className="p-2.5 rounded-xl bg-black/5 dark:bg-white/5">
            <span className="text-xs text-red-500 block">Cleanup Eligible</span>
            <span className="text-base font-bold tabular-nums text-[#1C1B1F] dark:text-[#E6E1E5]">
              {stats.eligibleForCleanup}
            </span>
          </div>
        </div>

        {cleanupResult && (
          <div className="p-3 rounded-xl bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/20 border border-[#2F6FDE]/20 text-xs text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{cleanupResult}</span>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2 pt-1">
          <button
            onClick={handleRunCleanup}
            disabled={isCleaning}
            className="flex-1 py-2.5 px-3 rounded-xl text-xs font-semibold text-white bg-[#2F6FDE] hover:bg-[#255bc2] dark:bg-[#7AA7F5] dark:text-[#1C1B1F] active:scale-95 transition-all disabled:opacity-50 flex items-center justify-center gap-2"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isCleaning ? 'animate-spin' : ''}`} />
            <span>Run 5-Day Cleanup</span>
          </button>

          <button
            onClick={handleSimulate}
            disabled={isCleaning}
            className="py-2.5 px-3 rounded-xl text-xs font-semibold border border-[#E8E6DF] dark:border-[#3D3D3A] text-[#1C1B1F] dark:text-[#E6E1E5] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all"
            title="Simulate 5 days passing to test the deletion of read unstarred items"
          >
            Simulate 5 Days Later
          </button>
        </div>
      </section>

      {/* 4. Concurrency & Network */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-4 space-y-3">
        <div className="flex items-center gap-2">
          <Sliders className="w-4 h-4 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            Network & Performance (NFR)
          </h3>
        </div>

        <div className="space-y-3 pt-1">
          <div className="flex items-center justify-between">
            <div>
              <span className="text-xs font-semibold text-[#1C1B1F] dark:text-[#E6E1E5] block">
                Parallel Fetch Concurrency
              </span>
              <span className="text-[11px] text-[#79747E] dark:text-[#938F99]">
                Max 4 concurrent background worker threads per spec
              </span>
            </div>
            <span className="px-2.5 py-1 rounded-lg bg-black/5 dark:bg-white/5 font-mono text-xs font-bold text-[#2F6FDE] dark:text-[#7AA7F5]">
              {prefs.maxConcurrentFetches} concurrent
            </span>
          </div>

          <div className="flex items-center justify-between pt-2 border-t border-[#E8E6DF] dark:border-[#3D3D3A]">
            <div>
              <span className="text-xs font-semibold text-[#1C1B1F] dark:text-[#E6E1E5] block">
                Load Images On Reload Only
              </span>
              <span className="text-[11px] text-[#79747E] dark:text-[#938F99]">
                Fetches text first; images downloaded only when tapping Reload
              </span>
            </div>
            <button
              onClick={() =>
                onUpdatePrefs({ loadImagesOnReloadOnly: !prefs.loadImagesOnReloadOnly })
              }
              className={`w-11 h-6 rounded-full transition-colors relative ${
                prefs.loadImagesOnReloadOnly
                  ? 'bg-[#2F6FDE] dark:bg-[#7AA7F5]'
                  : 'bg-neutral-300 dark:bg-neutral-700'
              }`}
            >
              <span
                className={`block w-4 h-4 rounded-full bg-white transition-transform ${
                  prefs.loadImagesOnReloadOnly ? 'translate-x-6' : 'translate-x-1'
                }`}
              />
            </button>
          </div>
        </div>
      </section>

      {/* 5. Danger Zone */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-red-200 dark:border-red-950/40 rounded-[16px] p-4 space-y-3">
        <div className="flex items-center gap-2 text-red-600 dark:text-red-400">
          <Trash2 className="w-4 h-4" />
          <h3 className="text-sm font-bold">Storage Management</h3>
        </div>

        <p className="text-xs text-[#79747E] dark:text-[#938F99]">
          Remove all read articles right now, keeping only unread and starred items.
        </p>

        <button
          onClick={async () => {
            if (window.confirm('Delete all read articles now? (Starred articles will remain safe)')) {
              await onClearReadArticles();
              await loadStats();
            }
          }}
          className="py-2 px-3 rounded-xl border border-red-300 dark:border-red-800 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 active:scale-95 transition-all"
        >
          Purge Read Articles Now
        </button>
      </section>
    </div>
  );
};
