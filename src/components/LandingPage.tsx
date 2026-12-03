import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Heart,
  Layers,
  LogIn,
  LogOut,
  Paintbrush,
  Search,
  Sparkles,
  X,
} from 'lucide-react';
import { renderDocumentThumbnail } from '../canvas/renderer';
import {
  type CreativePost,
  type CreativePostCategory,
} from '../documents/creativePosts';
import { STUDIO_TEMPLATES } from '../documents/templates';
import { useStudioStore } from '../store/useStudioStore';

const CATEGORIES: ('All' | CreativePostCategory)[] = [
  'All',
  'Posters',
  'Illustration',
  'Branding',
  'Typography',
  'Wallpapers',
  'Social Media',
  'Icons',
];

export const LandingPage: React.FC = () => {
  const user = useStudioStore((s) => s.currentUser);
  const posts = useStudioStore((s) => s.creativePosts);
  const likedIds = useStudioStore((s) => s.likedPostIds);

  const [category, setCategory] = useState<'All' | CreativePostCategory>('All');
  const [search, setSearch] = useState('');
  const [selectedPost, setSelectedPost] = useState<CreativePost | null>(null);
  const [templateThumbs, setTemplateThumbs] = useState<Record<string, string>>({});

  // Render live thumbnails for template-backed posts that don't have a static artwork image
  useEffect(() => {
    const map: Record<string, string> = {};
    for (const post of posts) {
      if (!post.imageUrl && post.templateId) {
        const tpl = STUDIO_TEMPLATES.find((t) => t.id === post.templateId);
        if (tpl) {
          try {
            map[post.id] = renderDocumentThumbnail(tpl.build(), 420);
          } catch {
            // Fallback handled gracefully
          }
        }
      }
    }
    setTemplateThumbs(map);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    return posts.filter((p) => {
      const catOk = category === 'All' || p.category === category;
      const q = search.trim().toLowerCase();
      const searchOk =
        !q ||
        p.title.toLowerCase().includes(q) ||
        p.creatorName.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q);
      return catOk && searchOk;
    });
  }, [posts, category, search]);

  const enterStudio = () => {
    useStudioStore
      .getState()
      .requireAuth('Log in to enter your PixelStudio workspace and start designing.', () => {
        useStudioStore.getState().setView('home');
      });
  };

  const startBlankDesign = () => {
    useStudioStore
      .getState()
      .requireAuth('Log in to create a new canvas in PixelStudio.', () => {
        useStudioStore.getState().setView('home');
        useStudioStore.getState().setActiveModal('new-doc');
      });
  };

  const openPostInStudio = (post: CreativePost) => {
    useStudioStore
      .getState()
      .requireAuth(`Sign in to open "${post.title}" inside PixelStudio and remix it.`, () => {
        setSelectedPost(null);
        if (post.templateId) {
          useStudioStore.getState().openTemplate(post.templateId);
          return;
        }
        if (post.imageUrl) {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = async () => {
            const store = useStudioStore.getState();
            store.createNewDocument({
              name: post.title,
              width: Math.min(1920, Math.max(600, img.naturalWidth)),
              height: Math.min(1920, Math.max(600, img.naturalHeight)),
              dpi: 144,
              background: { type: 'solid', color: '#FFFFFF' },
            });
            await store.addImageLayerFromDataUrl(
              post.imageUrl!,
              img.naturalWidth,
              img.naturalHeight,
              post.title
            );
          };
          img.src = post.imageUrl;
        } else {
          useStudioStore.getState().setView('home');
        }
      });
  };

  const handleToggleLike = (e: React.MouseEvent, postId: string) => {
    e.stopPropagation();
    useStudioStore
      .getState()
      .requireAuth('Sign in to appreciate and bookmark creative posts.', () => {
        useStudioStore.getState().toggleLikePost(postId);
      });
  };

  return (
    <div className="flex h-full w-full flex-col bg-[#FCF9FF] text-[#1E1533] overflow-hidden">
      {/* Clean 3-Zone Top Bar */}
      <header className="flex h-16 shrink-0 items-center justify-between gap-8 border-b border-[#EDE4F8] bg-white/95 px-6 backdrop-blur-xs">
        <button
          type="button"
          onClick={() => setCategory('All')}
          className="text-lg font-extrabold tracking-tight bg-gradient-to-r from-[#7C3AED] via-[#E11D74] to-[#FF5E3A] bg-clip-text text-transparent whitespace-nowrap shrink-0"
        >
          PixelStudio
        </button>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#615578]">
          <a href="#showcase" className="hover:text-[#7C3AED] transition-colors whitespace-nowrap shrink-0">
            Explore Posts
          </a>
          <button
            type="button"
            onClick={() => {
              setCategory('Posters');
              document.getElementById('showcase')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="hover:text-[#E11D74] transition-colors whitespace-nowrap shrink-0"
          >
            Posters
          </button>
          <button
            type="button"
            onClick={() => {
              setCategory('Illustration');
              document.getElementById('showcase')?.scrollIntoView({ behavior: 'smooth' });
            }}
            className="hover:text-[#FF5E3A] transition-colors whitespace-nowrap shrink-0"
          >
            Illustration
          </button>
          <button
            type="button"
            onClick={enterStudio}
            className="hover:text-[#7C3AED] transition-colors whitespace-nowrap shrink-0"
          >
            Studio Workspace
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          {user ? (
            <>
              <button
                type="button"
                onClick={enterStudio}
                className="flex items-center gap-2 rounded-lg bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#E11D74] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
              >
                <Paintbrush className="h-3.5 w-3.5" />
                Enter Studio
              </button>
              <button
                type="button"
                onClick={() => useStudioStore.getState().signOut()}
                title={`Signed in as ${user.name} — Sign Out`}
                className="flex items-center gap-1.5 rounded-lg border border-[#E8DDF5] bg-[#FAF6FF] px-2.5 py-2 text-xs font-medium text-[#473E5C] hover:bg-[#FFF0F7] hover:text-[#E11D74] transition-colors whitespace-nowrap shrink-0"
              >
                <span
                  style={{ backgroundColor: user.avatarColor }}
                  className="flex h-4 w-4 items-center justify-center rounded-full text-[9px] font-bold text-white"
                >
                  {user.name.slice(0, 1).toUpperCase()}
                </span>
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={enterStudio}
              className="flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#E11D74] px-4 py-2 text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity whitespace-nowrap shrink-0"
            >
              <LogIn className="h-3.5 w-3.5" />
              Enter Studio
            </button>
          )}
        </div>
      </header>

      {/* Scrollable Landing Content */}
      <main className="flex-1 overflow-y-auto">
        {/* Vibrant Split Editorial Hero */}
        <section className="mx-auto max-w-[1320px] px-6 pt-10 pb-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            {/* Left Copy Column */}
            <div className="lg:col-span-7 flex flex-col justify-between rounded-2xl border border-[#EDE4F8] bg-white p-7 sm:p-10">
              <div>
                <p className="text-xs font-semibold text-[#E11D74]">
                  Creative Showcase & Browser Design Studio
                </p>
                <h1 className="mt-3 text-4xl sm:text-5xl font-extrabold tracking-tight leading-[1.08] text-[#1E1533] [text-wrap:balance]">
                  Bold color, live layers, and{' '}
                  <span className="bg-gradient-to-r from-[#7C3AED] via-[#E11D74] to-[#FF5E3A] bg-clip-text text-transparent">
                    unstoppable creative posts.
                  </span>
                </h1>
                <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-[#615578]">
                  Browse vibrant posters, vector illustrations, brand identities, and chromatic
                  wallpapers crafted by creators. Log in to enter PixelStudio, remix any piece on
                  the canvas, and publish your own artwork.
                </p>
              </div>

              <div className="mt-8 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={startBlankDesign}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#E11D74] px-5 py-3 text-xs sm:text-sm font-semibold text-white shadow-md hover:opacity-95 transition-opacity whitespace-nowrap"
                >
                  <Sparkles className="h-4 w-4" />
                  Start Creating Now
                </button>
                <a
                  href="#showcase"
                  className="flex items-center gap-1.5 rounded-xl border border-[#E5DAF3] bg-[#FAF6FF] px-5 py-3 text-xs sm:text-sm font-semibold text-[#1E1533] hover:border-[#C084FC] hover:bg-[#F3EAFF] transition-colors whitespace-nowrap"
                >
                  Explore All {posts.length} Posts
                  <ArrowUpRight className="h-4 w-4 text-[#E11D74]" />
                </a>
              </div>
            </div>

            {/* Right Featured Artwork Visual */}
            <div
              onClick={() => setSelectedPost(posts[2] ?? posts[0] ?? null)}
              className="lg:col-span-5 group relative cursor-pointer overflow-hidden rounded-2xl border border-[#EDE4F8] bg-[#230C33] min-h-[300px]"
            >
              <img
                src="/src/assets/images/post_chromatic_waves_1795754919948.jpg"
                alt="Chromatic Ribbon featured digital art"
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-[#1E1533]/90 via-[#1E1533]/25 to-transparent" />
              <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between gap-4 text-white">
                <div>
                  <div className="text-xs font-medium text-[#FDE68A]">Featured Studio Piece</div>
                  <div className="mt-1 text-lg font-bold leading-snug">
                    Chromatic Ribbon — Electric Horizon
                  </div>
                  <div className="mt-1 text-xs text-[#E9DEFF]">
                    By Sora Takahashi · 1920 × 1080 px
                  </div>
                </div>
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs group-hover:bg-[#FF5E3A] transition-colors">
                  <ArrowUpRight className="h-4.5 w-4.5 text-white" />
                </span>
              </div>
            </div>
          </div>

          {/* Full-Width 4-Column Vibrant Highlight Strip */}
          <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: 'Creative Posts', value: `${posts.length} Live Works`, accent: '#7C3AED' },
              { label: 'Drawing & Vector Engine', value: '21 Pro Canvas Tools', accent: '#E11D74' },
              { label: 'Effects & Color Studio', value: 'Web Worker Filters', accent: '#FF5E3A' },
              { label: 'Multi-Format Export', value: 'PNG · SVG · WebP', accent: '#D97706' },
            ].map((item) => (
              <div
                key={item.label}
                className="flex items-center justify-between rounded-xl border border-[#EDE4F8] bg-white px-4 py-3.5"
              >
                <div>
                  <div className="text-[11px] font-medium text-[#7A6E91]">{item.label}</div>
                  <div className="mt-0.5 text-sm font-bold text-[#1E1533] tabular-nums">
                    {item.value}
                  </div>
                </div>
                <div
                  style={{ backgroundColor: item.accent }}
                  className="h-2.5 w-2.5 rounded-full shrink-0"
                  aria-hidden="true"
                />
              </div>
            ))}
          </div>
        </section>

        {/* All Creative Posts Showcase Section */}
        <section id="showcase" className="mx-auto max-w-[1320px] px-6 py-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-[#1E1533]">
                All Creative Posts
              </h2>
              <p className="mt-1 text-sm text-[#615578]">
                Click any artwork to inspect its color palette, or open it in PixelStudio to remix.
                {!user && ' Login is required when entering the studio.'}
              </p>
            </div>

            <div className="relative w-full md:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#81798F]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search posts, artists, styles..."
                className="w-full rounded-xl border border-[#E5DAF3] bg-white py-2 pl-9 pr-3 text-xs text-[#1E1533] placeholder:text-[#81798F] focus:border-[#7C3AED]"
              />
            </div>
          </div>

          {/* Vibrant Category Filter Bar */}
          <div className="flex flex-wrap items-center gap-2">
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-gradient-to-r from-[#7C3AED] to-[#E11D74] text-white shadow-xs'
                      : 'border border-[#E5DAF3] bg-white text-[#4E4366] hover:border-[#C084FC] hover:bg-[#F7F2FF]'
                  }`}
                >
                  {cat}
                </button>
              );
            })}
          </div>

          {/* Creative Posts Masonry-Feel Grid */}
          {filteredPosts.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D8C7F0] bg-white py-16 text-center">
              <Layers className="h-8 w-8 text-[#C084FC]" />
              <p className="mt-3 text-sm font-semibold text-[#1E1533]">No matching creative posts</p>
              <button
                type="button"
                onClick={() => {
                  setCategory('All');
                  setSearch('');
                }}
                className="mt-3 rounded-lg bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white hover:bg-[#6D28D9]"
              >
                Show All Posts
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
              {filteredPosts.map((post) => {
                const imgSrc = post.imageUrl || templateThumbs[post.id];
                const isLiked = likedIds.includes(post.id);
                const displayLikes = post.likes + (isLiked ? 1 : 0);

                return (
                  <article
                    key={post.id}
                    onClick={() => setSelectedPost(post)}
                    className="group flex cursor-pointer flex-col overflow-hidden rounded-2xl border border-[#EDE4F8] bg-white transition-all duration-200 hover:-translate-y-0.5 hover:border-[#C084FC] hover:shadow-lg"
                  >
                    {/* Artwork Frame */}
                    <div className="relative h-60 w-full overflow-hidden bg-[#F4EEFF]">
                      {imgSrc ? (
                        <img
                          src={imgSrc}
                          alt={post.title}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div
                          style={{
                            background: `linear-gradient(135deg, ${post.palette[0] ?? '#7C3AED'}, ${post.palette[1] ?? '#E11D74'})`,
                          }}
                          className="flex h-full w-full items-center justify-center p-4 text-center text-sm font-bold text-white"
                        >
                          {post.title}
                        </div>
                      )}

                      {/* Hover Quick Enter Overlay */}
                      <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-[#1E1533]/80 via-transparent to-transparent p-3.5 opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            openPostInStudio(post);
                          }}
                          className="rounded-lg bg-gradient-to-r from-[#FF5E3A] to-[#E11D74] px-3 py-1.5 text-[11px] font-semibold text-white shadow-sm hover:opacity-95 whitespace-nowrap"
                        >
                          Open in Studio
                        </button>
                        <button
                          type="button"
                          onClick={(e) => handleToggleLike(e, post.id)}
                          aria-label={`Like ${post.title}`}
                          className={`flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold backdrop-blur-xs transition-colors ${
                            isLiked
                              ? 'bg-[#E11D74] text-white'
                              : 'bg-white/90 text-[#1E1533] hover:bg-white'
                          }`}
                        >
                          <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-current' : ''}`} />
                          <span className="tabular-nums">{displayLikes}</span>
                        </button>
                      </div>
                    </div>

                    {/* Clean Card Info (Zero-pill metadata) */}
                    <div className="flex flex-1 flex-col justify-between p-4">
                      <div>
                        <h3 className="text-sm font-bold text-[#1E1533] group-hover:text-[#7C3AED] line-clamp-1">
                          {post.title}
                        </h3>
                        <div className="mt-1 flex items-center gap-1.5 text-xs text-[#7A6E91]">
                          <span>{post.category}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-[11px] tabular-nums">{post.dimensions}</span>
                        </div>
                      </div>

                      <div className="mt-3.5 flex items-center justify-between pt-3 border-t border-[#F3ECFC]">
                        <div className="flex items-center gap-2 min-w-0">
                          <span
                            style={{ backgroundColor: post.creatorAvatarColor }}
                            className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-white"
                          >
                            {post.creatorName.slice(0, 1).toUpperCase()}
                          </span>
                          <span className="truncate text-xs font-medium text-[#3D3354]">
                            {post.creatorName}
                          </span>
                        </div>

                        {/* Palette Swatches */}
                        <div className="flex items-center gap-1 shrink-0">
                          {post.palette.slice(0, 4).map((hex, i) => (
                            <span
                              key={`${hex}-${i}`}
                              title={hex}
                              style={{ backgroundColor: hex }}
                              className="h-3.5 w-3.5 rounded-full border border-black/10"
                            />
                          ))}
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Bottom Studio Callout Footer */}
        <footer className="mt-8 border-t border-[#EDE4F8] bg-white">
          <div className="mx-auto flex max-w-[1320px] flex-col sm:flex-row items-center justify-between gap-4 px-6 py-6 text-xs text-[#7A6E91]">
            <div className="flex items-center gap-3">
              <span className="font-bold text-[#1E1533]">PixelStudio</span>
              <span aria-hidden="true">·</span>
              <span>Digital Painting, Vector Design, Typography & Local Effects</span>
            </div>
            <button
              type="button"
              onClick={enterStudio}
              className="font-semibold text-[#7C3AED] hover:text-[#E11D74] transition-colors"
            >
              {user ? 'Open My Studio Workspace →' : 'Log In to Enter Studio →'}
            </button>
          </div>
        </footer>
      </main>

      {/* Post Lightbox Inspection Modal */}
      {selectedPost && (
        <div
          onClick={() => setSelectedPost(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#1E1533]/65 p-4 backdrop-blur-xs"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="grid max-h-[88vh] w-full max-w-4xl grid-cols-1 md:grid-cols-12 overflow-hidden rounded-2xl border border-[#EDE4F8] bg-white shadow-2xl"
          >
            <div className="md:col-span-7 flex items-center justify-center bg-[#1E1533] p-4 min-h-[260px]">
              {(selectedPost.imageUrl || templateThumbs[selectedPost.id]) && (
                <img
                  src={selectedPost.imageUrl || templateThumbs[selectedPost.id]}
                  alt={selectedPost.title}
                  referrerPolicy="no-referrer"
                  className="max-h-[70vh] max-w-full rounded-lg object-contain"
                />
              )}
            </div>

            <div className="md:col-span-5 flex flex-col justify-between p-6 overflow-y-auto">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold text-[#E11D74]">
                      {selectedPost.category} · {selectedPost.dimensions}
                    </div>
                    <h3 className="mt-1 text-xl font-bold text-[#1E1533]">{selectedPost.title}</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPost(null)}
                    className="rounded-lg p-1.5 text-[#81798F] hover:bg-[#F5F0FF]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="mt-4 flex items-center gap-2.5">
                  <span
                    style={{ backgroundColor: selectedPost.creatorAvatarColor }}
                    className="flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold text-white"
                  >
                    {selectedPost.creatorName.slice(0, 1).toUpperCase()}
                  </span>
                  <div>
                    <div className="text-xs font-semibold text-[#1E1533]">
                      {selectedPost.creatorName}
                    </div>
                    <div className="text-[11px] text-[#7A6E91]">{selectedPost.creatorHandle}</div>
                  </div>
                </div>

                <p className="mt-4 text-xs leading-relaxed text-[#574C6E]">
                  {selectedPost.description}
                </p>

                <div className="mt-5">
                  <div className="text-[11px] font-semibold text-[#7A6E91]">Color Palette</div>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {selectedPost.palette.map((hex, i) => (
                      <div
                        key={`${hex}-${i}`}
                        className="flex items-center gap-1.5 rounded-lg border border-[#EDE4F8] bg-[#FCF9FF] px-2 py-1"
                      >
                        <span
                          style={{ backgroundColor: hex }}
                          className="h-4 w-4 rounded-md border border-black/10"
                        />
                        <span className="font-mono text-[11px] text-[#3D3354]">{hex}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="mt-6 flex items-center gap-2.5 pt-4 border-t border-[#EDE4F8]">
                <button
                  type="button"
                  onClick={() => openPostInStudio(selectedPost)}
                  className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#7C3AED] via-[#C026D3] to-[#E11D74] px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:opacity-95"
                >
                  <Paintbrush className="h-3.5 w-3.5" />
                  {user ? 'Open & Remix in Studio' : 'Log In to Remix in Studio'}
                </button>
                <button
                  type="button"
                  onClick={(e) => handleToggleLike(e, selectedPost.id)}
                  className={`flex items-center gap-1.5 rounded-xl border px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                    likedIds.includes(selectedPost.id)
                      ? 'border-[#E11D74] bg-[#FFF0F7] text-[#E11D74]'
                      : 'border-[#E5DAF3] bg-white text-[#473E5C] hover:bg-[#FAF6FF]'
                  }`}
                >
                  <Heart
                    className={`h-3.5 w-3.5 ${likedIds.includes(selectedPost.id) ? 'fill-current' : ''}`}
                  />
                  <span className="tabular-nums">
                    {selectedPost.likes + (likedIds.includes(selectedPost.id) ? 1 : 0)}
                  </span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
