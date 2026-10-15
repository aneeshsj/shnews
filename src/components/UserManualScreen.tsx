import React from 'react';
import {
  BookOpen,
  Rss,
  Star,
  Shield,
  Smartphone,
} from 'lucide-react';

export const UserManualScreen: React.FC = () => {
  return (
    <div className="flex-1 overflow-y-auto px-4 py-6 max-w-2xl mx-auto w-full space-y-6 pb-[calc(120px+env(safe-area-inset-bottom,24px))]">
      <div>
        <div className="flex items-center gap-2 mb-1">
          <BookOpen className="w-5 h-5 text-[#2F6FDE] dark:text-[#7AA7F5]" />
          <h2 className="text-xl font-bold tracking-tight text-[#141413] dark:text-[#FAF9F5]">
            User Manual
          </h2>
        </div>
        <p className="text-xs text-[#79747E] dark:text-[#938F99]">
          Comprehensive guide to using ShNews
        </p>
      </div>

      {/* 1. Feed Management */}
      <section className="bg-white dark:bg-[#30302E] border border-[#E8E6DC] dark:border-[#3F3E3A] rounded-[20px] p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/20 text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center justify-center shrink-0">
            <Rss className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#141413] dark:text-[#FAF9F5]">
            1. Subscribing to Feeds
          </h3>
        </div>

        <ul className="text-xs text-[#79747E] dark:text-[#938F99] space-y-2 leading-relaxed">
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">Default Clean State:</strong> ShNews starts with zero subscriptions, giving you complete freedom to build your own personal feed collection.
          </li>
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">Add by URL:</strong> Tap the blue plus button on the home screen or open the sidebar drawer. Paste any RSS 2.0 or Atom feed URL (or even a website link with auto-discovery).
          </li>
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">Import OPML:</strong> Under "Add Feed", choose "Select OPML File to Import" to bulk migrate subscriptions from other RSS readers.
          </li>
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">OPML Export:</strong> In Feed Management under "My Feeds", tap "Export OPML" anytime to backup your subscriptions.
          </li>
        </ul>
      </section>

      {/* 2. Reading Articles & Gestures */}
      <section className="bg-white dark:bg-[#30302E] border border-[#E8E6DC] dark:border-[#3F3E3A] rounded-[20px] p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/20 text-[#2F6FDE] dark:text-[#7AA7F5] flex items-center justify-center shrink-0">
            <Smartphone className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#141413] dark:text-[#FAF9F5]">
            2. Reading & Gesture Navigation
          </h3>
        </div>

        <ul className="text-xs text-[#79747E] dark:text-[#938F99] space-y-2 leading-relaxed">
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">Enforced Full Article Publishing:</strong> ShNews enforces publishing of the complete article body and images by default. Tap "Load Full Article" to refresh full text and images from the original source webpage anytime.
          </li>
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">Native Clean Typography:</strong> Articles render cleanly in Playpen Sans with native block formatting.
          </li>
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">Horizontal Swipe Navigation:</strong> Swipe left anywhere on the screen to open the next article; swipe right to return to the previous article.
          </li>
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">Sidebar Drawer:</strong> Tap the top-left menu icon to navigate between All Articles, Starred bookmarks, Sources (+ Add / Manage Feeds), and Settings.
          </li>
        </ul>
      </section>

      {/* 3. Star Protection */}
      <section className="bg-white dark:bg-[#30302E] border border-[#E8E6DC] dark:border-[#3F3E3A] rounded-[20px] p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-amber-400/20 text-amber-500 flex items-center justify-center shrink-0">
            <Star className="w-4 h-4 fill-amber-400" />
          </div>
          <h3 className="text-sm font-bold text-[#141413] dark:text-[#FAF9F5]">
            3. Star Protection & Offline Caching
          </h3>
        </div>

        <ul className="text-xs text-[#79747E] dark:text-[#938F99] space-y-2 leading-relaxed">
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">Star Pill:</strong> Located directly above the article title. Tapping the star permanently shields the article from the automatic 5-day cleanup routine.
          </li>
          <li>
            • <strong className="text-[#141413] dark:text-[#FAF9F5]">Starred View:</strong> Access all your saved bookmarks anytime from the sidebar drawer or top bar star button.
          </li>
        </ul>
      </section>

      {/* 4. Privacy & Offline Guarantee */}
      <section className="bg-white dark:bg-[#30302E] border border-[#E8E6DC] dark:border-[#3F3E3A] rounded-[20px] p-5 space-y-3 shadow-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-xl bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
            <Shield className="w-4 h-4" />
          </div>
          <h3 className="text-sm font-bold text-[#141413] dark:text-[#FAF9F5]">
            4. Privacy & Zero Tracking
          </h3>
        </div>

        <p className="text-xs text-[#79747E] dark:text-[#938F99] leading-relaxed">
          ShNews operates completely locally. Zero accounts, zero analytics, zero telemetry. All articles, bookmarks, and preferences are stored securely on your device.
        </p>
      </section>
    </div>
  );
};
