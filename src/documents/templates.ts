import {
  createRasterLayer,
  createTextLayer,
  createVectorLayer,
  generateId,
} from '../layers/layerUtils';
import { buildPolygonPoints } from '../vectors/vectorUtils';
import type { DocumentBackground, Layer, StudioDocument } from '../types/document';

export interface DocumentPreset {
  id: string;
  name: string;
  category:
    | 'Social Media'
    | 'Posters'
    | 'Logos'
    | 'Illustrations'
    | 'Wallpapers'
    | 'Icons'
    | 'Presentations'
    | 'Website Graphics';
  width: number;
  height: number;
  dpi: number;
  description: string;
}

export const DOCUMENT_PRESETS: DocumentPreset[] = [
  { id: 'ig-square', name: 'Social Square Post', category: 'Social Media', width: 1080, height: 1080, dpi: 72, description: '1:1 feed graphic' },
  { id: 'ig-story', name: 'Vertical Story', category: 'Social Media', width: 1080, height: 1920, dpi: 72, description: '9:16 vertical story' },
  { id: 'poster-a3', name: 'Exhibition Poster', category: 'Posters', width: 1200, height: 1600, dpi: 300, description: '3:4 print poster' },
  { id: 'flyer-std', name: 'Event Flyer', category: 'Posters', width: 1000, height: 1400, dpi: 300, description: 'A5 studio flyer' },
  { id: 'logo-sq', name: 'Brand Logo Mark', category: 'Logos', width: 800, height: 800, dpi: 300, description: 'Scalable brand emblem' },
  { id: 'illus-art', name: 'Illustration Canvas', category: 'Illustrations', width: 1400, height: 1000, dpi: 300, description: 'High-res painting board' },
  { id: 'wallpaper-hd', name: 'Desktop Wallpaper', category: 'Wallpapers', width: 1920, height: 1080, dpi: 72, description: '16:9 widescreen display' },
  { id: 'icon-app', name: 'App Icon Tile', category: 'Icons', width: 512, height: 512, dpi: 144, description: '512px crisp vector icon' },
  { id: 'deck-slide', name: 'Presentation Slide', category: 'Presentations', width: 1600, height: 900, dpi: 150, description: '16:9 keynote graphic' },
  { id: 'web-banner', name: 'Website Hero Banner', category: 'Website Graphics', width: 1600, height: 640, dpi: 72, description: 'Wide editorial header' },
];

export function createBlankDocument(options: {
  name: string;
  width: number;
  height: number;
  dpi?: number;
  background?: DocumentBackground;
}): StudioDocument {
  const now = Date.now();
  const width = Math.max(16, Math.min(8192, Math.round(options.width)));
  const height = Math.max(16, Math.min(8192, Math.round(options.height)));
  const paintLayer = createRasterLayer(width, height, 'Layer 1');

  return {
    id: generateId('doc'),
    name: options.name.trim() || 'Untitled Design',
    width,
    height,
    dpi: options.dpi ?? 72,
    background: options.background ?? { type: 'solid', color: '#FFFFFF' },
    layers: [paintLayer],
    guides: [],
    createdAt: now,
    updatedAt: now,
  };
}

export interface StudioTemplate {
  id: string;
  name: string;
  category:
    | 'Social Media'
    | 'Posters'
    | 'Flyers'
    | 'Banners'
    | 'Logos'
    | 'Wallpapers'
    | 'Profile Graphics'
    | 'Illustrations'
    | 'Icons';
  width: number;
  height: number;
  accentColor: string;
  secondaryColor: string;
  description: string;
  build: () => StudioDocument;
}

function makeDocFromLayers(
  name: string,
  width: number,
  height: number,
  dpi: number,
  background: DocumentBackground,
  layers: Layer[]
): StudioDocument {
  const now = Date.now();
  return {
    id: generateId('doc'),
    name,
    width,
    height,
    dpi,
    background,
    layers,
    guides: [],
    createdAt: now,
    updatedAt: now,
  };
}

