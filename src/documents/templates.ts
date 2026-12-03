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
