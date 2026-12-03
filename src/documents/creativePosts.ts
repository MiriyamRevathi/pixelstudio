export type CreativePostCategory =
  | 'Posters'
  | 'Illustration'
  | 'Branding'
  | 'Wallpapers'
  | 'Typography'
  | 'Social Media'
  | 'Icons';

export interface CreativePost {
  id: string;
  title: string;
  creatorName: string;
  creatorHandle: string;
  creatorAvatarColor: string;
  category: CreativePostCategory;
  description: string;
  dimensions: string;
  palette: string[];
  likes: number;
  imageUrl?: string;
  templateId?: string;
  aspectClass: 'aspect-[3/4]' | 'aspect-[4/3]' | 'aspect-[16/9]' | 'aspect-square';
  featured?: boolean;
  createdAt: number;
  isUserPublished?: boolean;
}

const POSTS_STORAGE_KEY = 'pixelstudio_community_posts_v1';
const LIKES_STORAGE_KEY = 'pixelstudio_liked_posts_v1';

export const SEEDED_CREATIVE_POSTS: CreativePost[] = [
  {
    id: 'post-botanical-risograph',
    title: 'Botanical Vibrations — Risograph Flora',
    creatorName: 'Elena Vance',
    creatorHandle: '@elenavance',
    creatorAvatarColor: '#E11D74',
    category: 'Posters',
    description:
      'Layered risograph-inspired floral exhibition poster pairing electric magenta, deep violet, and marigold ink overprint channels.',
    dimensions: '1200 × 1600 px',
    palette: ['#E11D74', '#7C3AED', '#FF5E3A', '#F59E0B', '#FFFBF2'],
    likes: 418,
    imageUrl: '/src/assets/images/post_botanical_poster_1795754919018.jpg',
    templateId: 'tpl-poster-gallery',
    aspectClass: 'aspect-[3/4]',
    featured: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 3,
  },
  {
    id: 'post-swiss-geometry',
    title: 'Aesthetic of Form — Swiss Geometric Study',
    creatorName: 'Jonas Keller',
    creatorHandle: '@jonaskeller',
    creatorAvatarColor: '#FF5E3A',
    category: 'Typography',
    description:
      'Interlocking vector arcs and bold modular grid typography balancing tangerine coral, magenta, and sunflower gold.',
    dimensions: '1600 × 1200 px',
    palette: ['#FF5E3A', '#D91B9B', '#F59E0B', '#3B0A35', '#F7F4EF'],
    likes: 329,
    imageUrl: '/src/assets/images/post_editorial_geometry_1795754920744.jpg',
    templateId: 'tpl-flyer-workshop',
    aspectClass: 'aspect-[4/3]',
    featured: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 7,
  },
  {
    id: 'post-chromatic-waves',
    title: 'Chromatic Ribbon — Electric Horizon',
    creatorName: 'Sora Takahashi',
    creatorHandle: '@sorawaves',
    creatorAvatarColor: '#7C3AED',
    category: 'Wallpapers',
    description:
      'Widescreen luminous ribbon curves painted with soft airbrush layers, radial glows, and sunset-to-violet gradient meshes.',
    dimensions: '1920 × 1080 px',
    palette: ['#7C3AED', '#EC4899', '#FF5E3A', '#F59E0B', '#230C33'],
    likes: 562,
    imageUrl: '/src/assets/images/post_chromatic_waves_1795754919948.jpg',
    templateId: 'tpl-wallpaper-dusk',
    aspectClass: 'aspect-[16/9]',
    featured: true,
    createdAt: Date.now() - 1000 * 60 * 60 * 12,
  },
  {
    id: 'post-aveline-branding',
    title: 'Aveline Atelier — Packaging & Identity',
    creatorName: 'Camille Moreau',
    creatorHandle: '@camilleatelier',
    creatorAvatarColor: '#9333EA',
    category: 'Branding',
    description:
      'Boutique luxury stationery and packaging identity system built on vivid ultraviolet and coral botanical motifs.',
    dimensions: '1400 × 1050 px',
    palette: ['#6D28D9', '#FF6B57', '#F472B6', '#3B1D5A', '#FDF8F5'],
    likes: 284,
    imageUrl: '/src/assets/images/post_brand_identity_1795754921235.jpg',
    templateId: 'tpl-logo-monogram',
    aspectClass: 'aspect-[4/3]',
    createdAt: Date.now() - 1000 * 60 * 60 * 19,
  },
  {
    id: 'post-creator-desk',
    title: 'Isometric Artist Desk — Vector Illustration',
    creatorName: 'Mateo Ruiz',
    creatorHandle: '@mateodraws',
    creatorAvatarColor: '#D97706',
    category: 'Illustration',
    description:
      'Playful flat-shaded studio scene crafted with crisp pen paths, rounded vector shapes, and warm marigold lighting.',
    dimensions: '1080 × 1080 px',
    palette: ['#FF5E3A', '#7C3AED', '#F59E0B', '#10B981', '#FDE68A'],
    likes: 491,
    imageUrl: '/src/assets/images/post_artist_desk_1795754923452.jpg',
    templateId: 'tpl-illustration-scene',
    aspectClass: 'aspect-square',
    createdAt: Date.now() - 1000 * 60 * 60 * 26,
  },
  {
    id: 'post-social-drop',
    title: 'Autumn Studio Drop — Editable Launch Card',
    creatorName: 'Priya Nair',
    creatorHandle: '@priyastudio',
    creatorAvatarColor: '#E11D74',
    category: 'Social Media',
    description:
      'Multi-layer square launch card featuring editable starburst geometry, layered halo gradients, and serif display type.',
    dimensions: '1080 × 1080 px',
    palette: ['#7C3AED', '#E11D74', '#C084FC', '#F8DDF0', '#1E1533'],
    likes: 215,
    templateId: 'tpl-social-launch',
    aspectClass: 'aspect-square',
    createdAt: Date.now() - 1000 * 60 * 60 * 32,
  },
  {
    id: 'post-icon-emblem',
    title: 'Prism Squircle — Vector App Icon',
    creatorName: 'Liam O’Connor',
    creatorHandle: '@liamicons',
    creatorAvatarColor: '#7C3AED',
    category: 'Icons',
    description:
      'Precision 512px vector icon tile with diagonal ultraviolet gradient fill and crisp four-point emblem ready for SVG export.',
    dimensions: '512 × 512 px',
    palette: ['#7C3AED', '#A855F7', '#E11D74', '#FFFFFF'],
    likes: 178,
    templateId: 'tpl-icon-studio',
    aspectClass: 'aspect-square',
    createdAt: Date.now() - 1000 * 60 * 60 * 40,
  },
  {
    id: 'post-editorial-banner',
    title: 'Design Without Compromise — Hero Header',
    creatorName: 'Nadia Al-Mansoor',
    creatorHandle: '@nadiagraphics',
    creatorAvatarColor: '#FF5E3A',
    category: 'Branding',
    description:
      'High-impact wide hero banner pairing deep plum gradient depth with glowing lavender rings and crisp headline typography.',
    dimensions: '1600 × 640 px',
    palette: ['#29243A', '#7C3AED', '#EC4899', '#F8DDF0'],
    likes: 243,
    templateId: 'tpl-banner-hero',
    aspectClass: 'aspect-[16/9]',
    createdAt: Date.now() - 1000 * 60 * 60 * 48,
  },
];

export function loadUserPublishedPosts(): CreativePost[] {
  try {
    const raw = localStorage.getItem(POSTS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CreativePost[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveUserPublishedPost(post: CreativePost): CreativePost[] {
  const existing = loadUserPublishedPosts();
  const next = [post, ...existing].slice(0, 24);
  try {
    localStorage.setItem(POSTS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage limit errors gracefully
  }
  return next;
}

export function loadLikedPostIds(): string[] {
  try {
    const raw = localStorage.getItem(LIKES_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveLikedPostIds(ids: string[]): void {
  try {
    localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(ids));
  } catch {
    // Ignore
  }
}
