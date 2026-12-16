import { useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Bookmark,
  ChevronDown,
  ChevronUp,
  Heart,
  MessageCircle,
  Plus,
  Send,
  Share2,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatNaira, formatRelativeDate } from '../utils/formatters';
import { GoldenVerifiedBadge } from './GoldenVerifiedBadge';
import type { CommunityPost } from '../types/marketplace';

type CommunityFilterTab = 'newest' | 'popular' | 'watched' | 'saved' | 'mine';

const PAGE_SIZE = 6;

const FAQ_ITEMS = [
  {
    id: 'faq-1',
    question: 'Are all cars listed for sale on Karvo Automobile verified?',
    answer:
      'Yes. Only verified dealerships that have completed CAC and showroom verification can publish cars for sale. Buyers and enthusiasts can freely share reviews, photos, and questions in the Community feed.',
  },
  {
    id: 'faq-2',
    question: 'How do I contact a dealer about a car?',
    answer:
      'Open any vehicle listing or dealer storefront and click Chat Dealer or Make Offer to start a direct in-app conversation with the dealership.',
  },
  {
    id: 'faq-3',
    question: 'Can regular users post cars for sale?',
    answer:
      'No. To keep buyers safe from unverified listings, nobody except verified dealers can post vehicles for sale. Non-dealers can still share car reviews, spotted rides, buying guides, and discussions.',
  },
  {
    id: 'faq-4',
    question: 'How does dealer verification and ranking work?',
    answer:
      'Dealerships submit CAC registration, government ID, and showroom proof for manual review. Verified dealers earn higher marketplace visibility through closed sales, buyer ratings, and fast response speeds.',
  },
  {
    id: 'faq-5',
    question: 'Does Karvo Automobile handle payments for vehicles?',
    answer:
      'Karvo Automobile connects buyers directly with verified dealerships for transparent inspection and negotiation. Final vehicle payments are settled directly with the dealership after physical inspection and document verification.',
  },
];

