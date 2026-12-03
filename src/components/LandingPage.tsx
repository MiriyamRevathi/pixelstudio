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
