import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Heart,
  MapPin,
  MessageCircle,
  Plus,
  Settings,
  User,
} from 'lucide-react';
import { useMarketplace } from '../context/MarketplaceContext';
import { formatMileage, formatNaira, formatRelativeDate } from '../utils/formatters';
import { GoldenVerifiedBadge } from './GoldenVerifiedBadge';
import { VehicleVisual } from './VehicleVisual';
import type { CommunityComment, CommunityPost } from '../types/marketplace';

interface BuyerDiscussionItem {
  post: CommunityPost;
  comment: CommunityComment;
  isReply: boolean;
}

export function BuyerProfile() {
  const {
    selectedBuyerName,
    accountUser,
    isSuperAdmin,
    userAccounts,
    isVerifiedSuperAdminAuthor,
    posts,
    listings,
    savedIds,
    setView,
    setDashboardTab,
    openCommunityPost,
    togglePostLike,
    openCarDetail,
  } = useMarketplace();

  const targetName =
    selectedBuyerName?.trim() ||
    (accountUser?.role !== 'dealer' && accountUser?.name ? accountUser.name : 'KARVO Member');

  const isOwnProfile = Boolean(
    accountUser &&
      accountUser.role !== 'dealer' &&
      accountUser.name.toLowerCase() === targetName.toLowerCase()
  );

  const matchedSuperAdminPost = posts.find(
    (p) =>
      p.authorName.toLowerCase() === targetName.toLowerCase() &&
      isVerifiedSuperAdminAuthor(p.authorUid, p.authorName, p.authorRole)
  );
  const matchedSuperAdminUser = userAccounts.find(
    (u) => u.name.toLowerCase() === targetName.toLowerCase() && u.role === 'SUPER_ADMIN'
  );
  const isProfileSuperAdmin = Boolean(
    (isOwnProfile && isSuperAdmin) ||
      matchedSuperAdminPost ||
      matchedSuperAdminUser ||
      isVerifiedSuperAdminAuthor(undefined, targetName)
  );

  const [activeTab, setActiveTab] = useState<'posts' | 'discussions' | 'saved'>('posts');

  const buyerPosts = useMemo(
    () =>
      posts.filter(
        (p) =>
          p.authorRole !== 'Verified Dealer' &&
          p.authorName.toLowerCase() === targetName.toLowerCase()
      ),
    [posts, targetName]
  );

  const buyerDiscussions = useMemo(() => {
    const items: BuyerDiscussionItem[] = [];
    for (const post of posts) {
      for (const comment of post.comments) {
        if (
          comment.authorRole !== 'Verified Dealer' &&
          comment.authorName.toLowerCase() === targetName.toLowerCase()
        ) {
          items.push({ post, comment, isReply: false });
        }
        for (const reply of comment.replies ?? []) {
          if (
            reply.authorRole !== 'Verified Dealer' &&
            reply.authorName.toLowerCase() === targetName.toLowerCase()
          ) {
            items.push({ post, comment: reply, isReply: true });
          }
        }
      }
    }
    return items;
  }, [posts, targetName]);

  const totalLikesReceived = useMemo(() => {
    const postLikes = buyerPosts.reduce((sum, p) => sum + p.likes, 0);
    const commentLikes = buyerDiscussions.reduce((sum, d) => sum + (d.comment.likes ?? 0), 0);
    return postLikes + commentLikes;
  }, [buyerPosts, buyerDiscussions]);

  const savedCars = useMemo(
    () => (isOwnProfile ? listings.filter((car) => savedIds.includes(car.id)) : []),
    [isOwnProfile, listings, savedIds]
  );

  const initials = targetName
    .split(' ')
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase() || 'KA';

  const derivedLocation =
    (isOwnProfile && accountUser?.preferredLocations?.length
      ? accountUser.preferredLocations.join(', ')
      : buyerDiscussions.find((d) => d.comment.location)?.comment.location) || 'Lagos, Nigeria';

  const fallbackPhotoUrl = '/src/assets/images/car_toyota_camry_1796832337309.jpg';

  return (
    <main className="bg-[#FAFAFA] min-h-screen pt-6 pb-28 md:pb-16 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto">
        <button
          type="button"
          onClick={() => setView('community')}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 mb-4 cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Community</span>
        </button>

        <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col lg:flex-row">
          {/* Left Buyer Profile Sidebar (No verification badge for buyers) */}
          <aside className="lg:w-[300px] xl:w-[320px] shrink-0 p-6 sm:p-7 border-b lg:border-b-0 lg:border-r border-slate-200">
            <div className="w-16 h-16 rounded-full bg-slate-900 text-white text-lg font-bold flex items-center justify-center overflow-hidden">
              {isOwnProfile && accountUser?.avatarUrl ? (
                <img
                  src={accountUser.avatarUrl}
                  alt={targetName}
                  className="w-full h-full object-cover"
                />
              ) : (
                initials
              )}
            </div>

            <div className="mt-4">
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-slate-900">{targetName}</h1>
                {isProfileSuperAdmin && <GoldenVerifiedBadge size="md" />}
              </div>
              <div className="mt-1.5 space-y-1.5 text-xs text-slate-500">
                <p className="flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                  <span>{derivedLocation}</span>
                </p>
                {isProfileSuperAdmin ? (
                  <div className="pt-0.5">
                    <GoldenVerifiedBadge
                      size="xs"
                      showLabel
                      label="KARVO Super Admin · Golden Verified"
                    />
                  </div>
                ) : (
                  <p className="flex items-center gap-1.5">
                    <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>Buyer & Community Member</span>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 space-y-2">
              {isOwnProfile ? (
                <>
                  <button
                    type="button"
                    onClick={() => setView('settings')}
                    className="w-full h-10 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5" />
                    <span>Edit Profile Settings</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDashboardTab('saved');
                      setView('dashboard');
                    }}
                    className="w-full h-10 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Bookmark className="w-3.5 h-3.5" />
                    <span>Open Buyer Hub</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setView('community')}
                  className="w-full h-10 rounded-xl bg-[#1450E8] hover:bg-[#1E40AF] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  <span>Back to Discussions</span>
                </button>
              )}
            </div>

            {isOwnProfile && (
              <div className="mt-6 pt-5 border-t border-slate-100">
                <h2 className="text-xs font-semibold text-slate-900 mb-2">Buying Preferences</h2>
                <dl className="space-y-2 text-xs">
                  {accountUser?.preferredBudget && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Target Budget</dt>
                      <dd className="font-mono font-medium text-slate-900">
                        {accountUser.preferredBudget}
                      </dd>
                    </div>
                  )}
                  {accountUser?.favouriteBrands && accountUser.favouriteBrands.length > 0 && (
                    <div className="flex items-center justify-between gap-2">
                      <dt className="text-slate-500">Favourite Brands</dt>
                      <dd className="font-medium text-slate-900 text-right truncate">
                        {accountUser.favouriteBrands.join(', ')}
                      </dd>
                    </div>
                  )}
                </dl>
              </div>
            )}

            <div className="mt-6 pt-5 border-t border-slate-100">
              <h2 className="text-xs font-semibold text-slate-900 mb-3">Community Activity</h2>
              <dl className="space-y-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Community Posts</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900">
                    {buyerPosts.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Comments & Replies</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900">
                    {buyerDiscussions.length}
                  </dd>
                </div>
                <div className="flex items-center justify-between">
                  <dt className="text-slate-500">Likes Received</dt>
                  <dd className="font-mono tabular-nums font-medium text-slate-900">
                    {totalLikesReceived}
                  </dd>
                </div>
              </dl>
            </div>
          </aside>

          {/* Right Tabbed Activity Area */}
          <section className="flex-1 min-w-0 p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-2 mb-6" role="tablist">
              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'posts'}
                onClick={() => setActiveTab('posts')}
                className={`h-9 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'posts'
                    ? 'bg-[#141414] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Community Posts ({buyerPosts.length})
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={activeTab === 'discussions'}
                onClick={() => setActiveTab('discussions')}
                className={`h-9 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  activeTab === 'discussions'
                    ? 'bg-[#141414] text-white'
                    : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Comments & Replies ({buyerDiscussions.length})
              </button>

              {isOwnProfile && (
                <button
                  type="button"
                  role="tab"
                  aria-selected={activeTab === 'saved'}
                  onClick={() => setActiveTab('saved')}
                  className={`h-9 px-4 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                    activeTab === 'saved'
                      ? 'bg-[#141414] text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Saved Cars ({savedCars.length})
                </button>
              )}
            </div>

            {activeTab === 'posts' && (
              <div>
                <div className="mb-5">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                    Posts by {targetName}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Ownership stories, reviews, and car culture posts shared in the community.
                  </p>
                </div>

                {buyerPosts.length === 0 ? (
                  <div className="border border-slate-200 rounded-2xl p-10 text-center">
                    <p className="text-sm font-semibold text-slate-900">
                      No community posts published yet
                    </p>
                    <p className="mt-1 text-xs text-slate-500">
                      {isOwnProfile
                        ? 'Share your first ownership review, car photo, or buying question in the Community feed.'
                        : `${targetName} has not published standalone posts yet — check their Comments & Replies tab.`}
                    </p>
                    <button
                      type="button"
                      onClick={() => setView('community')}
                      className="mt-4 h-9 px-4 rounded-lg bg-[#1450E8] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Go to Community Feed</span>
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {buyerPosts.map((post) => {
                      const totalCommentCount = post.comments.reduce(
                        (sum, c) => sum + 1 + (c.replies?.length ?? 0),
                        0
                      );
                      return (
                        <article key={post.id} className="flex flex-col">
                          <button
                            type="button"
                            onClick={() => openCommunityPost(post.id)}
                            className="group relative aspect-[4/5] rounded-2xl overflow-hidden bg-slate-900 text-white text-left cursor-pointer"
                          >
                            <img
                              src={post.imageUrl ?? fallbackPhotoUrl}
                              alt={post.title}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/45 to-black/15" />

                            <div className="absolute inset-x-0 bottom-0 p-5">
                              <p className="text-[11px] text-white/75">
                                {post.category} · {formatRelativeDate(post.createdAt)}
                              </p>
                              <h3 className="mt-1 text-sm font-semibold text-white line-clamp-2">
                                {post.title}
                              </h3>
                              <p className="mt-1.5 text-xs text-white/90 leading-relaxed line-clamp-3">
                                {post.body}
                              </p>
                            </div>
                          </button>

                          <div className="mt-2.5 px-1 flex items-center gap-5 text-xs text-slate-600">
                            <button
                              type="button"
                              onClick={() => togglePostLike(post.id)}
                              className="inline-flex items-center gap-1.5 font-medium hover:text-slate-900 cursor-pointer"
                            >
                              <Heart
                                className={`w-4 h-4 ${
                                  post.likedByMe ? 'text-rose-500' : 'text-slate-400'
                                }`}
                                fill={post.likedByMe ? 'currentColor' : 'none'}
                              />
                              <span className="font-mono tabular-nums">{post.likes} Likes</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => openCommunityPost(post.id)}
                              className="inline-flex items-center gap-1.5 font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              <MessageCircle className="w-4 h-4 text-slate-500" />
                              <span className="font-mono tabular-nums">
                                {totalCommentCount}{' '}
                                {totalCommentCount === 1 ? 'Comment' : 'Comments'}
                              </span>
                            </button>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'discussions' && (
              <div>
                <div className="mb-5">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                    Comments & Replies
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Recent community discussions {targetName} has participated in.
                  </p>
                </div>

                {buyerDiscussions.length === 0 ? (
                  <div className="border border-slate-200 rounded-2xl p-10 text-center">
                    <p className="text-sm font-semibold text-slate-900">No comments yet</p>
                    <p className="mt-1 text-xs text-slate-500">
                      Comments left on community posts will appear here.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {buyerDiscussions.map(({ post, comment, isReply }) => (
                      <button
                        key={`${post.id}-${comment.id}`}
                        type="button"
                        onClick={() => openCommunityPost(post.id)}
                        className="w-full text-left p-4 rounded-2xl border border-slate-200 bg-white hover:bg-slate-50/70 transition-colors cursor-pointer"
                      >
                        <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500">
                          <span>
                            {isReply ? 'Replied' : 'Commented'} on{' '}
                            <strong className="text-slate-800">{post.title}</strong>
                          </span>
                          <span>{formatRelativeDate(comment.createdAt)}</span>
                        </div>
                        <p className="mt-2 text-xs sm:text-sm text-slate-800 leading-relaxed">
                          “{comment.text}”
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            {activeTab === 'saved' && isOwnProfile && (
              <div>
                <div className="mb-5">
                  <h2 className="text-lg sm:text-xl font-bold tracking-tight text-slate-900">
                    Saved Vehicles
                  </h2>
                  <p className="text-xs text-slate-500 mt-1">
                    Vehicles currently shortlisted to your buyer account.
                  </p>
                </div>

                {savedCars.length === 0 ? (
                  <div className="border border-slate-200 rounded-2xl p-10 text-center">
                    <p className="text-sm font-semibold text-slate-900">No saved vehicles yet</p>
                    <button
                      type="button"
                      onClick={() => setView('marketplace')}
                      className="mt-4 h-9 px-4 rounded-lg bg-[#1450E8] text-white text-xs font-semibold cursor-pointer"
                    >
                      Browse Marketplace
                    </button>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    {savedCars.map((car) => (
                      <button
                        key={car.id}
                        type="button"
                        onClick={() => openCarDetail(car.id)}
                        className="text-left bg-white border border-slate-200 rounded-2xl overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                      >
                        <div className="aspect-[16/10] bg-slate-100">
                          <VehicleVisual
                            slide={car.media[0]}
                            title={`${car.year} ${car.make} ${car.model}`}
                            bodyType={car.bodyType}
                            colorHex={car.exteriorHex}
                          />
                        </div>
                        <div className="p-4">
                          <p className="text-xs text-slate-400">{car.make}</p>
                          <p className="text-sm font-bold text-slate-900">
                            {car.year} {car.model} {car.trim}
                          </p>
                          <div className="mt-1.5 flex items-center justify-between text-xs">
                            <span className="font-mono font-bold text-[#1450E8]">
                              {formatNaira(car.priceNgn)}
                            </span>
                            <span className="font-mono text-slate-500">
                              {formatMileage(car.mileageKm)}
                            </span>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </section>
        </div>
      </div>
    </main>
  );
}