export function CommunityView() {
  const {
    posts,
    listings,
    dealers,
    watchedPostIds,
    isSignedIn,
    accountUser,
    isSuperAdmin,
    isVerifiedSuperAdminAuthor,
    createCommunityPost,
    togglePostLike,
    togglePostSave,
    addPostComment,
    openCommunityPost,
    openDealerProfile,
    openBuyerProfile,
    openCarDetail,
    openAuthModal,
    showToast,
  } = useMarketplace();

  const isDealer = accountUser?.role === 'dealer';

  const [activeTab, setActiveTab] = useState<CommunityFilterTab>('newest');
  const [currentPage, setCurrentPage] = useState(1);
  const [openFaqId, setOpenFaqId] = useState<string | null>('faq-1');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [heartBurstPostId, setHeartBurstPostId] = useState<string | null>(null);
  const commentInputRefs = useRef<Record<string, HTMLInputElement | null>>({});

  // Create Post Modal State
  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [category, setCategory] = useState<CommunityPost['category']>('Car Culture');
  const [authorName, setAuthorName] = useState(accountUser?.name ?? '');
  const [selectedImageUrl, setSelectedImageUrl] = useState('');
  const [attachedListingId, setAttachedListingId] = useState('');

  const dealerListings = useMemo(() => {
    if (!isDealer) return [];
    const targetDealerId = accountUser?.dealerId;
    return listings.filter(
      (car) => car.status === 'active' && (!targetDealerId || car.dealerId === targetDealerId)
    );
  }, [isDealer, listings, accountUser?.dealerId]);

  const visiblePosts = useMemo(() => {
    const list = [...posts];
    if (activeTab === 'popular') {
      return list.sort((a, b) => {
        const scoreB = b.likes + b.comments.length * 4;
        const scoreA = a.likes + a.comments.length * 4;
        return scoreB - scoreA;
      });
    }
    if (activeTab === 'watched') {
      const rankMap = new Map(watchedPostIds.map((id, idx) => [id, idx]));
      return list
        .filter((p) => rankMap.has(p.id))
        .sort((a, b) => (rankMap.get(a.id) ?? 999) - (rankMap.get(b.id) ?? 999));
    }
    if (activeTab === 'saved') {
      return list.filter((p) => Boolean(p.savedByMe));
    }
    if (activeTab === 'mine') {
      return list.filter(
        (p) =>
          p.isOwnPost ||
          (accountUser && p.authorName.toLowerCase() === accountUser.name.toLowerCase())
      );
    }
    return list.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }, [posts, activeTab, watchedPostIds, accountUser]);

  const totalPages = Math.max(1, Math.ceil(visiblePosts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedPosts = visiblePosts.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const requireCommunityAuth = (actionLabel: string) => {
    if (isSignedIn && accountUser) return true;
    showToast(`Please sign in to ${actionLabel}`);
    openAuthModal('login');
    return false;
  };

  const handleOpenCreateModal = () => {
    if (!requireCommunityAuth('create a community post')) return;
    setAuthorName(accountUser?.name ?? '');
    setCategory(isDealer ? 'Showroom Spotlight' : 'Car Culture');
    setAttachedListingId('');
    setSelectedImageUrl('');
    setCreateOpen(true);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) {
      showToast('Please select a valid image file (JPG, PNG, or WebP).');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) return;
      if (src.length <= 220000) {
        setSelectedImageUrl(src);
        return;
      }

      const img = new Image();
      img.onload = () => {
        const maxDim = 1280;
        const scale = Math.min(1, maxDim / Math.max(img.width || maxDim, img.height || maxDim));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          setSelectedImageUrl(src);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        let quality = 0.84;
        let dataUrl = canvas.toDataURL('image/jpeg', quality);
        while (dataUrl.length > 220000 && quality > 0.35) {
          quality -= 0.12;
          dataUrl = canvas.toDataURL('image/jpeg', quality);
        }
        setSelectedImageUrl(dataUrl);
      };
      img.onerror = () => setSelectedImageUrl(src);
      img.src = src;
    };
    reader.readAsDataURL(file);
  };

  const handlePublishPost = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requireCommunityAuth('publish a post')) return;
    const resolvedAuthor = (accountUser?.name ?? authorName).trim();
    if (!title.trim() || !body.trim() || !resolvedAuthor) return;
    createCommunityPost({
      title,
      body,
      category: !isDealer && category === 'Showroom Spotlight' ? 'Car Culture' : category,
      authorName: resolvedAuthor,
      authorRole: isSuperAdmin ? 'Super Admin' : isDealer ? 'Verified Dealer' : 'Buyer',
      dealerId: isDealer ? accountUser?.dealerId : undefined,
      attachedListingId: isDealer && attachedListingId ? attachedListingId : undefined,
      imageUrl: selectedImageUrl || undefined,
    });
    setTitle('');
    setBody('');
    setSelectedImageUrl('');
    setAttachedListingId('');
    setCreateOpen(false);
    setActiveTab('newest');
    setCurrentPage(1);
  };

  const handleDoubleLike = (post: CommunityPost) => {
    if (!requireCommunityAuth('like community posts')) return;
    if (!post.likedByMe) {
      togglePostLike(post.id);
    }
    setHeartBurstPostId(post.id);
    window.setTimeout(() => {
      setHeartBurstPostId((prev) => (prev === post.id ? null : prev));
    }, 650);
  };

  const handleInlineCommentSubmit = (e: React.FormEvent, postId: string) => {
    e.preventDefault();
    if (!requireCommunityAuth('comment on posts')) return;
    const draft = (commentDrafts[postId] ?? '').trim();
    if (!draft) return;
    addPostComment(postId, draft, accountUser?.name ?? 'KARVO Member');
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  return (
    <main className="bg-[#FAFAFA] min-h-screen">
      {/* Top Feed Header + Instagram-Style Stories Strip */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                Karvo Community Feed
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                Car spots, ownership reviews, and showroom updates across Nigeria.
              </p>
            </div>

            <button
              type="button"
              onClick={handleOpenCreateModal}
              aria-label="Create community post"
              className="h-10 px-4 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 transition-colors cursor-pointer shrink-0 whitespace-nowrap"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create</span>
            </button>
          </div>

          {/* Instagram-Style Stories / Dealer Highlights + Plus Button */}
          <div className="mt-5 flex items-center gap-4 overflow-x-auto pb-1">
            {/* + New Post Story Circle */}
            <button
              type="button"
              onClick={handleOpenCreateModal}
              className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
            >
              <div className="relative w-16 h-16 rounded-full border-2 border-dashed border-[#1450E8] bg-[#EFF6FF] group-hover:bg-blue-100/80 flex items-center justify-center transition-colors">
                <Plus className="w-6 h-6 text-[#1450E8] stroke-[2.5]" />
              </div>
              <span className="text-[11px] font-semibold text-slate-800 whitespace-nowrap">
                New Post
              </span>
            </button>

            {dealers.map((dealer) => {
              const dealerPost = posts.find(
                (p) => p.dealerId === dealer.id || p.authorName === dealer.name
              );
              const initials = dealer.name
                .split(' ')
                .slice(0, 2)
                .map((w) => w[0])
                .join('')
                .toUpperCase();
              const thumb = dealerPost?.imageUrl;

              return (
                <button
                  key={dealer.id}
                  type="button"
                  onClick={() => {
                    if (dealerPost) {
                      openCommunityPost(dealerPost.id, dealer.id);
                    } else {
                      openDealerProfile(dealer.id);
                    }
                  }}
                  className="flex flex-col items-center gap-1.5 shrink-0 group cursor-pointer"
                >
                  <div className="w-16 h-16 rounded-full p-[2.5px] bg-gradient-to-tr from-[#1450E8] via-sky-400 to-indigo-500">
                    <div className="w-full h-full rounded-full p-[2px] bg-white overflow-hidden flex items-center justify-center">
                      {thumb ? (
                        <img
                          src={thumb}
                          alt={dealer.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full rounded-full object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <span className="w-full h-full rounded-full bg-slate-900 text-white text-xs font-bold flex items-center justify-center">
                          {initials}
                        </span>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-700 max-w-[72px] truncate">
                    {dealer.name.split(' ')[0]}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Feed Filter Tabs */}
          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center gap-2 overflow-x-auto">
            {(
              [
                { id: 'newest', label: 'For You' },
                { id: 'popular', label: 'Most Popular' },
                { id: 'watched', label: 'Recently Viewed' },
                { id: 'saved', label: 'Saved' },
                { id: 'mine', label: 'My Posts' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setActiveTab(tab.id);
                  setCurrentPage(1);
                }}
                className={`h-8 px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                  activeTab === tab.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200/70'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Main Two-Column Instagram Feed + Discovery Sidebar */}
      <section className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-28 md:pb-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left/Center Feed Column */}
        <div className="lg:col-span-7 space-y-6">
          {paginatedPosts.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-10 text-center">
              <div className="w-12 h-12 rounded-full bg-[#EFF6FF] text-[#1450E8] flex items-center justify-center mx-auto">
                <Plus className="w-6 h-6" />
              </div>
              <p className="mt-3 text-base font-semibold text-slate-900">
                {activeTab === 'mine'
                  ? 'You have not shared any posts yet'
                  : activeTab === 'saved'
                  ? 'No saved community posts yet'
                  : 'No posts in this feed yet'}
              </p>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 max-w-sm mx-auto">
                Tap the plus button to share a car photo, review, or buying question with the
                community.
              </p>
              <button
                type="button"
                onClick={
                  activeTab === 'mine'
                    ? handleOpenCreateModal
                    : () => {
                        setActiveTab('newest');
                        setCurrentPage(1);
                      }
                }
                className="mt-5 h-9 px-4 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{activeTab === 'mine' ? 'Create Post' : 'Back to Feed'}</span>
              </button>
            </div>
          ) : (
            <>
              {paginatedPosts.map((post) => {
                const dealer = post.dealerId
                  ? dealers.find((d) => d.id === post.dealerId)
                  : undefined;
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
                const mediaPhoto = post.imageUrl;
                const totalCommentCount = post.comments.reduce(
                  (sum, c) => sum + 1 + (c.replies?.length ?? 0),
                  0
                );
                const previewComments = post.comments.slice(-2);

                const isPostSuperAdmin = isVerifiedSuperAdminAuthor(
                  post.authorUid,
                  post.authorName,
                  post.authorRole
                );

                return (
                  <article
                    key={post.id}
                    className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
                  >
                    {/* Instagram Post Header */}
                    <div className="px-4 py-3 flex items-center justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <button
                          type="button"
                          onClick={() => {
                            if (dealer) openDealerProfile(dealer.id);
                            else openBuyerProfile(post.authorName);
                          }}
                          className={`w-9 h-9 rounded-full flex items-center justify-center text-[11px] font-bold shrink-0 cursor-pointer ${
                            isPostSuperAdmin
                              ? 'bg-zinc-950 text-amber-300 ring-2 ring-amber-400/75'
                              : post.authorRole === 'Verified Dealer'
                              ? 'bg-slate-900 text-white ring-2 ring-[#1450E8]/25'
                              : 'bg-slate-100 text-slate-800 hover:bg-slate-200'
                          }`}
                        >
                          {initials}
                        </button>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                if (dealer) openDealerProfile(dealer.id);
                                else openBuyerProfile(post.authorName);
                              }}
                              className="text-xs sm:text-sm font-semibold text-slate-900 truncate hover:text-[#1450E8] hover:underline cursor-pointer"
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
                          <p className="text-[11px] text-slate-500 truncate">
                            {isPostSuperAdmin
                              ? 'KARVO Super Admin'
                              : dealer
                              ? `${dealer.city}, Nigeria`
                              : post.category}{' '}
                            · {formatRelativeDate(post.createdAt)}
                          </p>
                        </div>
                      </div>

                      {dealer ? (
                        <button
                          type="button"
                          onClick={() => openDealerProfile(dealer.id)}
                          className="text-xs font-semibold text-[#1450E8] hover:underline shrink-0 cursor-pointer"
                        >
                          View Store
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openBuyerProfile(post.authorName)}
                          className="text-xs font-medium text-slate-500 hover:text-[#1450E8] hover:underline shrink-0 cursor-pointer"
                        >
                          View Profile
                        </button>
                      )}
                    </div>

                    {/* Instagram Clean Photo Stage (Double-click to like, single-click to open modal) */}
                    {mediaPhoto && (
                      <div
                        onDoubleClick={() => handleDoubleLike(post)}
                        className="relative aspect-[4/3] bg-slate-100 overflow-hidden select-none"
                      >
                        <button
                          type="button"
                          onClick={() => openCommunityPost(post.id)}
                          className="w-full h-full block cursor-pointer"
                          aria-label={`Open post: ${post.title}`}
                        >
                          <img
                            src={mediaPhoto}
                            alt={post.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover"
                          />
                        </button>

                      {heartBurstPostId === post.id && (
                        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                          <Heart
                            className="w-16 h-16 text-white drop-shadow-lg animate-ping"
                            fill="currentColor"
                          />
                        </div>
                      )}

                      {/* Dealer-Only Tagged Vehicle for Sale CTA */}
                      {attachedCar && (
                        <button
                          type="button"
                          onClick={() => openCarDetail(attachedCar.id)}
                          className="absolute bottom-3 left-3 right-3 sm:right-auto bg-slate-950/85 hover:bg-slate-950 text-white px-3.5 py-2 rounded-xl flex items-center justify-between gap-3 backdrop-blur-xs transition-colors cursor-pointer"
                        >
                          <div className="text-left min-w-0">
                            <p className="text-[11px] text-white/75">For Sale by Verified Dealer</p>
                            <p className="text-xs font-semibold truncate">
                              {attachedCar.year} {attachedCar.make} {attachedCar.model} ·{' '}
                              <span className="font-mono tabular-nums">
                                {formatNaira(attachedCar.priceNgn)}
                              </span>
                            </p>
                          </div>
                          <ArrowUpRight className="w-4 h-4 shrink-0 text-white/80" />
                        </button>
                      )}
                      </div>
                    )}

                    {/* Instagram Action Row */}
                    <div className="px-4 pt-3 pb-1 flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            if (!requireCommunityAuth('like community posts')) return;
                            togglePostLike(post.id);
                          }}
                          aria-label={post.likedByMe ? 'Unlike post' : 'Like post'}
                          className="text-slate-800 hover:text-rose-500 transition-colors cursor-pointer"
                        >
                          <Heart
                            className={`w-5 h-5 ${
                              post.likedByMe ? 'text-rose-500' : 'text-slate-800'
                            }`}
                            fill={post.likedByMe ? 'currentColor' : 'none'}
                          />
                        </button>

                        <button
                          type="button"
                          onClick={() => commentInputRefs.current[post.id]?.focus()}
                          aria-label="Comment on post"
                          className="text-slate-800 hover:text-[#1450E8] transition-colors cursor-pointer"
                        >
                          <MessageCircle className="w-5 h-5" />
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            if (navigator.clipboard) {
                              navigator.clipboard.writeText(window.location.href).catch(() => {});
                            }
                            showToast('Post link copied');
                          }}
                          aria-label="Share post"
                          className="text-slate-800 hover:text-[#1450E8] transition-colors cursor-pointer"
                        >
                          <Share2 className="w-5 h-5" />
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          if (!requireCommunityAuth('save community posts')) return;
                          togglePostSave(post.id);
                        }}
                        aria-label={post.savedByMe ? 'Remove saved post' : 'Save post'}
                        className="text-slate-800 hover:text-[#1450E8] transition-colors cursor-pointer"
                      >
                        <Bookmark
                          className={`w-5 h-5 ${
                            post.savedByMe ? 'text-slate-900' : 'text-slate-800'
                          }`}
                          fill={post.savedByMe ? 'currentColor' : 'none'}
                        />
                      </button>
                    </div>

                    {/* Likes & Caption */}
                    <div className="px-4 pt-1 pb-3 space-y-1.5">
                      <p className="text-xs font-semibold font-mono tabular-nums text-slate-900">
                        {post.likes.toLocaleString()} {post.likes === 1 ? 'like' : 'likes'}
                      </p>

                      <div className="text-xs sm:text-[13px] text-slate-800 leading-relaxed">
                        <button
                          type="button"
                          onClick={() => {
                            if (dealer) openDealerProfile(dealer.id);
                            else openBuyerProfile(post.authorName);
                          }}
                          className="font-semibold text-slate-900 hover:text-[#1450E8] hover:underline inline-flex items-center gap-1 mr-1.5 cursor-pointer"
                        >
                          <span>{post.authorName}</span>
                          {isPostSuperAdmin ? (
                            <GoldenVerifiedBadge size="xs" />
                          ) : (
                            post.authorRole === 'Verified Dealer' && (
                              <BadgeCheck className="w-3.5 h-3.5 text-[#1450E8] inline shrink-0" />
                            )
                          )}
                        </button>
                        <span className="font-medium text-slate-900">{post.title} — </span>
                        <span className="text-slate-700">{post.body}</span>
                      </div>

                      {totalCommentCount > 0 && (
                        <button
                          type="button"
                          onClick={() => openCommunityPost(post.id)}
                          className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer block pt-0.5"
                        >
                          View all {totalCommentCount}{' '}
                          {totalCommentCount === 1 ? 'comment' : 'comments'}
                        </button>
                      )}

                      {previewComments.length > 0 && (
                        <div className="space-y-1 pt-0.5">
                          {previewComments.map((c) => {
                            const matchedDealer =
                              c.authorRole === 'Verified Dealer'
                                ? dealers.find(
                                    (d) => d.name.toLowerCase() === c.authorName.toLowerCase()
                                  )
                                : undefined;
                            const isCommentSuperAdmin = isVerifiedSuperAdminAuthor(
                              c.authorUid,
                              c.authorName,
                              c.authorRole
                            );
                            return (
                              <p key={c.id} className="text-xs text-slate-700 leading-snug">
                                <button
                                  type="button"
                                  onClick={() => {
                                    if (matchedDealer) openDealerProfile(matchedDealer.id);
                                    else openBuyerProfile(c.authorName);
                                  }}
                                  className="font-semibold text-slate-900 hover:text-[#1450E8] hover:underline inline-flex items-center gap-1 mr-1.5 cursor-pointer"
                                >
                                  <span>{c.authorName}</span>
                                  {isCommentSuperAdmin ? (
                                    <GoldenVerifiedBadge size="xs" />
                                  ) : (
                                    c.authorRole === 'Verified Dealer' && (
                                      <BadgeCheck className="w-3 h-3 text-[#1450E8] inline shrink-0" />
                                    )
                                  )}
                                </button>
                                <span>{c.text}</span>
                              </p>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    {/* Quick Inline Comment Bar */}
                    <form
                      onSubmit={(e) => handleInlineCommentSubmit(e, post.id)}
                      className="px-4 py-2.5 border-t border-slate-100 flex items-center gap-2"
                    >
                      <input
                        ref={(el) => {
                          commentInputRefs.current[post.id] = el;
                        }}
                        type="text"
                        value={commentDrafts[post.id] ?? ''}
                        onChange={(e) =>
                          setCommentDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                        }
                        placeholder="Add a comment..."
                        className="flex-1 text-xs text-slate-900 placeholder:text-slate-400 bg-transparent focus:outline-none"
                      />
                      <button
                        type="submit"
                        disabled={!(commentDrafts[post.id] ?? '').trim()}
                        className="text-xs font-semibold text-[#1450E8] hover:text-[#1E40AF] disabled:opacity-35 disabled:cursor-not-allowed inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Send className="w-3.5 h-3.5" />
                        <span>Post</span>
                      </button>
                    </form>
                  </article>
                );
              })}

              {/* Pagination */}
              {totalPages > 1 && (
                <div className="pt-2 flex items-center justify-between gap-4">
                  <button
                    type="button"
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:pointer-events-none text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                    <span>Previous</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalPages }).map((_, idx) => {
                      const pageNum = idx + 1;
                      return (
                        <button
                          key={pageNum}
                          type="button"
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-8 h-8 rounded-lg text-xs font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                            pageNum === safePage
                              ? 'bg-slate-900 text-white font-semibold'
                              : 'text-slate-500 hover:text-slate-900 hover:bg-white'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:pointer-events-none text-xs font-medium text-slate-700 inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <span>Next</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </>
          )}
        </div>

        {/* Right Discovery & Guidelines Sidebar */}
        <aside className="lg:col-span-5 space-y-6 lg:sticky lg:top-24">
          {/* Create Post Card with Plus Icon */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Share with the Community</h2>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed">
                  Post car reviews, spotted builds, maintenance tips, or buying questions.
                </p>
              </div>
              <button
                type="button"
                onClick={handleOpenCreateModal}
                aria-label="New community post"
                className="w-10 h-10 rounded-full bg-[#1450E8] hover:bg-[#1E40AF] text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
              >
                <Plus className="w-5 h-5 stroke-[2.5]" />
              </button>
            </div>

            <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-start gap-2.5 text-[11px] text-slate-600">
              <ShieldCheck className="w-4 h-4 text-[#1450E8] shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-slate-800">Verified Dealers Only for Sales</p>
                <p className="mt-0.5 leading-relaxed">
                  Nobody can post vehicles for sale except verified dealerships.{' '}
                  {!isDealer && (
                    <button
                      type="button"
                      onClick={() => openAuthModal('signup', 'dealer')}
                      className="text-[#1450E8] font-semibold hover:underline cursor-pointer"
                    >
                      Register as a dealer
                    </button>
                  )}
                </p>
              </div>
            </div>
          </div>

          {/* Verified Dealerships Directory Card */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <h2 className="text-sm font-bold text-slate-900 mb-3">Verified Dealerships</h2>
            <div className="divide-y divide-slate-100">
              {dealers.map((dealer) => {
                const initials = dealer.name
                  .split(' ')
                  .slice(0, 2)
                  .map((w) => w[0])
                  .join('')
                  .toUpperCase();
                return (
                  <div
                    key={dealer.id}
                    className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={() => openDealerProfile(dealer.id)}
                      className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
                    >
                      <span className="w-8 h-8 rounded-full bg-slate-900 text-white text-[10px] font-bold flex items-center justify-center shrink-0">
                        {initials}
                      </span>
                      <span className="min-w-0">
                        <span className="text-xs font-semibold text-slate-900 group-hover:underline flex items-center gap-1 truncate">
                          <span className="truncate">{dealer.name}</span>
                          <BadgeCheck className="w-3.5 h-3.5 text-[#1450E8] shrink-0" />
                        </span>
                        <span className="block text-[11px] text-slate-500 truncate">
                          {dealer.city}
                        </span>
                      </span>
                    </button>

                    <button
                      type="button"
                      onClick={() => openDealerProfile(dealer.id)}
                      className="text-xs font-semibold text-[#1450E8] hover:underline shrink-0 cursor-pointer"
                    >
                      Store
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Compact FAQ Accordion */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-100">
              <h2 className="text-sm font-bold text-slate-900">Frequently Asked Questions</h2>
            </div>
            <div className="divide-y divide-slate-100">
              {FAQ_ITEMS.map((item) => {
                const isOpen = openFaqId === item.id;
                return (
                  <div key={item.id}>
                    <button
                      type="button"
                      aria-expanded={isOpen}
                      onClick={() => setOpenFaqId(isOpen ? null : item.id)}
                      className="w-full px-5 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-slate-50/70 transition-colors cursor-pointer"
                    >
                      <span className="text-xs font-semibold text-slate-800">{item.question}</span>
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4 text-slate-400 shrink-0" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                    {isOpen && (
                      <p className="px-5 pb-4 text-xs text-slate-500 leading-relaxed">
                        {item.answer}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </aside>
      </section>

      {/* Mobile Floating + Post Button */}
      <button
        type="button"
        onClick={handleOpenCreateModal}
        aria-label="Create community post"
        className="md:hidden fixed bottom-20 right-4 z-30 w-12 h-12 rounded-full bg-[#1450E8] hover:bg-[#1E40AF] text-white shadow-lg flex items-center justify-center cursor-pointer"
      >
        <Plus className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* Create Community Post Modal */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/35 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-post-title"
          onClick={() => setCreateOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-lg bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden my-auto"
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="w-7 h-7 rounded-full bg-[#EFF6FF] text-[#1450E8] flex items-center justify-center">
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                </span>
                <h2 id="create-post-title" className="text-base font-semibold text-slate-900">
                  Create Community Post
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close create post modal"
                onClick={() => setCreateOpen(false)}
                className="w-8 h-8 rounded-full border border-slate-200 text-slate-500 hover:text-slate-900 flex items-center justify-center cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handlePublishPost} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Author Name
                  </label>
                  <input
                    type="text"
                    required
                    value={accountUser?.name ?? authorName}
                    disabled={Boolean(accountUser)}
                    placeholder="Enter your name"
                    onChange={(e) => setAuthorName(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-200 rounded-xl text-xs text-slate-900 disabled:bg-slate-50 focus:outline-none focus:border-[#1450E8]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Category</label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as CommunityPost['category'])}
                    className="w-full h-10 px-3 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#1450E8]"
                  >
                    <option value="Car Culture">Car Culture</option>
                    <option value="Ownership Review">Ownership Review</option>
                    <option value="Buying Guide">Buying Guide</option>
                    <option value="Market Update">Market Update</option>
                    {isDealer && <option value="Showroom Spotlight">Showroom Spotlight</option>}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Headline</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Weekend Lexus RX 350 drive through Ikoyi"
                  className="w-full h-10 px-3.5 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#1450E8]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Caption</label>
                <textarea
                  rows={3}
                  required
                  value={body}
                  onChange={(e) => setBody(e.target.value)}
                  placeholder="Share car photos, reviews, ownership experiences, or questions..."
                  className="w-full p-3.5 border border-slate-200 rounded-xl text-xs text-slate-900 focus:outline-none focus:border-[#1450E8]"
                />
              </div>

              {isDealer ? (
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Tag Showroom Vehicle for Sale (Optional — Verified Dealers Only)
                  </label>
                  <select
                    value={attachedListingId}
                    onChange={(e) => setAttachedListingId(e.target.value)}
                    className="w-full h-10 px-3 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-[#1450E8]"
                  >
                    <option value="">No vehicle attached (community update only)</option>
                    {dealerListings.map((car) => (
                      <option key={car.id} value={car.id}>
                        {car.year} {car.make} {car.model} · {formatNaira(car.priceNgn)}
                      </option>
                    ))}
                  </select>
                </div>
              ) : (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-2 text-[11px] text-slate-600">
                  <ShieldCheck className="w-4 h-4 text-[#1450E8] shrink-0 mt-0.5" />
                  <span>
                    Community posts are for discussions, reviews, and photos. Only verified
                    dealers can post vehicles for sale.
                  </span>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-slate-700">Photo (Optional)</label>
                  {selectedImageUrl && (
                    <button
                      type="button"
                      onClick={() => setSelectedImageUrl('')}
                      className="text-[11px] font-medium text-rose-600 hover:underline cursor-pointer"
                    >
                      Remove Photo
                    </button>
                  )}
                </div>

                {selectedImageUrl ? (
                  <div className="relative aspect-[16/9] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                    <img
                      src={selectedImageUrl}
                      alt="Post preview"
                      className="w-full h-full object-cover"
                    />
                  </div>
                ) : (
                  <label className="flex flex-col items-center justify-center gap-1.5 p-5 rounded-xl border-2 border-dashed border-slate-300 hover:border-[#1450E8] bg-slate-50/70 text-center cursor-pointer transition-colors">
                    <Upload className="w-5 h-5 text-[#1450E8]" />
                    <span className="text-xs font-medium text-slate-700">
                      Upload a car photo from your device
                    </span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                )}
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-9 px-4 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="h-9 px-5 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold cursor-pointer"
                >
                  Share Post
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