export const STUDIO_TEMPLATES: StudioTemplate[] = [
  {
    id: 'tpl-social-launch',
    name: 'Botanical Studio Drop',
    category: 'Social Media',
    width: 1080,
    height: 1080,
    accentColor: '#7148C9',
    secondaryColor: '#F8DDF0',
    description: 'Editable square launch post with layered vector arch & editorial type',
    build: () =>
      makeDocFromLayers(
        'Botanical Studio Drop',
        1080,
        1080,
        72,
        {
          type: 'gradient',
          color: '#FAF8FF',
          gradient: {
            type: 'linear',
            angle: 135,
            stops: [
              { offset: 0, color: '#FAF8FF' },
              { offset: 0.55, color: '#F3EEFF' },
              { offset: 1, color: '#F8DDF0' },
            ],
          },
        },
        [
          createVectorLayer(
            {
              kind: 'ellipse',
              fillType: 'gradient',
              fillColor: '#A78BFA',
              fillOpacity: 0.35,
              fillGradient: {
                type: 'radial',
                angle: 0,
                stops: [
                  { offset: 0, color: '#A78BFA' },
                  { offset: 1, color: '#F8DDF0' },
                ],
              },
              strokeEnabled: false,
              strokeColor: '#7148C9',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              closed: true,
            },
            140,
            120,
            800,
            800,
            'Soft Halo'
          ),
          createVectorLayer(
            {
              kind: 'rect',
              fillType: 'solid',
              fillColor: '#FFFFFF',
              fillOpacity: 0.92,
              strokeEnabled: true,
              strokeColor: '#E8E1F0',
              strokeWidth: 3,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              cornerRadius: 36,
              closed: true,
            },
            110,
            110,
            860,
            860,
            'Frame Card'
          ),
          createVectorLayer(
            {
              kind: 'polygon',
              fillType: 'gradient',
              fillColor: '#7148C9',
              fillOpacity: 1,
              fillGradient: {
                type: 'linear',
                angle: 45,
                stops: [
                  { offset: 0, color: '#7148C9' },
                  { offset: 1, color: '#DB2777' },
                ],
              },
              strokeEnabled: false,
              strokeColor: '#29243A',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              sides: 8,
              starInnerRatio: 0.52,
              points: buildPolygonPoints(180, 180, 8, 0.52),
              closed: true,
            },
            720,
            175,
            180,
            180,
            'Accent Starburst'
          ),
          createTextLayer(
            {
              content: 'AUTUMN COLLECTION · 2026',
              fontFamily: '"Plus Jakarta Sans", "Avenir Next", sans-serif',
              fontSize: 26,
              fontWeight: 600,
              fontStyle: 'normal',
              letterSpacing: 4,
              lineHeight: 1.2,
              align: 'left',
              color: '#7148C9',
              textTransform: 'uppercase',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            180,
            210,
            520,
            50,
            'Eyebrow Label'
          ),
          createTextLayer(
            {
              content: 'Lavender\nAtelier\nEdition',
              fontFamily: 'Georgia, "Times New Roman", serif',
              fontSize: 112,
              fontWeight: 700,
              fontStyle: 'normal',
              letterSpacing: -2,
              lineHeight: 1.05,
              align: 'left',
              color: '#29243A',
              textTransform: 'none',
              outlineEnabled: false,
              outlineColor: '#FFFFFF',
              outlineWidth: 0,
            },
            180,
            300,
            720,
            400,
            'Main Headline'
          ),
          createTextLayer(
            {
              content: 'Crafted geometric prints & botanical studies — open studio exhibition.',
              fontFamily: '"Plus Jakarta Sans", "Avenir Next", sans-serif',
              fontSize: 32,
              fontWeight: 400,
              fontStyle: 'normal',
              letterSpacing: 0,
              lineHeight: 1.45,
              align: 'left',
              color: '#81798F',
              textTransform: 'none',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            180,
            740,
            680,
            130,
            'Subheadline'
          ),
          createRasterLayer(1080, 1080, 'Sketch Overlay'),
        ]
      ),
  },
  {
    id: 'tpl-poster-gallery',
    name: 'Modern Form Exhibition',
    category: 'Posters',
    width: 1200,
    height: 1600,
    accentColor: '#29243A',
    secondaryColor: '#A78BFA',
    description: 'Swiss-inspired gallery exhibition poster with bold geometric composition',
    build: () =>
      makeDocFromLayers(
        'Modern Form Exhibition',
        1200,
        1600,
        300,
        { type: 'solid', color: '#FAF8FF' },
        [
          createVectorLayer(
            {
              kind: 'rect',
              fillType: 'solid',
              fillColor: '#29243A',
              fillOpacity: 1,
              strokeEnabled: false,
              strokeColor: '#29243A',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'butt',
              strokeJoin: 'miter',
              cornerRadius: 0,
              closed: true,
            },
            80,
            80,
            1040,
            760,
            'Dark Stage Block'
          ),
          createVectorLayer(
            {
              kind: 'ellipse',
              fillType: 'gradient',
              fillColor: '#A78BFA',
              fillOpacity: 1,
              fillGradient: {
                type: 'linear',
                angle: 135,
                stops: [
                  { offset: 0, color: '#E9DEFF' },
                  { offset: 0.5, color: '#A78BFA' },
                  { offset: 1, color: '#7148C9' },
                ],
              },
              strokeEnabled: false,
              strokeColor: '#FFFFFF',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              closed: true,
            },
            220,
            170,
            560,
            560,
            'Primary Sphere'
          ),
          createVectorLayer(
            {
              kind: 'ellipse',
              fillType: 'solid',
              fillColor: '#F8DDF0',
              fillOpacity: 0.9,
              strokeEnabled: false,
              strokeColor: '#FFFFFF',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              closed: true,
            },
            620,
            340,
            340,
            340,
            'Rose Accent Orb'
          ),
          createTextLayer(
            {
              content: 'MODERN\nFORMS 04',
              fontFamily: 'Futura, "Century Gothic", sans-serif',
              fontSize: 138,
              fontWeight: 700,
              fontStyle: 'normal',
              letterSpacing: -2,
              lineHeight: 1.0,
              align: 'left',
              color: '#29243A',
              textTransform: 'uppercase',
              outlineEnabled: false,
              outlineColor: '#FFFFFF',
              outlineWidth: 0,
            },
            80,
            910,
            1040,
            310,
            'Poster Title'
          ),
          createTextLayer(
            {
              content: 'CONTEMPORARY GRAPHIC SYSTEMS & SPATIAL COMPOSITION\nOCTOBER 18 – NOVEMBER 24 · GALLERY WEST',
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: 28,
              fontWeight: 500,
              fontStyle: 'normal',
              letterSpacing: 1.5,
              lineHeight: 1.6,
              align: 'left',
              color: '#81798F',
              textTransform: 'uppercase',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            80,
            1320,
            1040,
            160,
            'Exhibition Details'
          ),
        ]
      ),
  },
  {
    id: 'tpl-flyer-workshop',
    name: 'Typography Workshop Flyer',
    category: 'Flyers',
    width: 1000,
    height: 1400,
    accentColor: '#B8336A',
    secondaryColor: '#E9DEFF',
    description: 'Studio print flyer with asymmetric bands and structured typography',
    build: () =>
      makeDocFromLayers(
        'Typography Workshop Flyer',
        1000,
        1400,
        300,
        { type: 'solid', color: '#FFFFFF' },
        [
          createVectorLayer(
            {
              kind: 'rect',
              fillType: 'gradient',
              fillColor: '#E9DEFF',
              fillOpacity: 1,
              fillGradient: {
                type: 'linear',
                angle: 160,
                stops: [
                  { offset: 0, color: '#F3EEFF' },
                  { offset: 1, color: '#F8DDF0' },
                ],
              },
              strokeEnabled: false,
              strokeColor: '#7148C9',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'butt',
              strokeJoin: 'miter',
              cornerRadius: 48,
              closed: true,
            },
            60,
            60,
            880,
            1280,
            'Backdrop Panel'
          ),
          createVectorLayer(
            {
              kind: 'polygon',
              fillType: 'solid',
              fillColor: '#7148C9',
              fillOpacity: 1,
              strokeEnabled: false,
              strokeColor: '#29243A',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              sides: 6,
              points: buildPolygonPoints(280, 280, 6),
              closed: true,
            },
            600,
            160,
            280,
            280,
            'Hex Emblem'
          ),
          createTextLayer(
            {
              content: 'Aa',
              fontFamily: 'Georgia, serif',
              fontSize: 132,
              fontWeight: 700,
              fontStyle: 'italic',
              letterSpacing: 0,
              lineHeight: 1.1,
              align: 'center',
              color: '#FFFFFF',
              textTransform: 'none',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            600,
            225,
            280,
            160,
            'Specimen Glyph'
          ),
          createTextLayer(
            {
              content: 'Editorial\nType Lab',
              fontFamily: 'Georgia, serif',
              fontSize: 120,
              fontWeight: 700,
              fontStyle: 'normal',
              letterSpacing: -2,
              lineHeight: 1.05,
              align: 'left',
              color: '#29243A',
              textTransform: 'none',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            120,
            520,
            760,
            280,
            'Workshop Title'
          ),
          createTextLayer(
            {
              content: 'Weekend intensive covering hierarchy, modular grids, optical spacing, and expressive poster lettering.\n\nSaturday · 10:00 AM – 4:00 PM · Studio 2B',
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: 30,
              fontWeight: 400,
              fontStyle: 'normal',
              letterSpacing: 0,
              lineHeight: 1.55,
              align: 'left',
              color: '#473E5C',
              textTransform: 'none',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            120,
            880,
            740,
            340,
            'Schedule Copy'
          ),
        ]
      ),
  },
  {
    id: 'tpl-banner-hero',
    name: 'Editorial Hero Banner',
    category: 'Banners',
    width: 1600,
    height: 640,
    accentColor: '#7148C9',
    secondaryColor: '#F3EEFF',
    description: 'Wide website header banner with layered lavender geometry',
    build: () =>
      makeDocFromLayers(
        'Editorial Hero Banner',
        1600,
        640,
        72,
        {
          type: 'gradient',
          color: '#29243A',
          gradient: {
            type: 'linear',
            angle: 115,
            stops: [
              { offset: 0, color: '#29243A' },
              { offset: 0.65, color: '#4B2D8A' },
              { offset: 1, color: '#7148C9' },
            ],
          },
        },
        [
          createVectorLayer(
            {
              kind: 'ellipse',
              fillType: 'solid',
              fillColor: '#A78BFA',
              fillOpacity: 0.25,
              strokeEnabled: true,
              strokeColor: '#E9DEFF',
              strokeWidth: 2,
              strokeOpacity: 0.4,
              strokeCap: 'round',
              strokeJoin: 'round',
              closed: true,
            },
            1060,
            -80,
            620,
            620,
            'Ambient Ring'
          ),
          createVectorLayer(
            {
              kind: 'ellipse',
              fillType: 'solid',
              fillColor: '#F8DDF0',
              fillOpacity: 0.22,
              strokeEnabled: false,
              strokeColor: '#FFFFFF',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              closed: true,
            },
            1240,
            190,
            360,
            360,
            'Soft Rose Glow'
          ),
          createTextLayer(
            {
              content: 'Design Without Compromise.',
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: 82,
              fontWeight: 700,
              fontStyle: 'normal',
              letterSpacing: -1.5,
              lineHeight: 1.1,
              align: 'left',
              color: '#FFFFFF',
              textTransform: 'none',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            110,
            165,
            980,
            210,
            'Banner Headline'
          ),
          createTextLayer(
            {
              content: 'Precision vectors, expressive brushes, and local layer workflows crafted for studios.',
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: 30,
              fontWeight: 400,
              fontStyle: 'normal',
              letterSpacing: 0,
              lineHeight: 1.45,
              align: 'left',
              color: '#E9DEFF',
              textTransform: 'none',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            110,
            395,
            880,
            120,
            'Banner Subtitle'
          ),
        ]
      ),
  },
  {
    id: 'tpl-logo-monogram',
    name: 'Geometric Monogram Emblem',
    category: 'Logos',
    width: 800,
    height: 800,
    accentColor: '#7148C9',
    secondaryColor: '#29243A',
    description: 'Editable vector brand emblem with transparent background ready for SVG export',
    build: () =>
      makeDocFromLayers(
        'Geometric Monogram Emblem',
        800,
        800,
        300,
        { type: 'transparent', color: '#FFFFFF' },
        [
          createVectorLayer(
            {
              kind: 'polygon',
              fillType: 'gradient',
              fillColor: '#7148C9',
              fillOpacity: 1,
              fillGradient: {
                type: 'linear',
                angle: 135,
                stops: [
                  { offset: 0, color: '#A78BFA' },
                  { offset: 1, color: '#7148C9' },
                ],
              },
              strokeEnabled: true,
              strokeColor: '#29243A',
              strokeWidth: 8,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              sides: 6,
              points: buildPolygonPoints(520, 520, 6),
              closed: true,
            },
            140,
            140,
            520,
            520,
            'Outer Hexagon Shield'
          ),
          createVectorLayer(
            {
              kind: 'polygon',
              fillType: 'none',
              fillColor: '#FFFFFF',
              fillOpacity: 1,
              strokeEnabled: true,
              strokeColor: '#FFFFFF',
              strokeWidth: 6,
              strokeOpacity: 0.7,
              strokeCap: 'round',
              strokeJoin: 'round',
              sides: 6,
              points: buildPolygonPoints(420, 420, 6),
              closed: true,
            },
            190,
            190,
            420,
            420,
            'Inner Wireframe'
          ),
          createTextLayer(
            {
              content: 'PS',
              fontFamily: 'Georgia, serif',
              fontSize: 210,
              fontWeight: 700,
              fontStyle: 'normal',
              letterSpacing: -6,
              lineHeight: 1.0,
              align: 'center',
              color: '#FFFFFF',
              textTransform: 'uppercase',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            190,
            290,
            420,
            240,
            'Monogram Letters'
          ),
        ]
      ),
  },
  {
    id: 'tpl-wallpaper-dusk',
    name: 'Amethyst Dusk Horizon',
    category: 'Wallpapers',
    width: 1920,
    height: 1080,
    accentColor: '#A78BFA',
    secondaryColor: '#F8DDF0',
    description: 'Layered 16:9 vector landscape wallpaper with atmospheric horizon bands',
    build: () =>
      makeDocFromLayers(
        'Amethyst Dusk Horizon',
        1920,
        1080,
        72,
        {
          type: 'gradient',
          color: '#F3EEFF',
          gradient: {
            type: 'linear',
            angle: 180,
            stops: [
              { offset: 0, color: '#29243A' },
              { offset: 0.45, color: '#7148C9' },
              { offset: 0.78, color: '#D8B4FE' },
              { offset: 1, color: '#F8DDF0' },
            ],
          },
        },
        [
          createVectorLayer(
            {
              kind: 'ellipse',
              fillType: 'gradient',
              fillColor: '#FFF5F8',
              fillOpacity: 0.95,
              fillGradient: {
                type: 'radial',
                angle: 0,
                stops: [
                  { offset: 0, color: '#FFFFFF' },
                  { offset: 1, color: '#F8DDF0' },
                ],
              },
              strokeEnabled: false,
              strokeColor: '#FFFFFF',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              closed: true,
            },
            760,
            220,
            400,
            400,
            'Luminous Moon'
          ),
          createVectorLayer(
            {
              kind: 'path',
              fillType: 'solid',
              fillColor: '#5B37A8',
              fillOpacity: 0.72,
              strokeEnabled: false,
              strokeColor: '#29243A',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              points: [
                { x: 0, y: 420 },
                { x: 380, y: 120 },
                { x: 780, y: 260 },
                { x: 1240, y: 60 },
                { x: 1620, y: 210 },
                { x: 1920, y: 110 },
                { x: 1920, y: 500 },
                { x: 0, y: 500 },
              ],
              closed: true,
            },
            0,
            580,
            1920,
            500,
            'Distant Ridge'
          ),
          createVectorLayer(
            {
              kind: 'path',
              fillType: 'solid',
              fillColor: '#29243A',
              fillOpacity: 1,
              strokeEnabled: false,
              strokeColor: '#29243A',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              points: [
                { x: 0, y: 240 },
                { x: 460, y: 40 },
                { x: 960, y: 220 },
                { x: 1480, y: 70 },
                { x: 1920, y: 190 },
                { x: 1920, y: 380 },
                { x: 0, y: 380 },
              ],
              closed: true,
            },
            0,
            700,
            1920,
            380,
            'Foreground Peaks'
          ),
        ]
      ),
  },
  {
    id: 'tpl-profile-frame',
    name: 'Creator Avatar Badge',
    category: 'Profile Graphics',
    width: 800,
    height: 800,
    accentColor: '#DB2777',
    secondaryColor: '#A78BFA',
    description: 'Centered avatar frame with layered rings and crisp monogram placeholder',
    build: () =>
      makeDocFromLayers(
        'Creator Avatar Badge',
        800,
        800,
        72,
        {
          type: 'gradient',
          color: '#E9DEFF',
          gradient: {
            type: 'linear',
            angle: 135,
            stops: [
              { offset: 0, color: '#E9DEFF' },
              { offset: 1, color: '#F8DDF0' },
            ],
          },
        },
        [
          createVectorLayer(
            {
              kind: 'ellipse',
              fillType: 'gradient',
              fillColor: '#7148C9',
              fillOpacity: 1,
              fillGradient: {
                type: 'linear',
                angle: 45,
                stops: [
                  { offset: 0, color: '#7148C9' },
                  { offset: 1, color: '#DB2777' },
                ],
              },
              strokeEnabled: true,
              strokeColor: '#FFFFFF',
              strokeWidth: 16,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              closed: true,
            },
            130,
            130,
            540,
            540,
            'Avatar Medallion'
          ),
          createTextLayer(
            {
              content: 'AK',
              fontFamily: '"Plus Jakarta Sans", sans-serif',
              fontSize: 196,
              fontWeight: 700,
              fontStyle: 'normal',
              letterSpacing: 4,
              lineHeight: 1.0,
              align: 'center',
              color: '#FFFFFF',
              textTransform: 'uppercase',
              outlineEnabled: false,
              outlineColor: '#29243A',
              outlineWidth: 0,
            },
            160,
            300,
            480,
            220,
            'Creator Initials'
          ),
        ]
      ),
  },
  {
    id: 'tpl-illustration-scene',
    name: 'Still Life Study Canvas',
    category: 'Illustrations',
    width: 1200,
    height: 900,
    accentColor: '#9333EA',
    secondaryColor: '#F2CC8F',
    description: 'Editable vector underpainting with a ready paint layer for brush sketching',
    build: () =>
      makeDocFromLayers(
        'Still Life Study Canvas',
        1200,
        900,
        300,
        { type: 'solid', color: '#FFFBF5' },
        [
          createVectorLayer(
            {
              kind: 'rect',
              fillType: 'solid',
              fillColor: '#F3EEFF',
              fillOpacity: 1,
              strokeEnabled: false,
              strokeColor: '#29243A',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'butt',
              strokeJoin: 'miter',
              cornerRadius: 0,
              closed: true,
            },
            0,
            580,
            1200,
            320,
            'Table Surface'
          ),
          createVectorLayer(
            {
              kind: 'ellipse',
              fillType: 'solid',
              fillColor: '#F8DDF0',
              fillOpacity: 0.9,
              strokeEnabled: false,
              strokeColor: '#29243A',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              closed: true,
            },
            390,
            110,
            420,
            420,
            'Sun Backdrop'
          ),
          createVectorLayer(
            {
              kind: 'rect',
              fillType: 'gradient',
              fillColor: '#7148C9',
              fillOpacity: 1,
              fillGradient: {
                type: 'linear',
                angle: 135,
                stops: [
                  { offset: 0, color: '#A78BFA' },
                  { offset: 1, color: '#5A35AA' },
                ],
              },
              strokeEnabled: false,
              strokeColor: '#29243A',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              cornerRadius: 96,
              closed: true,
            },
            460,
            310,
            240,
            340,
            'Ceramic Vessel'
          ),
          createVectorLayer(
            {
              kind: 'ellipse',
              fillType: 'solid',
              fillColor: '#E07A5F',
              fillOpacity: 1,
              strokeEnabled: false,
              strokeColor: '#29243A',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              closed: true,
            },
            640,
            540,
            140,
            135,
            'Terracotta Fruit'
          ),
          createRasterLayer(1200, 900, 'Brush Paint Layer'),
        ]
      ),
  },
  {
    id: 'tpl-icon-studio',
    name: 'Layered App Icon Tile',
    category: 'Icons',
    width: 512,
    height: 512,
    accentColor: '#7148C9',
    secondaryColor: '#F8DDF0',
    description: 'Crisp 512px squircle app icon with layered vector glyph',
    build: () =>
      makeDocFromLayers(
        'Layered App Icon Tile',
        512,
        512,
        144,
        { type: 'transparent', color: '#FFFFFF' },
        [
          createVectorLayer(
            {
              kind: 'rect',
              fillType: 'gradient',
              fillColor: '#7148C9',
              fillOpacity: 1,
              fillGradient: {
                type: 'linear',
                angle: 135,
                stops: [
                  { offset: 0, color: '#A78BFA' },
                  { offset: 0.6, color: '#7148C9' },
                  { offset: 1, color: '#4B2896' },
                ],
              },
              strokeEnabled: false,
              strokeColor: '#FFFFFF',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              cornerRadius: 112,
              closed: true,
            },
            24,
            24,
            464,
            464,
            'Icon Base Tile'
          ),
          createVectorLayer(
            {
              kind: 'polygon',
              fillType: 'solid',
              fillColor: '#FFFFFF',
              fillOpacity: 0.96,
              strokeEnabled: false,
              strokeColor: '#FFFFFF',
              strokeWidth: 0,
              strokeOpacity: 1,
              strokeCap: 'round',
              strokeJoin: 'round',
              sides: 4,
              starInnerRatio: 0.44,
              points: buildPolygonPoints(240, 240, 4, 0.44),
              closed: true,
            },
            136,
            136,
            240,
            240,
            'Center Emblem'
          ),
        ]
      ),
  },
];
