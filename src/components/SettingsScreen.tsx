import React, { useState, useEffect } from 'react';
import {
  Sun,
  Moon,
  Laptop,
  Trash2,
  HardDrive,
  RotateCcw,
  Type,
  CheckCircle2,
} from 'lucide-react';
import { AppPreferences } from '../types';
import { dbService } from '../data/db';

interface SettingsScreenProps {
  prefs: AppPreferences;
  onUpdatePrefs: (updated: Partial<AppPreferences>) => void;
  onClearReadArticles: () => Promise<void>;
  onResetAllData: () => Promise<void>;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  prefs,
  onUpdatePrefs,
  onClearReadArticles,
  onResetAllData,
}) => {
  const [stats, setStats] = useState<{
    totalArticles: number;
    readArticles: number;
    unreadArticles: number;
    starredArticles: number;
    feedCount: number;
  }>({
    totalArticles: 0,
    readArticles: 0,
    unreadArticles: 0,
    starredArticles: 0,
    feedCount: 0,
  });

  const [actionMessage, setActionMessage] = useState<string | null>(null);
  const [isResetting, setIsResetting] = useState(false);
  const [showResetConfirm, setShowResetConfirm] = useState(false);

  const loadStats = async () => {
    const s = await dbService.getStorageStats();
    setStats({
      totalArticles: s.totalArticles,
      readArticles: s.readArticles,
      unreadArticles: s.unreadArticles,
      starredArticles: s.starredArticles,
      feedCount: s.feedCount,
    });
  };

  useEffect(() => {
    loadStats();
  }, []);

  const handleClearRead = async () => {
    await onClearReadArticles();
    await loadStats();
    setActionMessage('Read articles purged. Unread and starred items protected.');
    setTimeout(() => setActionMessage(null), 3000);
  };

  const handleConfirmReset = async () => {
    setIsResetting(true);
    setShowResetConfirm(false);
    try {
      await onResetAllData();
      await loadStats();
      setActionMessage('App reset to clean state: 0 subscriptions and 0 articles.');
      setTimeout(() => setActionMessage(null), 3500);
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full space-y-6 pb-[calc(120px+env(safe-area-inset-bottom,24px))]">
      <div>
        <h2 className="text-xl font-bold tracking-tight text-[#141413] dark:text-[#FAF9F5]">
          Settings
        </h2>
        <p className="text-xs text-[#79747E] dark:text-[#938F99] mt-0.5">
          Local device preferences and storage controls
        </p>
      </div>

      {actionMessage && (
        <div className="p-3 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-semibold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{actionMessage}</span>
        </div>
      )}

      {/* 1. Appearance / Theme */}
      <section className="bg-white dark:bg-[#30302E] border border-[#E8E6DC] dark:border-[#3F3E3A] rounded-[20px] p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-2">
          <Sun className="w-4 h-4 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h3 className="text-sm font-bold text-[#141413] dark:text-[#FAF9F5]">
            Appearance
          </h3>
        </div>

        <p className="text-xs text-[#79747E] dark:text-[#938F99]">
          Warm neutral palette with blue primary accent.
        </p>

        <div className="grid grid-cols-3 gap-2 pt-1">
          <button
            onClick={() => onUpdatePrefs({ theme: 'light' })}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              prefs.theme === 'light'
                ? 'bg-[#2F6FDE] text-white shadow-xs font-bold'
                : 'border border-[#E8E6DC] dark:border-[#3F3E3A] text-[#79747E] hover:text-[#141413] dark:hover:text-[#FAF9F5] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Light</span>
          </button>

          <button
            onClick={() => onUpdatePrefs({ theme: 'dark' })}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              prefs.theme === 'dark'
                ? 'bg-[#2F6FDE] text-white shadow-xs font-bold'
                : 'border border-[#E8E6DC] dark:border-[#3F3E3A] text-[#79747E] hover:text-[#141413] dark:hover:text-[#FAF9F5] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dark</span>
          </button>

          <button
            onClick={() => onUpdatePrefs({ theme: 'system' })}
            className={`py-2.5 px-3 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
              prefs.theme === 'system'
                ? 'bg-[#2F6FDE] text-white shadow-xs font-bold'
                : 'border border-[#E8E6DC] dark:border-[#3F3E3A] text-[#79747E] hover:text-[#141413] dark:hover:text-[#FAF9F5] hover:bg-black/5 dark:hover:bg-white/5'
            }`}
          >
            <Laptop className="w-3.5 h-3.5" />
            <span>System</span>
          </button>
        </div>
      </section>

      {/* 2. Text Scaling */}
      <section className="bg-white dark:bg-[#30302E] border border-[#E8E6DC] dark:border-[#3F3E3A] rounded-[20px] p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-2">
          <Type className="w-4 h-4 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h3 className="text-sm font-bold text-[#141413] dark:text-[#FAF9F5]">
            Reading Font Size
          </h3>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {(['small', 'medium', 'large'] as const).map((size) => (
            <button
              key={size}
              onClick={() => onUpdatePrefs({ fontSize: size })}
              className={`py-2.5 px-3 rounded-xl text-xs font-semibold capitalize transition-all ${
                prefs.fontSize === size
                  ? 'bg-[#2F6FDE] dark:bg-[#7AA7F5] text-white dark:text-[#262624] shadow-xs font-bold'
                  : 'border border-[#E8E6DC] dark:border-[#3F3E3A] text-[#79747E] hover:text-[#141413] dark:hover:text-[#FAF9F5] hover:bg-black/5 dark:hover:bg-white/5'
              }`}
            >
              {size}
            </button>
          ))}
        </div>

        {/* Live Font Preview Box */}
        <div className="p-3.5 rounded-xl bg-black/5 dark:bg-white/5 border border-[#E8E6DC] dark:border-[#3F3E3A] mt-2">
          <span className="text-[10px] uppercase font-semibold text-[#79747E] dark:text-[#938F99] block mb-1">
            Live Typography Preview ({prefs.fontSize}):
          </span>
          <p
            className="text-[#141413] dark:text-[#FAF9F5] transition-all"
            style={{
              fontSize:
                prefs.fontSize === 'small' ? '14px' : prefs.fontSize === 'large' ? '20px' : '16px',
              lineHeight:
                prefs.fontSize === 'small' ? '1.6' : prefs.fontSize === 'large' ? '1.8' : '1.7',
            }}
          >
            ShNews displays clean typography rendered in Playpen Sans.
          </p>
        </div>
      </section>

      {/* 3. Storage & Data Management */}
      <section className="bg-white dark:bg-[#30302E] border border-[#E8E6DC] dark:border-[#3F3E3A] rounded-[20px] p-5 space-y-4 shadow-xs">
        <div className="flex items-center gap-2">
          <HardDrive className="w-4 h-4 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h3 className="text-sm font-bold text-[#141413] dark:text-[#FAF9F5]">
            Storage & Data
          </h3>
        </div>

        {/* Current Database Metrics */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5">
            <span className="text-[11px] text-[#79747E] dark:text-[#938F99] block">Subscriptions</span>
            <span className="text-base font-bold tabular-nums text-[#141413] dark:text-[#FAF9F5]">
              {stats.feedCount}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5">
            <span className="text-[11px] text-[#79747E] dark:text-[#938F99] block">Articles</span>
            <span className="text-base font-bold tabular-nums text-[#141413] dark:text-[#FAF9F5]">
              {stats.totalArticles}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5">
            <span className="text-[11px] text-emerald-600 dark:text-emerald-400 block">Unread</span>
            <span className="text-base font-bold tabular-nums text-[#141413] dark:text-[#FAF9F5]">
              {stats.unreadArticles}
            </span>
          </div>

          <div className="p-3 rounded-xl bg-black/5 dark:bg-white/5">
            <span className="text-[11px] text-amber-500 block">Starred</span>
            <span className="text-base font-bold tabular-nums text-[#141413] dark:text-[#FAF9F5]">
              {stats.starredArticles}
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-[#E8E6DC] dark:border-[#3F3E3A] flex flex-col sm:flex-row gap-2">
          <button
            onClick={handleClearRead}
            className="flex-1 py-2.5 px-3 rounded-xl border border-[#E8E6DC] dark:border-[#3F3E3A] text-xs font-semibold text-[#141413] dark:text-[#FAF9F5] hover:bg-black/5 dark:hover:bg-white/5 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <Trash2 className="w-3.5 h-3.5 text-amber-500" />
            <span>Clear Read Articles</span>
          </button>

          <button
            onClick={() => setShowResetConfirm(true)}
            className="py-2.5 px-3 rounded-xl border border-red-300 dark:border-red-900/50 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 active:scale-95 transition-all flex items-center justify-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset All Data</span>
          </button>
        </div>
      </section>

      {/* Reset Confirmation Dialog */}
      {showResetConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setShowResetConfirm(false)}
          />
          <div className="relative z-10 w-full max-w-xs bg-[#FAF9F5] dark:bg-[#262624] text-[#141413] dark:text-[#FAF9F5] rounded-[24px] shadow-2xl border border-[#E8E6DC] dark:border-[#3F3E3A] p-5 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 text-red-500 mx-auto flex items-center justify-center">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-bold">Reset App State?</h3>
              <p className="text-xs text-[#79747E] dark:text-[#938F99] mt-1">
                This will delete all subscriptions, articles, and cache, restoring the clean reset state.
              </p>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setShowResetConfirm(false)}
                className="flex-1 py-2 px-3 rounded-xl border border-[#E8E6DC] dark:border-[#3F3E3A] text-xs font-semibold text-[#79747E] hover:text-[#141413] dark:hover:text-[#FAF9F5]"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmReset}
                disabled={isResetting}
                className="flex-1 py-2 px-3 rounded-xl bg-red-500 text-white text-xs font-bold hover:bg-red-600 transition-colors disabled:opacity-50"
              >
                {isResetting ? 'Resetting...' : 'Reset Now'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
