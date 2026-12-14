import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUp,
  ArrowUpRight,
  BadgeCheck,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Pause,
  Play,
  Share2,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatNaira, formatRelativeDate } from '../utils/formatters';
import { GoldenVerifiedBadge } from './GoldenVerifiedBadge';

export function CommunityPostModal() {
  const {
    posts,
    listings,
    dealers,
    isSignedIn,
    accountUser,
    activeCommunityPostId,
    communityModalDealerScope,
    openCommunityPost,
    closeCommunityPost,
    openAuthModal,
    togglePostLike,
    addPostComment,
    toggleCommentLike,
    openDealerProfile,
    openBuyerProfile,
    openCarDetail,
    showToast,
    isVerifiedSuperAdminAuthor,
  } = useMarketplace();

  const [isPlaying, setIsPlaying] = useState(false);
  const [messageText, setMessageText] = useState('');
  const [replyingTo, setReplyingTo] = useState<{ commentId: string; authorName: string } | null>(
    null
  );
  const [expandedReplies, setExpandedReplies] = useState<Record<string, boolean>>({});
  const inputRef = useRef<HTMLInputElement | null>(null);

  const scopedPosts = useMemo(() => {
    if (!communityModalDealerScope) return posts;
    const dealer = dealers.find((d) => d.id === communityModalDealerScope);
    return posts.filter(
      (p) =>
        p.dealerId === communityModalDealerScope ||
        (dealer && p.authorName === dealer.name)
    );
  }, [posts, dealers, communityModalDealerScope]);

  const currentIdx = scopedPosts.findIndex((p) => p.id === activeCommunityPostId);
  const post = currentIdx >= 0 ? scopedPosts[currentIdx] : undefined;

  useEffect(() => {
    setIsPlaying(false);
    setReplyingTo(null);
    setMessageText('');
  }, [activeCommunityPostId]);

  useEffect(() => {
    if (!activeCommunityPostId) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeCommunityPost();
      } else if (e.key === 'ArrowUp' && scopedPosts.length > 1 && currentIdx >= 0) {
        e.preventDefault();
        const prevIdx = (currentIdx - 1 + scopedPosts.length) % scopedPosts.length;
        openCommunityPost(scopedPosts[prevIdx].id, communityModalDealerScope);
      } else if (e.key === 'ArrowDown' && scopedPosts.length > 1 && currentIdx >= 0) {
        e.preventDefault();
        const nextIdx = (currentIdx + 1) % scopedPosts.length;
        openCommunityPost(scopedPosts[nextIdx].id, communityModalDealerScope);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [
    activeCommunityPostId,
    scopedPosts,
    currentIdx,
    communityModalDealerScope,
    openCommunityPost,
    closeCommunityPost,
  ]);

  if (!activeCommunityPostId || !post) return null;

  const dealer = post.dealerId ? dealers.find((d) => d.id === post.dealerId) : undefined;
  const isPostSuperAdmin = isVerifiedSuperAdminAuthor(
    post.authorUid,
    post.authorName,
    post.authorRole
  );
  const attachedCar =
    post.authorRole === 'Verified Dealer' && post.attachedListingId
      ? listings.find((c) => c.id === post.attachedListingId)
      : undefined;
  const initials = post.authorName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
  const locationLabel = isPostSuperAdmin
    ? 'KARVO Super Admin'
    : dealer
    ? `${dealer.city}, Nigeria`
    : post.category;
  const mediaImage =
    post.imageUrl ?? '/src/assets/images/car_mercedes_c300_1796832336900.jpg';

  const totalCommentCount = post.comments.reduce(
    (sum, c) => sum + 1 + (c.replies?.length ?? 0),
    0
  );

  const navigatePost = (dir: -1 | 1) => {
    if (scopedPosts.length <= 1 || currentIdx < 0) return;
    const nextIdx = (currentIdx + dir + scopedPosts.length) % scopedPosts.length;
    openCommunityPost(scopedPosts[nextIdx].id, communityModalDealerScope);
  };

  const requireModalAuth = (actionLabel: string) => {
    if (isSignedIn && accountUser) return true;
    showToast(`Please sign in to ${actionLabel}`);
    closeCommunityPost();
    openAuthModal('login');
    return false;
  };

  const handleSendComment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireModalAuth('comment on posts')) return;
    const trimmed = messageText.trim();
    if (!trimmed) return;
    addPostComment(post.id, trimmed, accountUser?.name ?? 'KARVO Member', replyingTo?.commentId);
    if (replyingTo) {
      setExpandedReplies((prev) => ({ ...prev, [replyingTo.commentId]: true }));
    }
    setMessageText('');
    setReplyingTo(null);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-md flex flex-col lg:flex-row"
      role="dialog"
      aria-modal="true"
      aria-label={`Community post by ${post.authorName}`}
      onClick={closeCommunityPost}
    >
      {/* Left / Center Media Stage */}
      <div className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10 relative min-h-0">
        {/* Top-left floating close button for quick exit */}
        <button
          type="button"
          onClick={closeCommunityPost}
          aria-label="Close community post"
          className="lg:hidden absolute top-3 right-3 z-20 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <div
          onClick={(e) => e.stopPropagation()}
          className="flex items-center justify-center gap-3 sm:gap-5 max-w-full"
        >
          {/* Dark Rounded Media Card */}
          <div className="relative w-[290px] sm:w-[420px] lg:w-[460px] aspect-[4/4.2] rounded-3xl overflow-hidden bg-slate-950 shadow-2xl">
            <img
              src={mediaImage}
              alt={post.title}
              referrerPolicy="no-referrer"
              className={`w-full h-full object-cover transition-transform duration-700 ${
                isPlaying ? 'scale-105' : 'scale-100'
              }`}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-black/15" />

            {isPlaying && (
              <div className="absolute top-3 inset-x-4 h-1 rounded-full bg-white/25 overflow-hidden">
                <div className="h-full w-2/3 bg-white rounded-full animate-pulse" />
              </div>
            )}

            {/* Center Play / Showcase Button */}
            <button
              type="button"
              onClick={() => setIsPlaying((prev) => !prev)}
              aria-label={isPlaying ? 'Pause showcase' : 'Play showcase'}
              className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-13 h-13 sm:w-14 sm:h-14 rounded-full bg-white/90 hover:bg-white text-slate-900 flex items-center justify-center shadow-xl transition-transform hover:scale-105 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="w-5 h-5" fill="currentColor" />
              ) : (
                <Play className="w-5 h-5 ml-0.5" fill="currentColor" />
              )}
            </button>

            {/* Bottom Author & Caption Overlay */}
            <div className="absolute inset-x-0 bottom-0 p-4 sm:p-6 text-white">
              <button
                type="button"
                onClick={() => {
                  closeCommunityPost();
                  if (dealer) openDealerProfile(dealer.id);
                  else openBuyerProfile(post.authorName);
                }}
                className="flex items-center gap-2.5 text-left group cursor-pointer"
              >
                <div className="w-8 h-8 rounded-full bg-slate-950/90 border border-white/25 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                  {initials}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-1">
                    <span className="text-xs font-semibold text-white group-hover:underline truncate">
                      {post.authorName}
                    </span>
                    {isPostSuperAdmin ? (
                      <GoldenVerifiedBadge size="xs" darkSurface />
                    ) : (
                      post.authorRole === 'Verified Dealer' && (
                        <BadgeCheck className="w-3.5 h-3.5 text-[#3B82F6] shrink-0" />
                      )
                    )}
                  </div>
                  <p className="text-[11px] text-white/75 truncate">
                    {locationLabel} • {formatRelativeDate(post.createdAt)}
                  </p>
                </div>
              </button>

              <p className="mt-2.5 text-xs sm:text-[13px] text-white/95 leading-relaxed line-clamp-3">
                {post.body}
              </p>
            </div>
          </div>

          {/* Vertical Social Action Rail */}
          <div className="flex flex-col items-center gap-3.5 text-white shrink-0">
            <button
              type="button"
              disabled={scopedPosts.length <= 1}
              aria-label="Previous post"
              onClick={() => navigatePost(-1)}
              className="w-9 h-9 rounded-full bg-[#1C1C1E]/90 hover:bg-black disabled:opacity-40 border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronUp className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                if (!requireModalAuth('like posts')) return;
                togglePostLike(post.id);
              }}
              className="flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span
                className={`w-9 h-9 rounded-full border flex items-center justify-center transition-colors ${
                  post.likedByMe
                    ? 'bg-rose-600 border-rose-500 text-white'
                    : 'bg-[#1C1C1E]/90 border-white/15 text-white group-hover:bg-black'
                }`}
              >
                <Heart
                  className="w-4 h-4"
                  fill={post.likedByMe ? 'currentColor' : 'currentColor'}
                />
              </span>
              <span className="text-[11px] font-medium font-mono tabular-nums text-white/95 whitespace-nowrap">
                {post.likes} Likes
              </span>
            </button>

            <button
              type="button"
              onClick={() => inputRef.current?.focus()}
              className="flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span className="w-9 h-9 rounded-full bg-[#1C1C1E]/90 border border-white/15 text-white group-hover:bg-black flex items-center justify-center transition-colors">
                <MessageCircle className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-medium font-mono tabular-nums text-white/95 whitespace-nowrap">
                {totalCommentCount} Comments
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                if (navigator.clipboard) {
                  navigator.clipboard.writeText(window.location.href).catch(() => {});
                }
                showToast('Community post link copied');
              }}
              className="flex flex-col items-center gap-1 cursor-pointer group"
            >
              <span className="w-9 h-9 rounded-full bg-[#1C1C1E]/90 border border-white/15 text-white group-hover:bg-black flex items-center justify-center transition-colors">
                <Share2 className="w-4 h-4" />
              </span>
              <span className="text-[11px] font-medium text-white/95">Share</span>
            </button>

            <button
              type="button"
              disabled={scopedPosts.length <= 1}
              aria-label="Next post"
              onClick={() => navigatePost(1)}
              className="w-9 h-9 rounded-full bg-[#1C1C1E]/90 hover:bg-black disabled:opacity-40 border border-white/15 flex items-center justify-center cursor-pointer transition-colors"
            >
              <ChevronDown className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Right White Comments & Details Panel */}
      <aside
        onClick={(e) => e.stopPropagation()}
        className="w-full lg:w-[420px] xl:w-[450px] bg-white border-t lg:border-t-0 lg:border-l border-slate-200 flex flex-col h-[54vh] lg:h-full shrink-0"
      >
        {/* Top Author + Full Post Copy */}
        <div className="p-5 sm:p-6 border-b border-slate-100">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <button
                type="button"
                onClick={() => {
                  closeCommunityPost();
                  if (dealer) openDealerProfile(dealer.id);
                  else openBuyerProfile(post.authorName);
                }}
                className="w-9 h-9 rounded-full bg-[#18181B] text-white text-[11px] font-bold flex items-center justify-center shrink-0 cursor-pointer"
              >
                {initials}
              </button>
              <div className="min-w-0">
                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      closeCommunityPost();
                      if (dealer) openDealerProfile(dealer.id);
                      else openBuyerProfile(post.authorName);
                    }}
                    className="text-xs sm:text-sm font-semibold text-slate-900 hover:text-[#1450E8] hover:underline truncate cursor-pointer"
                  >
                    {post.authorName}
                  </button>
                  {isPostSuperAdmin ? (
                    <GoldenVerifiedBadge size="sm" />
                  ) : (
                    post.authorRole === 'Verified Dealer' && (
                      <BadgeCheck className="w-3.5 h-3.5 text-[#1450E8] shrink-0" />
                    )
                  )}
                </div>
                <p className="text-[11px] text-slate-400 truncate">
                  {locationLabel} • {formatRelativeDate(post.createdAt)}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={closeCommunityPost}
              aria-label="Close post view"
              className="hidden lg:flex w-8 h-8 rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 hover:bg-slate-50 items-center justify-center cursor-pointer shrink-0"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <p className="mt-3.5 text-xs sm:text-[13px] text-slate-700 leading-relaxed whitespace-pre-line">
            {post.body}
          </p>

          {attachedCar && (
            <button
              type="button"
              onClick={() => {
                closeCommunityPost();
                openCarDetail(attachedCar.id);
              }}
              className="mt-3 w-full p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 flex items-center justify-between gap-3 text-left cursor-pointer transition-colors"
            >
              <div className="min-w-0">
                <p className="text-[11px] text-slate-500">Tagged Vehicle for Sale</p>
                <p className="text-xs font-semibold text-slate-900 truncate">
                  {attachedCar.year} {attachedCar.make} {attachedCar.model} ·{' '}
                  <span className="font-mono text-[#1450E8] tabular-nums">
                    {formatNaira(attachedCar.priceNgn)}
                  </span>
                </p>
              </div>
              <ArrowUpRight className="w-4 h-4 text-slate-400 shrink-0" />
            </button>
          )}
        </div>

        {/* Scrollable Comments Thread */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          <h3 className="text-sm font-semibold text-slate-900">
            Comments (<span className="font-mono tabular-nums">{totalCommentCount}</span>)
          </h3>

          {post.comments.length === 0 ? (
            <p className="text-xs text-slate-400">
              No comments yet. Be the first to ask a question or leave a reply below.
            </p>
          ) : (
            <div className="space-y-5">
              {post.comments.map((comment) => {
                const commentInitials = comment.authorName
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase();
                const replies = comment.replies ?? [];
                const showReplies = expandedReplies[comment.id] ?? replies.length > 0;
                const isCommentSuperAdmin = isVerifiedSuperAdminAuthor(
                  comment.authorUid,
                  comment.authorName,
                  comment.authorRole
                );

                return (
                  <div key={comment.id} className="space-y-3">
                    <div className="flex items-start gap-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          const matchedDealer =
                            comment.authorRole === 'Verified Dealer'
                              ? dealers.find(
                                  (d) => d.name.toLowerCase() === comment.authorName.toLowerCase()
                                )
                              : undefined;
                          closeCommunityPost();
                          if (matchedDealer) openDealerProfile(matchedDealer.id);
                          else openBuyerProfile(comment.authorName);
                        }}
                        className={`w-8 h-8 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0 cursor-pointer ${
                          isCommentSuperAdmin
                            ? 'bg-zinc-950 text-amber-300 ring-2 ring-amber-400/75'
                            : comment.authorRole === 'Verified Dealer'
                            ? 'bg-orange-600'
                            : 'bg-amber-500'
                        }`}
                      >
                        {commentInitials}
                      </button>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              const matchedDealer =
                                comment.authorRole === 'Verified Dealer'
                                  ? dealers.find(
                                      (d) =>
                                        d.name.toLowerCase() === comment.authorName.toLowerCase()
                                    )
                                  : undefined;
                              closeCommunityPost();
                              if (matchedDealer) openDealerProfile(matchedDealer.id);
                              else openBuyerProfile(comment.authorName);
                            }}
                            className="text-xs font-semibold text-slate-900 hover:text-[#1450E8] hover:underline truncate cursor-pointer"
                          >
                            {comment.authorName}
                          </button>
                          {isCommentSuperAdmin ? (
                            <GoldenVerifiedBadge size="xs" />
                          ) : (
                            comment.authorRole === 'Verified Dealer' && (
                              <BadgeCheck className="w-3.5 h-3.5 text-[#1450E8] shrink-0" />
                            )
                          )}
                        </div>
                        <p className="text-[11px] text-slate-400">
                          {comment.location ? `${comment.location} • ` : ''}
                          {formatRelativeDate(comment.createdAt)}
                        </p>

                        <p className="mt-1.5 text-xs text-slate-700 leading-relaxed">
                          {comment.text}
                        </p>

                        <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500">
                          <button
                            type="button"
                            onClick={() => {
                              setReplyingTo({
                                commentId: comment.id,
                                authorName: comment.authorName,
                              });
                              inputRef.current?.focus();
                            }}
                            className="font-medium hover:text-slate-900 cursor-pointer"
                          >
                            Reply
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (!requireModalAuth('like comments')) return;
                              toggleCommentLike(post.id, comment.id);
                            }}
                            className={`inline-flex items-center gap-1 cursor-pointer ${
                              comment.likedByMe
                                ? 'text-rose-600 font-medium'
                                : 'text-slate-400 hover:text-rose-500'
                            }`}
                          >
                            <Heart
                              className="w-3.5 h-3.5"
                              fill={comment.likedByMe ? 'currentColor' : 'currentColor'}
                            />
                            <span className="font-mono tabular-nums text-slate-600">
                              {comment.likes ?? 0} Likes
                            </span>
                          </button>
                        </div>

                        {replies.length > 0 && (
                          <div className="mt-2.5">
                            {!showReplies ? (
                              <button
                                type="button"
                                onClick={() =>
                                  setExpandedReplies((prev) => ({
                                    ...prev,
                                    [comment.id]: true,
                                  }))
                                }
                                className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                              >
                                <span>View all replies ({replies.length})</span>
                                <ChevronDown className="w-3 h-3" />
                              </button>
                            ) : (
                              <div className="mt-2.5 pl-4 border-l border-slate-100 space-y-3">
                                {replies.map((reply) => {
                                  const replyInitials = reply.authorName
                                    .split(' ')
                                    .slice(0, 2)
                                    .map((w) => w[0])
                                    .join('')
                                    .toUpperCase();
                                  const isReplySuperAdmin = isVerifiedSuperAdminAuthor(
                                    reply.authorUid,
                                    reply.authorName,
                                    reply.authorRole
                                  );
                                  return (
                                    <div key={reply.id} className="flex items-start gap-2.5">
                                      <button
                                        type="button"
                                        onClick={() => {
                                          const matchedDealer =
                                            reply.authorRole === 'Verified Dealer'
                                              ? dealers.find(
                                                  (d) =>
                                                    d.name.toLowerCase() ===
                                                    reply.authorName.toLowerCase()
                                                )
                                              : undefined;
                                          closeCommunityPost();
                                          if (matchedDealer) openDealerProfile(matchedDealer.id);
                                          else openBuyerProfile(reply.authorName);
                                        }}
                                        className={`w-7 h-7 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0 cursor-pointer ${
                                          isReplySuperAdmin
                                            ? 'bg-zinc-950 text-amber-300 ring-2 ring-amber-400/75'
                                            : reply.authorRole === 'Verified Dealer'
                                            ? 'bg-slate-900'
                                            : 'bg-amber-500'
                                        }`}
                                      >
                                        {replyInitials}
                                      </button>

                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-1">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              const matchedDealer =
                                                reply.authorRole === 'Verified Dealer'
                                                  ? dealers.find(
                                                      (d) =>
                                                        d.name.toLowerCase() ===
                                                        reply.authorName.toLowerCase()
                                                    )
                                                  : undefined;
                                              closeCommunityPost();
                                              if (matchedDealer) openDealerProfile(matchedDealer.id);
                                              else openBuyerProfile(reply.authorName);
                                            }}
                                            className="text-xs font-semibold text-slate-900 hover:text-[#1450E8] hover:underline truncate cursor-pointer"
                                          >
                                            {reply.authorName}
                                          </button>
                                          {isReplySuperAdmin ? (
                                            <GoldenVerifiedBadge size="xs" />
                                          ) : (
                                            reply.authorRole === 'Verified Dealer' && (
                                              <BadgeCheck className="w-3 h-3 text-[#1450E8] shrink-0" />
                                            )
                                          )}
                                        </div>
                                        <p className="text-[11px] text-slate-400">
                                          {reply.location ? `${reply.location} • ` : ''}
                                          {formatRelativeDate(reply.createdAt)}
                                        </p>
                                        <p className="mt-1 text-xs text-slate-700 leading-relaxed">
                                          {reply.text}
                                        </p>

                                        <div className="mt-1.5 flex items-center justify-between text-[11px] text-slate-500">
                                          <button
                                            type="button"
                                            onClick={() => {
                                              setReplyingTo({
                                                commentId: comment.id,
                                                authorName: reply.authorName,
                                              });
                                              inputRef.current?.focus();
                                            }}
                                            className="font-medium hover:text-slate-900 cursor-pointer"
                                          >
                                            Reply
                                          </button>

                                          <button
                                            type="button"
                                            onClick={() => {
                                              if (!requireModalAuth('like replies')) return;
                                              toggleCommentLike(post.id, reply.id);
                                            }}
                                            className={`inline-flex items-center gap-1 cursor-pointer ${
                                              reply.likedByMe
                                                ? 'text-rose-600 font-medium'
                                                : 'text-slate-400 hover:text-rose-500'
                                            }`}
                                          >
                                            <Heart
                                              className="w-3 h-3"
                                              fill="currentColor"
                                            />
                                            <span className="font-mono tabular-nums text-slate-600">
                                              {reply.likes ?? 0} Likes
                                            </span>
                                          </button>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}

                                <button
                                  type="button"
                                  onClick={() =>
                                    setExpandedReplies((prev) => ({
                                      ...prev,
                                      [comment.id]: false,
                                    }))
                                  }
                                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                                >
                                  <span>Hide replies</span>
                                  <ChevronUp className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Sticky Bottom Message Input */}
        <form onSubmit={handleSendComment} className="p-4 border-t border-slate-200 bg-white">
          {replyingTo && (
            <div className="mb-2 flex items-center justify-between px-3 py-1.5 rounded-lg bg-slate-50 text-[11px] text-slate-600">
              <span>
                Replying to <strong className="text-slate-900">{replyingTo.authorName}</strong>
              </span>
              <button
                type="button"
                onClick={() => setReplyingTo(null)}
                className="text-slate-400 hover:text-slate-700 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-full bg-slate-900 text-white text-[11px] font-bold flex items-center justify-center shrink-0">
              {accountUser?.name
                ? accountUser.name
                    .split(' ')
                    .slice(0, 2)
                    .map((w) => w[0])
                    .join('')
                    .toUpperCase()
                : 'KA'}
            </div>
            <input
              ref={inputRef}
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Type your message"
              className="flex-1 h-10 px-3.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#1450E8]"
            />
            <button
              type="submit"
              aria-label="Send comment"
              disabled={!messageText.trim()}
              className="w-9 h-9 rounded-full bg-slate-200 hover:bg-[#1450E8] hover:text-white disabled:opacity-50 text-slate-700 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </form>
      </aside>
    </div>
  );
}
