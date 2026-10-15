import React, { useState, useEffect, useRef } from 'react';
import {
  Star,
  ChevronRight,
  ChevronLeft,
  Shield,
  Copy,
  Check,
} from 'lucide-react';
import { ArticleEntity, ContentBlock } from '../types';
import { parseHtmlToBlocks, stripHtmlTags } from '../utils/rssParser';
import { dbService } from '../data/db';

interface ArticleViewProps {
  article: ArticleEntity;
  previousArticle?: ArticleEntity | null;
  nextArticle?: ArticleEntity | null;
  onToggleStar: (articleId: string) => void;
  onLoadFullArticle?: () => Promise<void> | void;
  isLoadingFullArticle?: boolean;
  onPreviousArticle?: () => void;
  onNextArticle?: () => void;
  fontSize: 'small' | 'medium' | 'large';
}

export const ArticleView: React.FC<ArticleViewProps> = ({
  article,
  previousArticle,
  nextArticle,
  onToggleStar,
  onLoadFullArticle,
  isLoadingFullArticle = false,
  onPreviousArticle,
  onNextArticle,
  fontSize,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [touchStartX, setTouchStartX] = useState<number | null>(null);
  const [touchStartY, setTouchStartY] = useState<number | null>(null);
  const [swipeOffset, setSwipeOffset] = useState<number>(0);
  const [blocks, setBlocks] = useState<ContentBlock[]>([]);
  const [autoExtracted, setAutoExtracted] = useState<string | null>(null);
  const [isExtractingInternal, setIsExtractingInternal] = useState(false);
  const [copied, setCopied] = useState(false);

  const isExtracting = isLoadingFullArticle || isExtractingInternal;

  // Function to extract and enforce publishing the full article body and all images from source URL
  const executeLoadFullArticle = async () => {
    if (!article.link || isExtracting) return;
    if (onLoadFullArticle) {
      await onLoadFullArticle();
      return;
    }

    setIsExtractingInternal(true);
    try {
      const res = await fetch(`/api/extract-article?url=${encodeURIComponent(article.link)}`);
      if (res.ok) {
        const data = await res.json();
        if (data?.extractedHtml) {
          const updated: ArticleEntity = {
            ...article,
            contentHtml: data.extractedHtml,
            plainText: stripHtmlTags(data.extractedHtml).slice(0, 300),
            imagesLoaded: true,
          };
          await dbService.updateArticle(updated);
          setBlocks(parseHtmlToBlocks(data.extractedHtml, true));
        }
      }
    } catch (e) {
      console.error('Failed to load full article:', e);
    } finally {
      setIsExtractingInternal(false);
    }
  };

  // Enforce publishing of full article as the DEFAULT behavior
  useEffect(() => {
    const parsed = parseHtmlToBlocks(article.contentHtml, true);
    setBlocks(parsed);

    const isLikelySummary = !article.contentHtml || article.contentHtml.length < 900 || !article.imagesLoaded;
    if (article.link && isLikelySummary && autoExtracted !== article.id) {
      setAutoExtracted(article.id);
      executeLoadFullArticle();
    }
  }, [article.id, article.contentHtml, article.imagesLoaded, autoExtracted]);

  // Scroll to top when article changes
  useEffect(() => {
    if (containerRef.current) {
      containerRef.current.scrollTop = 0;
    }
    setSwipeOffset(0);
    setCopied(false);
  }, [article.id]);

  // Keyboard navigation: ArrowLeft (prev) and ArrowRight (next)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' && nextArticle && onNextArticle) {
        onNextArticle();
      } else if (e.key === 'ArrowLeft' && previousArticle && onPreviousArticle) {
        onPreviousArticle();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [nextArticle, previousArticle, onNextArticle, onPreviousArticle]);

  // Horizontal Swipe Gestures
  const handleTouchStart = (e: React.TouchEvent) => {
    setTouchStartX(e.touches[0].clientX);
    setTouchStartY(e.touches[0].clientY);
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartX === null || touchStartY === null) return;

    const currentX = e.touches[0].clientX;
    const currentY = e.touches[0].clientY;
    const diffX = touchStartX - currentX;
    const diffY = touchStartY - currentY;

    if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 15) {
      const maxOffset = 80;
      const clampedOffset = Math.max(-maxOffset, Math.min(maxOffset, -diffX * 0.4));
      setSwipeOffset(clampedOffset);
    }
  };

  const handleTouchEnd = (e: React.TouchEvent) => {
    if (touchStartX !== null && touchStartY !== null) {
      const touchEndX = e.changedTouches[0].clientX;
      const touchEndY = e.changedTouches[0].clientY;
      const diffX = touchStartX - touchEndX;
      const diffY = touchStartY - touchEndY;

      if (Math.abs(diffX) > 50 && Math.abs(diffX) > Math.abs(diffY)) {
        if (diffX > 0 && nextArticle && onNextArticle) {
          onNextArticle();
        } else if (diffX < 0 && previousArticle && onPreviousArticle) {
          onPreviousArticle();
        }
      }
    }

    setTouchStartX(null);
    setTouchStartY(null);
    setSwipeOffset(0);
  };

  const handleCopyLink = async () => {
    if (!article.link) return;
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(article.link);
      } else {
        const textarea = document.createElement('textarea');
        textarea.value = article.link;
        document.body.appendChild(textarea);
        textarea.select();
        document.execCommand('copy');
        document.body.removeChild(textarea);
      }
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const isStarred = article.starred === 1;

  const baseFontSize =
    fontSize === 'small' ? '14px' : fontSize === 'large' ? '21px' : '17px';
  const baseLineHeight =
    fontSize === 'small' ? '1.6' : fontSize === 'large' ? '1.8' : '1.7';
  const h2FontSize =
    fontSize === 'small' ? '18px' : fontSize === 'large' ? '26px' : '22px';
  const h3FontSize =
    fontSize === 'small' ? '16px' : fontSize === 'large' ? '22px' : '19px';

  return (
    <div
      ref={containerRef}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
      style={{
        transform: swipeOffset !== 0 ? `translateX(${swipeOffset}px)` : undefined,
        transition: swipeOffset === 0 ? 'transform 0.15s ease-out' : undefined,
      }}
      className="flex-1 overflow-y-auto px-4 py-5 max-w-3xl mx-auto w-full transition-colors select-text relative"
    >
      {/* 1. Date, Author & Star button row */}
      <div className="flex items-center justify-between pb-3 mb-4 border-b border-[#E8E6DC] dark:border-[#3F3E3A]">
        <div className="flex items-center gap-1.5 text-xs text-[#79747E] dark:text-[#938F99] truncate mr-2">
          <span>{article.date}</span>
          {article.author && (
            <>
              <span>·</span>
              <span className="truncate max-w-[150px]">{article.author}</span>
            </>
          )}
        </div>

        {/* Star Button */}
        <button
          onClick={() => onToggleStar(article.id)}
          className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium transition-all shrink-0 ${
            isStarred
              ? 'bg-amber-400/20 text-amber-600 dark:text-amber-400 border border-amber-400/40 shadow-xs'
              : 'bg-black/5 dark:bg-white/5 text-[#79747E] dark:text-[#938F99] border border-transparent hover:border-[#E8E6DC] dark:hover:border-[#3F3E3A]'
          }`}
          title={isStarred ? 'Starred' : 'Star article'}
        >
          <Star className={`w-3.5 h-3.5 ${isStarred ? 'fill-amber-400 text-amber-500' : ''}`} />
          <span>{isStarred ? 'Starred' : 'Star'}</span>
        </button>
      </div>

      {/* 2. Article Title */}
      <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[#141413] dark:text-[#FAF9F5] mb-4 leading-snug">
        {article.title}
      </h1>

      {/* Star Protection Banner if Starred */}
      {isStarred && (
        <div className="mb-4 p-2.5 rounded-xl bg-amber-400/10 border border-amber-400/20 flex items-center gap-2 text-xs text-amber-700 dark:text-amber-300">
          <Shield className="w-4 h-4 text-amber-500 shrink-0" />
          <span>Star Protected: This article will never be deleted by 5-day cache cleanup.</span>
        </div>
      )}

      {/* Copy Link Button under Headline */}
      {article.link && (
        <div className="mb-5 flex items-center">
          <button
            onClick={handleCopyLink}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-[#2F6FDE] dark:text-[#7AA7F5] bg-[#2F6FDE]/10 dark:bg-[#7AA7F5]/15 hover:bg-[#2F6FDE]/20 active:scale-95 transition-all border border-[#2F6FDE]/20"
            title="Copy article URL to clipboard"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copied ? 'Link Copied!' : 'Copy Link'}</span>
          </button>
        </div>
      )}

      {/* 3. Full Text Native Block Rendering */}
      <div
        className="space-y-4 text-[#1C1B1F]/90 dark:text-[#E6E1E5]/90"
        style={{ fontSize: baseFontSize, lineHeight: baseLineHeight }}
      >
        {blocks.map((block, index) => {
          if (block.type === 'heading') {
            const level = block.level || 2;
            if (level === 1 || level === 2) {
              return (
                <h2
                  key={index}
                  className="font-bold text-[#1C1B1F] dark:text-[#E6E1E5] pt-3 pb-1"
                  style={{ fontSize: h2FontSize, lineHeight: 1.3 }}
                >
                  {block.text}
                </h2>
              );
            }
            return (
              <h3
                key={index}
                className="font-semibold text-[#1C1B1F] dark:text-[#E6E1E5] pt-2 pb-0.5"
                style={{ fontSize: h3FontSize, lineHeight: 1.3 }}
              >
                {block.text}
              </h3>
            );
          }

          if (block.type === 'quote') {
            return (
              <blockquote
                key={index}
                className="border-l-3 border-[#2F6FDE] dark:border-[#7AA7F5] pl-4 py-1 italic text-[#1C1B1F]/80 dark:text-[#E6E1E5]/80 my-3 bg-black/[0.02] dark:bg-white/[0.02] rounded-r-lg"
                style={{ fontSize: baseFontSize }}
              >
                {block.text}
              </blockquote>
            );
          }

          if (block.type === 'list') {
            const Tag = block.ordered ? 'ol' : 'ul';
            return (
              <Tag
                key={index}
                className={`${block.ordered ? 'list-decimal' : 'list-disc'} pl-5 space-y-1.5 my-3`}
                style={{ fontSize: baseFontSize }}
              >
                {block.items?.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </Tag>
            );
          }

          if (block.type === 'code') {
            return (
              <pre
                key={index}
                className="p-3 rounded-xl bg-black/5 dark:bg-white/5 border border-[#E8E6DF] dark:border-[#3D3D3A] overflow-x-auto text-xs font-mono my-3"
              >
                <code>{block.text}</code>
              </pre>
            );
          }

          if (block.type === 'image') {
            return (
              <figure key={index} className="my-4">
                <img
                  src={block.src}
                  alt={block.alt || 'Article image'}
                  className="rounded-xl max-h-96 w-auto mx-auto object-cover border border-[#E8E6DF] dark:border-[#3D3D3A]"
                  loading="lazy"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                {block.alt && block.alt !== 'Article image' && (
                  <figcaption className="text-center text-xs text-[#79747E] dark:text-[#938F99] mt-1.5 italic">
                    {block.alt}
                  </figcaption>
                )}
              </figure>
            );
          }

          // Default: Paragraph
          return (
            <p
              key={index}
              className="leading-relaxed"
              style={{ fontSize: baseFontSize, lineHeight: baseLineHeight }}
            >
              {block.text}
            </p>
          );
        })}
      </div>

      {/* Footer Navigation Bar at bottom of page */}
      <div className="mt-8 pt-4 pb-[calc(40px+env(safe-area-inset-bottom,20px))] border-t border-[#E8E6DF] dark:border-[#3D3D3A] flex items-center justify-between text-xs text-[#79747E] dark:text-[#938F99]">
        <button
          onClick={onPreviousArticle}
          disabled={!previousArticle}
          className="flex items-center gap-1 hover:text-[#2F6FDE] dark:hover:text-[#7AA7F5] disabled:opacity-25 disabled:cursor-not-allowed transition-colors py-2 px-3.5 rounded-xl border border-[#E8E6DF] dark:border-[#3D3D3A] bg-white dark:bg-[#2F2F2D] font-semibold"
        >
          <ChevronLeft className="w-4 h-4" />
          <span>Previous Article</span>
        </button>

        <button
          onClick={onNextArticle}
          disabled={!nextArticle}
          className="flex items-center gap-1 hover:text-[#2F6FDE] dark:hover:text-[#7AA7F5] disabled:opacity-25 disabled:cursor-not-allowed transition-colors py-2 px-3.5 rounded-xl border border-[#E8E6DF] dark:border-[#3D3D3A] bg-white dark:bg-[#2F2F2D] font-semibold"
        >
          <span>Next Article</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
