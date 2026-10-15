import React from 'react';
import { Star, CheckCircle, Clock } from 'lucide-react';
import { ArticleEntity } from '../types';

interface ArticleCardProps {
  article: ArticleEntity;
  onOpenArticle: (articleId: string) => void;
  onToggleStar: (articleId: string, e: React.MouseEvent) => void;
  showStarAlways?: boolean;
}

export const ArticleCard: React.FC<ArticleCardProps> = ({
  article,
  onOpenArticle,
  onToggleStar,
  showStarAlways = false,
}) => {
  const isUnread = article.read === 0;
  const isStarred = article.starred === 1;

  return (
    <article
      onClick={() => onOpenArticle(article.id)}
      className="group relative cursor-pointer bg-white dark:bg-[#30302E] border border-[#E8E6DC] dark:border-[#3F3E3A] hover:border-[#2F6FDE]/60 dark:hover:border-[#7AA7F5]/60 rounded-[20px] p-4 transition-all duration-150 hover:shadow-xs active:scale-[0.995] flex flex-col justify-between"
    >
      <div>
        {/* Top Header: Unread indicator & star toggle */}
        <div className="flex items-start justify-between gap-3 mb-1.5">
          <div className="flex items-center gap-2">
            {isUnread && (
              <span
                className="w-2 h-2 rounded-full bg-[#2F6FDE] dark:bg-[#7AA7F5] shrink-0"
                title="Unread article"
                aria-label="Unread"
              />
            )}
            {article.author && (
              <span className="text-[11px] text-[#79747E] dark:text-[#938F99] truncate max-w-[200px]">
                {article.author}
              </span>
            )}
          </div>

          {/* Star affordance on card */}
          {(showStarAlways || isStarred) && (
            <button
              type="button"
              onClick={(e) => onToggleStar(article.id, e)}
              className="p-1 rounded-full text-amber-500 hover:bg-amber-500/10 active:scale-90 transition-all shrink-0"
              title={isStarred ? 'Unstar article' : 'Star article to protect from 5-day cleanup'}
              aria-label={isStarred ? 'Unstar article' : 'Star article'}
            >
              <Star className={`w-4 h-4 ${isStarred ? 'fill-amber-400 text-amber-500' : 'text-neutral-400'}`} />
            </button>
          )}
        </div>

        {/* Heading: titleMedium */}
        <h2
          className={`text-[15px] sm:text-base leading-snug tracking-tight mb-2 ${
            isUnread
              ? 'font-bold text-[#141413] dark:text-[#FAF9F5]'
              : 'font-normal text-[#141413]/80 dark:text-[#FAF9F5]/80'
          }`}
          style={{ textWrap: 'balance' }}
        >
          {article.title}
        </h2>

        {/* Optional preview snippet if available */}
        {article.plainText && (
          <p className="text-xs text-[#79747E] dark:text-[#938F99] line-clamp-2 leading-relaxed mb-3">
            {article.plainText}
          </p>
        )}
      </div>

      {/* Footer row: source and date */}
      <footer className="flex items-center justify-between pt-2 border-t border-[#E8E6DC]/60 dark:border-[#3F3E3A]/60 text-xs text-[#79747E] dark:text-[#938F99]">
        <span className="font-medium truncate max-w-[65%] text-[#141413]/90 dark:text-[#FAF9F5]/90">
          {article.feedName || 'Feed'}
        </span>
        <span className="shrink-0 text-[11px] tabular-nums">
          {article.date}
        </span>
      </footer>
    </article>
  );
};
