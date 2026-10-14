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
      className="group relative cursor-pointer bg-white dark:bg-[#2F2F2D] border border-[#E8E6DF] dark:border-[#3D3D3A] hover:border-[#2F6FDE]/50 dark:hover:border-[#7AA7F5]/50 rounded-[16px] p-4 transition-all duration-150 hover:shadow-xs active:scale-[0.995] flex flex-col justify-between"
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

        {/* Heading: titleMedium per BRD */}
        <h2
          className={`text-[15px] sm:text-base leading-snug tracking-tight mb-2 ${
            isUnread
              ? 'font-bold text-[#1C1B1F] dark:text-[#E6E1E5]'
              : 'font-normal text-[#1C1B1F]/80 dark:text-[#E6E1E5]/80'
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

      {/* Footer row: source (start/bottom-left) and date (end/bottom-right) in labelSmall per FR2 */}
      <footer className="flex items-center justify-between pt-2 border-t border-[#E8E6DF]/60 dark:border-[#3D3D3A]/60 text-xs text-[#79747E] dark:text-[#938F99]">
        <span className="font-medium truncate max-w-[65%] text-[#1C1B1F]/90 dark:text-[#E6E1E5]/90">
          {article.feedName || 'Feed'}
        </span>
        <span className="shrink-0 text-[11px] tabular-nums">
          {article.date}
        </span>
      </footer>
    </article>
  );
};
