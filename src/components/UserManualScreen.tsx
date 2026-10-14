import React from 'react';
import {
  BookOpen,
  Rss,
  Star,
  ArrowUp,
  RotateCw,
  Clock,
  Shield,
  Smartphone,
  CheckCircle2,
} from 'lucide-react';

export const UserManualScreen: React.FC = () => {
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full space-y-6">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <BookOpen className="w-5 h-5 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h2 className="text-xl font-bold tracking-tight text-[#1C1B1F] dark:text-[#E6E1E5]">
            User Manual
          </h2>
        </div>
        <p className="text-xs text-[#79747E] dark:text-[#938F99]">
          Comprehensive guide to using ShNews on Android
        </p>
      </div>

      {/* 1. Feed Management */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/20 text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center justify-center shrink-0">
            <Rss className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            1. Subscribing to Feeds
          </h3>
        </div>

        <ul className="text-xs text-[#79747E] dark:text-[#938F99] space-y-2 leading-relaxed">
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">Discover Curated Feeds:</strong> Tap "+ Add" to browse 33 curated, high-quality open feeds across Tech, Satire, Productivity, NBA Basketball, Football & Cricket, Economics, and Global Science with instant one-tap subscription.
          </li>
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">Add by URL:</strong> Open the sidebar navigation drawer and tap <span className="font-semibold text-[#2F6FDE] dark:text-[#7AA7F5]">+ Add</span> or tap the blue plus button on an empty landing screen. Enter any standard RSS 2.0 or Atom 1.0 feed URL.
          </li>
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">Import OPML:</strong> Inside "Add by URL", tap "Select OPML File to Import" to bulk import all your subscriptions directly from an OPML or XML file.
          </li>
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">Mark All as Read:</strong> Tap the check icon next to any source in the navigation drawer or use the "Mark Read" button when viewing a specific source.
          </li>
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">OPML Export:</strong> In Feed Management under "Manage Feeds", you can export your feed collection to standard OPML format anytime.
          </li>
        </ul>
      </section>

      {/* 2. Reading Articles & Gestures */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/20 text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            2. Reading & Gesture Navigation
          </h3>
        </div>

        <ul className="text-xs text-[#79747E] dark:text-[#938F99] space-y-2 leading-relaxed">
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">Full Text Loaded by Default:</strong> Full article text, rich typography, and images are loaded and rendered by default directly from cache without requiring external WebViews or page frames.
          </li>
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">Swipe Between Articles:</strong> Swipe left anywhere on the screen to advance to the next article. Swipe right to return to the previous article.
          </li>
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">Search in Starred:</strong> The search bar is reserved exclusively for the Starred screen to search through your saved bookmarks.
          </li>
        </ul>
      </section>

      {/* 3. Star Protection & 5-Day Cleanup */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-500 flex items-center justify-center shrink-0">
            <Star className="w-4 h-4 fill-amber-400" />
          </div>
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            3. Star Protection & 5-Day Cleanup
          </h3>
        </div>

        <ul className="text-xs text-[#79747E] dark:text-[#938F99] space-y-2 leading-relaxed">
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">Star Pill:</strong> Located directly above the article title. Tapping the star permanently shields the article from the automatic 5-day cleanup routine.
          </li>
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">The 5-Day Rule:</strong> Every 5 days, ShNews deletes cached articles where <code className="px-1 py-0.5 rounded bg-black/5 dark:bg-white/5 font-mono text-[11px]">read = 1 AND starred = 0</code>.
          </li>
          <li>
            • <strong className="text-emerald-600 dark:text-emerald-400">Unread articles</strong> and <strong className="text-amber-500">starred articles</strong> are <span className="underline">never deleted</span>.
          </li>
          <li>
            • <strong className="text-[#1C1B1F] dark:text-[#E6E1E5]">Starred Sidebar View:</strong> Access the "Starred" screen from the navigation drawer. Tapping the star on any card in the Starred view unstars it in place, gracefully removing it from the list.
          </li>
        </ul>
      </section>

      {/* 4. Privacy & Offline Guarantee */}
      <section className="bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] rounded-[16px] p-5 space-y-3">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#1C1B1F] dark:text-[#E6E1E5]">
            4. Privacy & Zero Tracking
          </h3>
        </div>

        <p className="text-xs text-[#79747E] dark:text-[#938F99] leading-relaxed">
          ShNews does not require any account, email, or credentials. It has zero analytics, zero advertising trackers, and zero telemetry. All feeds, article contents, reading history, and bookmarks live exclusively on your device.
        </p>
      </section>
    </div>
  );
};
