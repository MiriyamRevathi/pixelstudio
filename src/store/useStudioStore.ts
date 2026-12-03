import { create } from 'zustand';
import {
  getCurrentSessionUser,
  signInDemoCreator,
  signInLocalUser,
  signOutLocalUser,
  signUpLocalUser,
  type StudioUser,
} from '../auth/localAuth';
import { canvasBuffers } from '../canvas/bufferStore';
import { renderDocumentThumbnail, renderDocumentToCanvas } from '../canvas/renderer';
import { DEFAULT_SWATCH_PALETTES, type SwatchPalette } from '../colors/colorUtils';
import {
  loadLikedPostIds,
  loadUserPublishedPosts,
  saveLikedPostIds,
  saveUserPublishedPost,
  SEEDED_CREATIVE_POSTS,
  type CreativePost,
  type CreativePostCategory,
} from '../documents/creativePosts';
import {
  DEFAULT_PREFERENCES,
  deleteAssetFromDb,
  deleteProjectFromDb,
  duplicateProjectInDb,
  listAssetsFromDb,
  listProjectsFromDb,
  loadProjectFromDb,
  loadSettingFromDb,
  parseSerializedProject,
  saveAssetToDb,
  saveProjectToDb,
  saveSettingToDb,
} from '../documents/persistence';
import { createBlankDocument, STUDIO_TEMPLATES } from '../documents/templates';
import { applyEffectsToCanvas } from '../effects/effectsEngine';
import { collectDocumentBitmaps } from '../export/exportEngine';
import {
  createHistorySnapshot,
  createInitialHistoryState,
  jumpToHistorySnapshot,
  markPresentAsCheckpoint,
  pushHistorySnapshot,
  redoHistory,
  undoHistory,
  type HistoryStackState,
} from '../history/historyManager';
import {
  createAdjustmentLayer,
  createImageLayer,
  createRasterLayer,
  createTextLayer,
  createVectorLayer,
  deleteLayerFromList,
  duplicateLayerInList,
  generateId,
  groupLayersInList,
  moveLayerStep,
  renameLayerInList,
  reorderLayerInList,
  ungroupLayerInList,
} from '../layers/layerUtils';
import { applySelectionClip, invertSelection } from '../selection/selectionUtils';
import { flipTransformHorizontal, flipTransformVertical, getEffectiveSize } from '../transforms/transformUtils';
import { parseSvgToLayers } from '../vectors/vectorUtils';
import {
  DEFAULT_ADJUSTMENTS,
  type BrushSettings,
  type DocumentBackground,
  type GuideLine,
  type ImageAdjustments,
  type Layer,
  type ProjectMetadata,
  type SelectionState,
  type ShapeToolSettings,
  type StudioAsset,
  type StudioDocument,
  type TextObject,
  type TextToolSettings,
  type ToolId,
  type Transform,
  type VectorObject,
  type WorkspacePreferences,
} from '../types/document';

export type ActiveModal =
  | 'none'
  | 'new-doc'
  | 'export'
  | 'effects'
  | 'templates'
  | 'assets'
  | 'settings'
  | 'resize-canvas'
  | 'shortcuts'
  | 'publish-post';

export type RightPanelTab = 'properties' | 'layers' | 'color' | 'history';

export interface CropRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PendingGuard {
  title: string;
  message: string;
  onDiscard: () => void;
}

interface StudioState {
  view: 'landing' | 'home' | 'editor';
  currentUser: StudioUser | null;
  authModalOpen: boolean;
  authPromptReason: string | null;
  pendingAuthAction: (() => void) | null;
  creativePosts: CreativePost[];
  likedPostIds: string[];

  document: StudioDocument | null;
  activeLayerId: string | null;
  selectedLayerIds: string[];
  activeTool: ToolId;

  primaryColor: string;
  secondaryColor: string;
  recentColors: string[];
  palettes: SwatchPalette[];

  brushSettings: BrushSettings;
  shapeSettings: ShapeToolSettings;
  textSettings: TextToolSettings;

  selection: SelectionState | null;
  cropRect: CropRect | null;

  zoom: number;
  panX: number;
  panY: number;
  cursorPos: { x: number; y: number } | null;

  preferences: WorkspacePreferences;
  history: HistoryStackState;
  isDirty: boolean;
  lastSavedAt: number | null;
  toastMessage: string | null;

  recentProjects: ProjectMetadata[];
  assets: StudioAsset[];
  renderVersion: number;

  activeModal: ActiveModal;
  rightTab: RightPanelTab;
  pendingGuard: PendingGuard | null;
  previewEffect: { layerId: string; adjustments: ImageAdjustments } | null;
  isFullscreen: boolean;

  // Init, Auth & navigation
  initFromStorage: () => Promise<void>;
  setView: (view: 'landing' | 'home' | 'editor') => void;
  requireAuth: (reason: string, action: () => void) => void;
  closeAuthModal: () => void;
  signIn: (input: { email: string; password: string }) => Promise<void>;
  signUp: (input: { name: string; email: string; password: string; role?: string }) => Promise<void>;
  signInAsDemo: () => Promise<void>;
  signOut: () => void;
  toggleLikePost: (postId: string) => void;
  publishCurrentCanvasAsPost: (input: {
    title: string;
    category: CreativePostCategory;
    description: string;
    previewDataUrl: string;
  }) => void;
  setActiveModal: (modal: ActiveModal) => void;
  setRightTab: (tab: RightPanelTab) => void;
  setToast: (msg: string | null) => void;
  requestGuardedAction: (title: string, message: string, action: () => void) => void;
  clearPendingGuard: () => void;
  toggleFullscreen: () => void;

  // Document lifecycle
  createNewDocument: (opts: {
    name: string;
    width: number;
    height: number;
    dpi?: number;
    background?: DocumentBackground;
  }) => void;
  openTemplate: (templateId: string) => void;
  openProjectById: (id: string) => Promise<void>;
  importProjectJson: (rawJson: string) => Promise<void>;
  saveCurrentProject: (silent?: boolean) => Promise<void>;
  deleteSavedProject: (id: string) => Promise<void>;
  duplicateSavedProject: (id: string) => Promise<void>;
  renameDocument: (name: string) => void;
  updateDocumentBackground: (bg: DocumentBackground) => void;
  resizeDocument: (width: number, height: number, scaleContent: boolean) => void;
  cropDocument: (rect: CropRect) => void;

  // Guides & Viewport
  setZoom: (zoom: number) => void;
  setPan: (x: number, y: number) => void;
  resetViewport: (viewportWidth?: number, viewportHeight?: number) => void;
  setCursorPos: (pos: { x: number; y: number } | null) => void;
  addGuide: (orientation: 'horizontal' | 'vertical', position: number) => void;
  removeGuide: (id: string) => void;
  clearGuides: () => void;
  updatePreferences: (patch: Partial<WorkspacePreferences>) => void;

  // Tools & Colors
  setActiveTool: (tool: ToolId) => void;
  setPrimaryColor: (hex: string) => void;
  setSecondaryColor: (hex: string) => void;
  swapColors: () => void;
  addSwatchToPalette: (paletteId: string, hex: string) => void;
  addCustomPalette: (name: string, colors: string[]) => void;
  updateBrushSettings: (patch: Partial<BrushSettings>) => void;
  updateShapeSettings: (patch: Partial<ShapeToolSettings>) => void;
  updateTextSettings: (patch: Partial<TextToolSettings>) => void;

  // Layers
  selectLayer: (id: string, additive?: boolean) => void;
  addRasterLayer: (name?: string) => string | null;
  addVectorLayer: (vector: VectorObject, x: number, y: number, w: number, h: number, name?: string) => string | null;
  addTextLayer: (x: number, y: number, initialContent?: string) => string | null;
  addImageLayerFromDataUrl: (dataUrl: string, naturalW: number, naturalH: number, name?: string) => Promise<string | null>;
  addAdjustmentLayer: (name?: string, initial?: Partial<ImageAdjustments>) => string | null;
  renameLayer: (id: string, name: string) => void;
  deleteLayer: (id: string) => void;
  duplicateLayer: (id: string) => void;
  reorderLayer: (fromIdx: number, toIdx: number) => void;
  moveLayer: (id: string, dir: 'up' | 'down') => void;
  groupSelectedLayers: () => void;
  ungroupLayer: (groupId: string) => void;
  mergeLayerDown: (id: string) => void;
  toggleLayerVisibility: (id: string) => void;
  toggleLayerLock: (id: string) => void;
  updateLayer: (id: string, patch: Partial<Layer>, commitLabel?: string) => void;
  updateLayerTransform: (id: string, patch: Partial<Transform>, commitLabel?: string) => void;
  flipActiveLayer: (axis: 'horizontal' | 'vertical') => void;
  rotateActiveLayer: (deltaDeg: number) => void;
  alignActiveLayer: (mode: 'left' | 'center-h' | 'right' | 'top' | 'center-v' | 'bottom') => void;
  importSvgToLayers: (svgText: string) => void;

  // Selection & Crop
  setSelection: (sel: SelectionState | null) => void;
  invertActiveSelection: () => void;
  clearSelection: () => void;
  clearSelectedPixels: () => void;
  fillSelectedPixels: (color: string) => void;
  setCropRect: (rect: CropRect | null) => void;

  // Effects
  setPreviewEffect: (preview: { layerId: string; adjustments: ImageAdjustments } | null) => void;
  applyEffectsToActiveLayer: (adjustments: ImageAdjustments, mode: 'non-destructive' | 'bake') => Promise<void>;

  // History
  commitHistory: (label: string, isCheckpoint?: boolean) => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  jumpHistory: (snapshotId: string) => Promise<void>;
  saveCheckpoint: (name?: string) => void;
  bumpRenderVersion: () => void;

  // Assets
  addAsset: (asset: Omit<StudioAsset, 'id' | 'createdAt'>) => Promise<void>;
  removeAsset: (id: string) => Promise<void>;
  placeAssetOnCanvas: (asset: StudioAsset) => Promise<void>;
}

async function restoreBuffersFromMap(
  doc: StudioDocument,
  bitmaps: Record<string, string>
): Promise<void> {
  const tasks: Promise<unknown>[] = [];
  for (const layer of doc.layers) {
    if (layer.type === 'raster') {
      const url = bitmaps[layer.bitmapId] ?? layer.dataUrl;
      if (url) {
        tasks.push(canvasBuffers.loadFromDataUrl(layer.bitmapId, url, doc.width, doc.height));
      } else {
        canvasBuffers.ensureBuffer(layer.bitmapId, doc.width, doc.height);
      }
    } else if (layer.type === 'image') {
      const url = bitmaps[layer.bitmapId] ?? layer.sourceDataUrl;
      if (url) {
        tasks.push(
          canvasBuffers.loadFromDataUrl(
            layer.bitmapId,
            url,
            layer.naturalWidth,
            layer.naturalHeight
          )
        );
      }
    }
  }
  await Promise.all(tasks);
}

function hydrateBlankBuffers(doc: StudioDocument): void {
  for (const layer of doc.layers) {
    if (layer.type === 'raster') {
      canvasBuffers.ensureBuffer(layer.bitmapId, doc.width, doc.height);
    }
  }
}

export const useStudioStore = create<StudioState>((set, get) => ({
  view: 'landing',
  currentUser: getCurrentSessionUser(),
  authModalOpen: false,
  authPromptReason: null,
  pendingAuthAction: null,
  creativePosts: [...loadUserPublishedPosts(), ...SEEDED_CREATIVE_POSTS],
  likedPostIds: loadLikedPostIds(),

  document: null,
  activeLayerId: null,
  selectedLayerIds: [],
  activeTool: 'brush',

  primaryColor: '#7C3AED',
  secondaryColor: '#E11D74',
  recentColors: ['#7C3AED', '#E11D74', '#FF5E3A', '#F59E0B', '#10B981', '#1E1533'],
  palettes: DEFAULT_SWATCH_PALETTES,

  brushSettings: {
    size: 18,
    opacity: 1,
    hardness: 0.85,
    flow: 0.9,
    smoothing: 0.35,
    pressureSize: true,
    pressureOpacity: false,
  },

  shapeSettings: {
    fillType: 'solid',
    fillColor: '#A78BFA',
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
    strokeWidth: 3,
    cornerRadius: 12,
    polygonSides: 6,
  },

  textSettings: {
    fontFamily: '"Plus Jakarta Sans", "Avenir Next", "Segoe UI", sans-serif',
    fontSize: 56,
    fontWeight: 700,
    fontStyle: 'normal',
    letterSpacing: 0,
    lineHeight: 1.2,
    align: 'left',
    textTransform: 'none',
    outlineEnabled: false,
    outlineColor: '#29243A',
    outlineWidth: 2,
  },

  selection: null,
  cropRect: null,

  zoom: 0.75,
  panX: 0,
  panY: 0,
  cursorPos: null,

  preferences: DEFAULT_PREFERENCES,
  history: createInitialHistoryState(45),
  isDirty: false,
  lastSavedAt: null,
  toastMessage: null,

  recentProjects: [],
  assets: [],
  renderVersion: 0,

  activeModal: 'none',
  rightTab: 'layers',
  pendingGuard: null,
  previewEffect: null,
  isFullscreen: false,

  initFromStorage: async () => {
    const [projects, assets, savedPrefs, savedPalettes] = await Promise.all([
      listProjectsFromDb(),
      listAssetsFromDb(),
      loadSettingFromDb<WorkspacePreferences>('preferences'),
      loadSettingFromDb<SwatchPalette[]>('palettes'),
    ]);
    set({
      recentProjects: projects,
      assets,
      currentUser: getCurrentSessionUser(),
      creativePosts: [...loadUserPublishedPosts(), ...SEEDED_CREATIVE_POSTS],
      likedPostIds: loadLikedPostIds(),
      preferences: savedPrefs ? { ...DEFAULT_PREFERENCES, ...savedPrefs } : DEFAULT_PREFERENCES,
      palettes: savedPalettes && savedPalettes.length > 0 ? savedPalettes : DEFAULT_SWATCH_PALETTES,
    });
  },

  setView: (view) => {
    if (view !== 'landing' && !get().currentUser) {
      get().requireAuth('Log in to enter the PixelStudio workspace.', () => set({ view }));
      return;
    }
    set({ view });
  },

  requireAuth: (reason, action) => {
    if (get().currentUser) {
      action();
      return;
    }
    set({
      authModalOpen: true,
      authPromptReason: reason,
      pendingAuthAction: action,
    });
  },

  closeAuthModal: () =>
    set({ authModalOpen: false, authPromptReason: null, pendingAuthAction: null }),

  signIn: async (input) => {
    const user = await signInLocalUser(input);
    const pending = get().pendingAuthAction;
    set({
      currentUser: user,
      authModalOpen: false,
      authPromptReason: null,
      pendingAuthAction: null,
      toastMessage: `Welcome back, ${user.name}`,
    });
    if (pending) pending();
  },

  signUp: async (input) => {
    const user = await signUpLocalUser(input);
    const pending = get().pendingAuthAction;
    set({
      currentUser: user,
      authModalOpen: false,
      authPromptReason: null,
      pendingAuthAction: null,
      toastMessage: `Welcome to PixelStudio, ${user.name}!`,
    });
    if (pending) pending();
  },

  signInAsDemo: async () => {
    const user = await signInDemoCreator();
    const pending = get().pendingAuthAction;
    set({
      currentUser: user,
      authModalOpen: false,
      authPromptReason: null,
      pendingAuthAction: null,
      toastMessage: `Signed in as ${user.name}`,
    });
    if (pending) pending();
  },

  signOut: () => {
    signOutLocalUser();
    set({
      currentUser: null,
      view: 'landing',
      activeModal: 'none',
      toastMessage: 'Signed out of PixelStudio',
    });
  },

  toggleLikePost: (postId) => {
    const existing = get().likedPostIds;
    const next = existing.includes(postId)
      ? existing.filter((id) => id !== postId)
      : [...existing, postId];
    saveLikedPostIds(next);
    set({ likedPostIds: next });
  },

  publishCurrentCanvasAsPost: ({ title, category, description, previewDataUrl }) => {
    const { document, currentUser, primaryColor, secondaryColor } = get();
    if (!document || !currentUser) return;
    const newPost: CreativePost = {
      id: generateId('post'),
      title,
      creatorName: currentUser.name,
      creatorHandle: currentUser.handle,
      creatorAvatarColor: currentUser.avatarColor,
      category,
      description:
        description || 'Original digital artwork created in PixelStudio.',
      dimensions: `${document.width} × ${document.height} px`,
      palette: [primaryColor, secondaryColor, '#FF5E3A', '#F59E0B'],
      likes: 1,
      imageUrl: previewDataUrl,
      aspectClass:
        document.width > document.height * 1.3
          ? 'aspect-[16/9]'
          : document.height > document.width * 1.15
            ? 'aspect-[3/4]'
            : 'aspect-square',
      createdAt: Date.now(),
      isUserPublished: true,
    };
    const userPosts = saveUserPublishedPost(newPost);
    set({
      creativePosts: [...userPosts, ...SEEDED_CREATIVE_POSTS],
      activeModal: 'none',
      toastMessage: `Published "${title}" to Creative Showcase!`,
    });
  },

  setActiveModal: (activeModal) => set({ activeModal }),
  setRightTab: (rightTab) => set({ rightTab }),
  setToast: (toastMessage) => set({ toastMessage }),

  requestGuardedAction: (title, message, action) => {
    const { isDirty, document } = get();
    if (!isDirty || !document) {
      action();
      return;
    }
    set({
      pendingGuard: {
        title,
        message,
        onDiscard: () => {
          set({ pendingGuard: null, isDirty: false });
          action();
        },
      },
    });
  },

  clearPendingGuard: () => set({ pendingGuard: null }),

  toggleFullscreen: () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      set({ isFullscreen: true });
    } else {
      document.exitFullscreen?.().catch(() => {});
      set({ isFullscreen: false });
    }
  },

  createNewDocument: (opts) => {
    canvasBuffers.clearAll();
    const doc = createBlankDocument(opts);
    hydrateBlankBuffers(doc);
    const bitmaps = collectDocumentBitmaps(doc);
    const initialSnap = createHistorySnapshot(doc, bitmaps, 'New Document', true);
    const history = pushHistorySnapshot(
      createInitialHistoryState(get().preferences.maxHistoryStates),
      initialSnap
    );

    set({
      view: 'editor',
      document: doc,
      activeLayerId: doc.layers[0]?.id ?? null,
      selectedLayerIds: doc.layers[0] ? [doc.layers[0].id] : [],
      selection: null,
      cropRect: null,
      history,
      isDirty: false,
      lastSavedAt: null,
      activeModal: 'none',
      renderVersion: get().renderVersion + 1,
    });
    get().resetViewport();
  },

  openTemplate: (templateId) => {
    const tpl = STUDIO_TEMPLATES.find((t) => t.id === templateId);
    if (!tpl) return;
    canvasBuffers.clearAll();
    const doc = tpl.build();
    hydrateBlankBuffers(doc);
    const bitmaps = collectDocumentBitmaps(doc);
    const initialSnap = createHistorySnapshot(doc, bitmaps, `Template: ${tpl.name}`, true);
    const history = pushHistorySnapshot(
      createInitialHistoryState(get().preferences.maxHistoryStates),
      initialSnap
    );
    const topLayer = doc.layers[doc.layers.length - 1];

    set({
      view: 'editor',
      document: doc,
      activeLayerId: topLayer?.id ?? null,
      selectedLayerIds: topLayer ? [topLayer.id] : [],
      selection: null,
      cropRect: null,
      history,
      isDirty: false,
      lastSavedAt: null,
      activeModal: 'none',
      renderVersion: get().renderVersion + 1,
      toastMessage: `Opened editable template "${tpl.name}"`,
    });
    get().resetViewport();
  },

  openProjectById: async (id) => {
    const rec = await loadProjectFromDb(id);
    if (!rec) {
      set({ toastMessage: 'Project could not be found in local storage.' });
      return;
    }
    canvasBuffers.clearAll();
    const doc = structuredClone(rec.file.document);
    await restoreBuffersFromMap(doc, rec.file.bitmaps);
    const bitmaps = collectDocumentBitmaps(doc);
    const snap = createHistorySnapshot(doc, bitmaps, 'Opened Project', true);
    const history = pushHistorySnapshot(
      createInitialHistoryState(get().preferences.maxHistoryStates),
      snap
    );
    const topLayer = doc.layers[doc.layers.length - 1];
    set({
      view: 'editor',
      document: doc,
      activeLayerId: topLayer?.id ?? null,
      selectedLayerIds: topLayer ? [topLayer.id] : [],
      selection: null,
      cropRect: null,
      history,
      isDirty: false,
      lastSavedAt: rec.meta.updatedAt,
      activeModal: 'none',
      renderVersion: get().renderVersion + 1,
      toastMessage: `Loaded "${doc.name}"`,
    });
    get().resetViewport();
  },

  importProjectJson: async (rawJson) => {
    const parsed = parseSerializedProject(rawJson);
    canvasBuffers.clearAll();
    const doc = structuredClone(parsed.document);
    await restoreBuffersFromMap(doc, parsed.bitmaps);
    const bitmaps = collectDocumentBitmaps(doc);
    const snap = createHistorySnapshot(doc, bitmaps, 'Imported Project', true);
    const history = pushHistorySnapshot(
      createInitialHistoryState(get().preferences.maxHistoryStates),
      snap
    );
    const topLayer = doc.layers[doc.layers.length - 1];
    set({
      view: 'editor',
      document: doc,
      activeLayerId: topLayer?.id ?? null,
      selectedLayerIds: topLayer ? [topLayer.id] : [],
      selection: null,
      cropRect: null,
      history,
      isDirty: true,
      activeModal: 'none',
      renderVersion: get().renderVersion + 1,
      toastMessage: `Imported "${doc.name}"`,
    });
    get().resetViewport();
  },

  saveCurrentProject: async (silent = false) => {
    const { document } = get();
    if (!document) return;
    const bitmaps = collectDocumentBitmaps(document);
    const thumb = renderDocumentThumbnail(document, 320);
    const meta = await saveProjectToDb(document, bitmaps, thumb);
    const recentProjects = await listProjectsFromDb();
    set({
      document: { ...document, updatedAt: meta.updatedAt },
      recentProjects,
      isDirty: false,
      lastSavedAt: meta.updatedAt,
      toastMessage: silent ? get().toastMessage : `Saved "${document.name}" locally`,
    });
  },

  deleteSavedProject: async (id) => {
    await deleteProjectFromDb(id);
    const recentProjects = await listProjectsFromDb();
    set({ recentProjects, toastMessage: 'Project deleted from local storage' });
  },

  duplicateSavedProject: async (id) => {
    await duplicateProjectInDb(id);
    const recentProjects = await listProjectsFromDb();
    set({ recentProjects, toastMessage: 'Project duplicated' });
  },

  renameDocument: (name) => {
    const { document } = get();
    if (!document || !name.trim()) return;
    set({ document: { ...document, name: name.trim() }, isDirty: true });
  },

  updateDocumentBackground: (background) => {
    const { document } = get();
    if (!document) return;
    set({
      document: { ...document, background },
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory('Change Background');
  },

  resizeDocument: (width, height, scaleContent) => {
    const { document } = get();
    if (!document) return;
    const nextW = Math.max(16, Math.min(8192, Math.round(width)));
    const nextH = Math.max(16, Math.min(8192, Math.round(height)));
    const sx = nextW / document.width;
    const sy = nextH / document.height;

    const nextLayers = document.layers.map((layer) => {
      if (layer.type === 'raster') {
        if (scaleContent) {
          canvasBuffers.resizeBuffer(layer.bitmapId, nextW, nextH);
        } else {
          canvasBuffers.cropBuffer(layer.bitmapId, 0, 0, nextW, nextH);
        }
        return {
          ...layer,
          transform: { ...layer.transform, width: nextW, height: nextH },
        };
      }
      if (!scaleContent) return layer;
      return {
        ...layer,
        transform: {
          ...layer.transform,
          x: Math.round(layer.transform.x * sx),
          y: Math.round(layer.transform.y * sy),
          width: Math.max(4, Math.round(layer.transform.width * sx)),
          height: Math.max(4, Math.round(layer.transform.height * sy)),
        },
      };
    });

    set({
      document: { ...document, width: nextW, height: nextH, layers: nextLayers },
      selection: null,
      renderVersion: get().renderVersion + 1,
      activeModal: 'none',
    });
    get().commitHistory(`Resize Canvas (${nextW}×${nextH})`);
  },

  cropDocument: (rect) => {
    const { document } = get();
    if (!document) return;
    const cx = Math.max(0, Math.round(rect.x));
    const cy = Math.max(0, Math.round(rect.y));
    const cw = Math.max(16, Math.min(document.width - cx, Math.round(rect.width)));
    const ch = Math.max(16, Math.min(document.height - cy, Math.round(rect.height)));

    const nextLayers = document.layers.map((layer) => {
      if (layer.type === 'raster') {
        canvasBuffers.cropBuffer(layer.bitmapId, cx, cy, cw, ch);
        return {
          ...layer,
          transform: { ...layer.transform, x: 0, y: 0, width: cw, height: ch },
        };
      }
      return {
        ...layer,
        transform: {
          ...layer.transform,
          x: layer.transform.x - cx,
          y: layer.transform.y - cy,
        },
      };
    });

    set({
      document: { ...document, width: cw, height: ch, layers: nextLayers },
      cropRect: null,
      selection: null,
      activeTool: 'move',
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory(`Crop (${cw}×${ch})`);
  },

  setZoom: (zoom) => set({ zoom: Math.max(0.1, Math.min(16, zoom)) }),
  setPan: (panX, panY) => set({ panX, panY }),
  resetViewport: (viewportWidth = 900, viewportHeight = 620) => {
    const { document } = get();
    if (!document) return;
    const fit = Math.min(
      (viewportWidth - 96) / Math.max(1, document.width),
      (viewportHeight - 96) / Math.max(1, document.height),
      1
    );
    set({ zoom: Math.max(0.15, Number(fit.toFixed(2))), panX: 0, panY: 0 });
  },
  setCursorPos: (cursorPos) => set({ cursorPos }),

  addGuide: (orientation, position) => {
    const { document } = get();
    if (!document) return;
    const guide: GuideLine = {
      id: generateId('guide'),
      orientation,
      position: Math.round(position),
    };
    set({
      document: { ...document, guides: [...document.guides, guide] },
      isDirty: true,
    });
  },

  removeGuide: (id) => {
    const { document } = get();
    if (!document) return;
    set({
      document: { ...document, guides: document.guides.filter((g) => g.id !== id) },
      isDirty: true,
    });
  },

  clearGuides: () => {
    const { document } = get();
    if (!document) return;
    set({ document: { ...document, guides: [] }, isDirty: true });
  },

  updatePreferences: (patch) => {
    const next = { ...get().preferences, ...patch };
    set({ preferences: next });
    void saveSettingToDb('preferences', next);
  },

  setActiveTool: (activeTool) => {
    const { document } = get();
    if (activeTool === 'crop' && document) {
      set({
        activeTool,
        cropRect: { x: 0, y: 0, width: document.width, height: document.height },
      });
    } else {
      set({ activeTool, cropRect: null });
    }
  },

  setPrimaryColor: (hex) => {
    const norm = hex.toUpperCase();
    const recent = [norm, ...get().recentColors.filter((c) => c !== norm)].slice(0, 12);
    set({
      primaryColor: norm,
      recentColors: recent,
      shapeSettings: { ...get().shapeSettings, fillColor: norm },
    });
  },

  setSecondaryColor: (hex) => set({ secondaryColor: hex.toUpperCase() }),

  swapColors: () => {
    const { primaryColor, secondaryColor } = get();
    set({ primaryColor: secondaryColor, secondaryColor: primaryColor });
  },

  addSwatchToPalette: (paletteId, hex) => {
    const norm = hex.toUpperCase();
    const next = get().palettes.map((p) =>
      p.id === paletteId && !p.colors.includes(norm)
        ? { ...p, colors: [...p.colors, norm] }
        : p
    );
    set({ palettes: next });
    void saveSettingToDb('palettes', next);
  },

  addCustomPalette: (name, colors) => {
    const next = [
      ...get().palettes,
      { id: generateId('pal'), name: name.trim() || 'Custom Palette', colors },
    ];
    set({ palettes: next });
    void saveSettingToDb('palettes', next);
  },

  updateBrushSettings: (patch) =>
    set({ brushSettings: { ...get().brushSettings, ...patch } }),

  updateShapeSettings: (patch) =>
    set({ shapeSettings: { ...get().shapeSettings, ...patch } }),

  updateTextSettings: (patch) =>
    set({ textSettings: { ...get().textSettings, ...patch } }),

  selectLayer: (id, additive = false) => {
    if (!additive) {
      set({ activeLayerId: id, selectedLayerIds: [id] });
      return;
    }
    const existing = get().selectedLayerIds;
    const next = existing.includes(id) ? existing.filter((x) => x !== id) : [...existing, id];
    set({
      activeLayerId: id,
      selectedLayerIds: next.length > 0 ? next : [id],
    });
  },

  addRasterLayer: (name) => {
    const { document } = get();
    if (!document) return null;
    const count = document.layers.filter((l) => l.type === 'raster').length + 1;
    const layer = createRasterLayer(document.width, document.height, name ?? `Paint Layer ${count}`);
    canvasBuffers.ensureBuffer(layer.bitmapId, document.width, document.height);
    set({
      document: { ...document, layers: [...document.layers, layer] },
      activeLayerId: layer.id,
      selectedLayerIds: [layer.id],
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory(`Add ${layer.name}`);
    return layer.id;
  },

  addVectorLayer: (vector, x, y, w, h, name) => {
    const { document } = get();
    if (!document) return null;
    const labelMap: Record<VectorObject['kind'], string> = {
      rect: 'Rectangle',
      ellipse: 'Ellipse',
      polygon: 'Polygon',
      line: 'Line',
      path: 'Vector Path',
    };
    const count = document.layers.filter((l) => l.type === 'vector').length + 1;
    const layer = createVectorLayer(vector, x, y, w, h, name ?? `${labelMap[vector.kind]} ${count}`);
    set({
      document: { ...document, layers: [...document.layers, layer] },
      activeLayerId: layer.id,
      selectedLayerIds: [layer.id],
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory(`Create ${layer.name}`);
    return layer.id;
  },

  addTextLayer: (x, y, initialContent = 'Double-click or edit text') => {
    const { document, textSettings, primaryColor } = get();
    if (!document) return null;
    const textObj: TextObject = {
      content: initialContent,
      fontFamily: textSettings.fontFamily,
      fontSize: textSettings.fontSize,
      fontWeight: textSettings.fontWeight,
      fontStyle: textSettings.fontStyle,
      letterSpacing: textSettings.letterSpacing,
      lineHeight: textSettings.lineHeight,
      align: textSettings.align,
      color: primaryColor,
      textTransform: textSettings.textTransform,
      outlineEnabled: textSettings.outlineEnabled,
      outlineColor: textSettings.outlineColor,
      outlineWidth: textSettings.outlineWidth,
    };
    const layer = createTextLayer(
      textObj,
      Math.round(x),
      Math.round(y),
      Math.min(document.width - 40, Math.max(280, textSettings.fontSize * 9)),
      Math.max(80, Math.round(textSettings.fontSize * textSettings.lineHeight * 1.6)),
      `Text ${document.layers.filter((l) => l.type === 'text').length + 1}`
    );
    set({
      document: { ...document, layers: [...document.layers, layer] },
      activeLayerId: layer.id,
      selectedLayerIds: [layer.id],
      rightTab: 'properties',
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory('Add Text Layer');
    return layer.id;
  },

  addImageLayerFromDataUrl: async (dataUrl, naturalW, naturalH, name = 'Imported Image') => {
    const { document } = get();
    if (!document) return null;
    const layer = createImageLayer(dataUrl, naturalW, naturalH, document.width, document.height, name);
    await canvasBuffers.loadFromDataUrl(layer.bitmapId, dataUrl, naturalW, naturalH);
    set({
      document: { ...document, layers: [...document.layers, layer] },
      activeLayerId: layer.id,
      selectedLayerIds: [layer.id],
      activeTool: 'move',
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory(`Import ${name}`);
    return layer.id;
  },

  addAdjustmentLayer: (name = 'Color Adjustment', initial = {}) => {
    const { document } = get();
    if (!document) return null;
    const layer = createAdjustmentLayer(name, initial, document.width, document.height);
    set({
      document: { ...document, layers: [...document.layers, layer] },
      activeLayerId: layer.id,
      selectedLayerIds: [layer.id],
      rightTab: 'properties',
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory(`Add ${name}`);
    return layer.id;
  },

  renameLayer: (id, name) => {
    const { document } = get();
    if (!document) return;
    set({
      document: { ...document, layers: renameLayerInList(document.layers, id, name) },
    });
    get().commitHistory(`Rename Layer`);
  },

  deleteLayer: (id) => {
    const { document, activeLayerId } = get();
    if (!document || document.layers.length <= 1) {
      set({ toastMessage: 'Document must have at least one layer.' });
      return;
    }
    const nextLayers = deleteLayerFromList(document.layers, id);
    const nextActive =
      activeLayerId === id ? (nextLayers[nextLayers.length - 1]?.id ?? null) : activeLayerId;
    set({
      document: { ...document, layers: nextLayers },
      activeLayerId: nextActive,
      selectedLayerIds: nextActive ? [nextActive] : [],
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory('Delete Layer');
  },

  duplicateLayer: (id) => {
    const { document } = get();
    if (!document) return;
    const { layers, duplicatedId, bitmapCloneMap } = duplicateLayerInList(document.layers, id);
    for (const [newBmpId, srcBmpId] of Object.entries(bitmapCloneMap)) {
      if (srcBmpId) canvasBuffers.cloneBuffer(srcBmpId, newBmpId);
    }
    set({
      document: { ...document, layers },
      activeLayerId: duplicatedId ?? get().activeLayerId,
      selectedLayerIds: duplicatedId ? [duplicatedId] : get().selectedLayerIds,
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory('Duplicate Layer');
  },

  reorderLayer: (fromIdx, toIdx) => {
    const { document } = get();
    if (!document) return;
    const nextLayers = reorderLayerInList(document.layers, fromIdx, toIdx);
    set({
      document: { ...document, layers: nextLayers },
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory('Reorder Layers');
  },

  moveLayer: (id, dir) => {
    const { document } = get();
    if (!document) return;
    const nextLayers = moveLayerStep(document.layers, id, dir);
    set({
      document: { ...document, layers: nextLayers },
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory(dir === 'up' ? 'Bring Layer Forward' : 'Send Layer Backward');
  },

  groupSelectedLayers: () => {
    const { document, selectedLayerIds, activeLayerId } = get();
    if (!document) return;
    const ids = selectedLayerIds.length > 0 ? selectedLayerIds : activeLayerId ? [activeLayerId] : [];
    const { layers, groupId } = groupLayersInList(document.layers, ids, document.width, document.height);
    if (!groupId) return;
    set({
      document: { ...document, layers },
      activeLayerId: groupId,
      selectedLayerIds: [groupId],
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory('Group Layers');
  },

  ungroupLayer: (groupId) => {
    const { document } = get();
    if (!document) return;
    const layers = ungroupLayerInList(document.layers, groupId);
    set({
      document: { ...document, layers },
      activeLayerId: layers[layers.length - 1]?.id ?? null,
      selectedLayerIds: layers[layers.length - 1] ? [layers[layers.length - 1].id] : [],
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory('Ungroup Layers');
  },

  mergeLayerDown: (id) => {
    const { document } = get();
    if (!document) return;
    const idx = document.layers.findIndex((l) => l.id === id);
    if (idx <= 0) {
      set({ toastMessage: 'No layer below to merge with.' });
      return;
    }
    const upper = document.layers[idx];
    const lower = document.layers[idx - 1];
    if (upper.type === 'group' || lower.type === 'group') {
      set({ toastMessage: 'Ungroup layers before merging.' });
      return;
    }

    // Render lower + upper onto a fresh raster layer buffer
    const mergedLayer = createRasterLayer(document.width, document.height, `${lower.name} (Merged)`);
    const miniDoc: StudioDocument = {
      ...document,
      background: { type: 'transparent', color: '#FFFFFF' },
      layers: [lower, upper],
    };
    const mergedCanvas = canvasBuffers.ensureBuffer(mergedLayer.bitmapId, document.width, document.height);
    renderDocumentToCanvas(mergedCanvas, miniDoc, { drawCheckerboard: false, includeBackground: false });
    canvasBuffers.invalidateCache(mergedLayer.bitmapId);

    const nextLayers = [...document.layers];
    nextLayers.splice(idx - 1, 2, mergedLayer);
    set({
      document: { ...document, layers: nextLayers },
      activeLayerId: mergedLayer.id,
      selectedLayerIds: [mergedLayer.id],
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory('Merge Layers');
  },

  toggleLayerVisibility: (id) => {
    const { document } = get();
    if (!document) return;
    const nextLayers = document.layers.map((l) =>
      l.id === id ? { ...l, visible: !l.visible } : l
    );
    set({
      document: { ...document, layers: nextLayers },
      renderVersion: get().renderVersion + 1,
    });
    get().commitHistory('Toggle Visibility');
  },

  toggleLayerLock: (id) => {
    const { document } = get();
    if (!document) return;
    const nextLayers = document.layers.map((l) =>
      l.id === id ? { ...l, locked: !l.locked } : l
    );
    set({ document: { ...document, layers: nextLayers } });
    get().commitHistory('Toggle Lock');
  },

  updateLayer: (id, patch, commitLabel) => {
    const { document } = get();
    if (!document) return;
    const nextLayers = document.layers.map((l) =>
      l.id === id ? ({ ...l, ...patch } as Layer) : l
    );
    set({
      document: { ...document, layers: nextLayers },
      isDirty: true,
      renderVersion: get().renderVersion + 1,
    });
    if (commitLabel) {
      get().commitHistory(commitLabel);
    }
  },

  updateLayerTransform: (id, patch, commitLabel) => {
    const { document } = get();
    if (!document) return;
    const nextLayers = document.layers.map((l) =>
      l.id === id ? ({ ...l, transform: { ...l.transform, ...patch } } as Layer) : l
    );
    set({
      document: { ...document, layers: nextLayers },
      isDirty: true,
      renderVersion: get().renderVersion + 1,
    });
    if (commitLabel) {
      get().commitHistory(commitLabel);
    }
  },

  flipActiveLayer: (axis) => {
    const { document, activeLayerId } = get();
    if (!document || !activeLayerId) return;
    const layer = document.layers.find((l) => l.id === activeLayerId);
    if (!layer || layer.locked) return;
    const nextTransform =
      axis === 'horizontal'
        ? flipTransformHorizontal(layer.transform)
        : flipTransformVertical(layer.transform);
    get().updateLayerTransform(
      activeLayerId,
      nextTransform,
      axis === 'horizontal' ? 'Flip Horizontal' : 'Flip Vertical'
    );
  },

  rotateActiveLayer: (deltaDeg) => {
    const { document, activeLayerId } = get();
    if (!document || !activeLayerId) return;
    const layer = document.layers.find((l) => l.id === activeLayerId);
    if (!layer || layer.locked) return;
    const nextRot = (layer.transform.rotation + deltaDeg + 360) % 360;
    get().updateLayerTransform(activeLayerId, { rotation: nextRot }, `Rotate ${deltaDeg}°`);
  },

  alignActiveLayer: (mode) => {
    const { document, activeLayerId } = get();
    if (!document || !activeLayerId) return;
    const layer = document.layers.find((l) => l.id === activeLayerId);
    if (!layer || layer.locked) return;
    const { width, height } = getEffectiveSize(layer.transform);
    const patch: Partial<Transform> = {};
    if (mode === 'left') patch.x = 0;
    if (mode === 'center-h') patch.x = Math.round((document.width - width) / 2);
    if (mode === 'right') patch.x = Math.round(document.width - width);
    if (mode === 'top') patch.y = 0;
    if (mode === 'center-v') patch.y = Math.round((document.height - height) / 2);
    if (mode === 'bottom') patch.y = Math.round(document.height - height);
    get().updateLayerTransform(activeLayerId, patch, `Align ${mode}`);
  },

  importSvgToLayers: (svgText) => {
    const { document } = get();
    if (!document) return;
    const parsed = parseSvgToLayers(svgText, document.width, document.height);
    if (parsed.length === 0) {
      set({ toastMessage: 'No supported SVG shapes found in file.' });
      return;
    }
    const last = parsed[parsed.length - 1];
    set({
      document: { ...document, layers: [...document.layers, ...parsed] },
      activeLayerId: last.id,
      selectedLayerIds: [last.id],
      renderVersion: get().renderVersion + 1,
      toastMessage: `Imported ${parsed.length} SVG vector layer${parsed.length > 1 ? 's' : ''}`,
    });
    get().commitHistory('Import SVG');
  },

  setSelection: (selection) => set({ selection }),

  invertActiveSelection: () => {
    const { selection } = get();
    if (!selection) return;
    set({ selection: invertSelection(selection) });
  },

  clearSelection: () => set({ selection: null }),

  clearSelectedPixels: () => {
    const { document, activeLayerId, selection } = get();
    if (!document || !activeLayerId || !selection) return;
    const layer = document.layers.find((l) => l.id === activeLayerId);
    if (!layer || layer.locked || (layer.type !== 'raster' && layer.type !== 'image')) return;
    const buf = canvasBuffers.getBuffer(layer.bitmapId);
    if (!buf) return;
    const ctx = buf.getContext('2d');
    if (!ctx) return;

    ctx.save();
    applySelectionClip(ctx, selection, document.width, document.height);
    ctx.clearRect(0, 0, buf.width, buf.height);
    ctx.restore();
    canvasBuffers.invalidateCache(layer.bitmapId);
    set({ renderVersion: get().renderVersion + 1 });
    get().commitHistory('Clear Selection');
  },

  fillSelectedPixels: (color) => {
    const { document, activeLayerId, selection } = get();
    if (!document || !activeLayerId) return;
    const layer = document.layers.find((l) => l.id === activeLayerId);
    if (!layer || layer.locked || layer.type !== 'raster') return;
    const buf = canvasBuffers.ensureBuffer(layer.bitmapId, document.width, document.height);
    const ctx = buf.getContext('2d');
    if (!ctx) return;

    ctx.save();
    if (selection) {
      applySelectionClip(ctx, selection, document.width, document.height);
    }
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, buf.width, buf.height);
    ctx.restore();
    canvasBuffers.invalidateCache(layer.bitmapId);
    set({ renderVersion: get().renderVersion + 1 });
    get().commitHistory('Fill Selection');
  },

  setCropRect: (cropRect) => set({ cropRect }),

  setPreviewEffect: (previewEffect) =>
    set({ previewEffect, renderVersion: get().renderVersion + 1 }),

  applyEffectsToActiveLayer: async (adjustments, mode) => {
    const { document, activeLayerId } = get();
    if (!document || !activeLayerId) return;
    const layer = document.layers.find((l) => l.id === activeLayerId);
    if (!layer) return;

    if (mode === 'non-destructive' || (layer.type !== 'raster' && layer.type !== 'image')) {
      get().updateLayer(
        activeLayerId,
        { adjustments: { ...adjustments } } as Partial<Layer>,
        'Apply Adjustments'
      );
      set({ previewEffect: null, activeModal: 'none' });
      return;
    }

    // Destructive bake via Web Worker onto the raster/image buffer
    const buf = canvasBuffers.getBuffer(layer.bitmapId);
    if (!buf) return;
    const processed = await applyEffectsToCanvas(buf, adjustments);
    canvasBuffers.setBuffer(layer.bitmapId, processed);
    get().updateLayer(
      activeLayerId,
      { adjustments: { ...DEFAULT_ADJUSTMENTS } } as Partial<Layer>,
      'Bake Pixel Effects'
    );
    set({ previewEffect: null, activeModal: 'none' });
  },

  commitHistory: (label, isCheckpoint = false) => {
    const { document, history } = get();
    if (!document) return;
    const bitmaps = collectDocumentBitmaps(document);
    const snap = createHistorySnapshot(document, bitmaps, label, isCheckpoint);
    const nextHistory = pushHistorySnapshot(history, snap);
    set({ history: nextHistory, isDirty: true });
  },

  undo: async () => {
    const { history } = get();
    if (history.past.length === 0) return;
    const next = undoHistory(history);
    if (!next.present) return;
    const restoredDoc = structuredClone(next.present.document);
    await restoreBuffersFromMap(restoredDoc, next.present.bitmapDataUrls);
    set({
      history: next,
      document: restoredDoc,
      activeLayerId:
        restoredDoc.layers.find((l) => l.id === get().activeLayerId)?.id ??
        restoredDoc.layers[restoredDoc.layers.length - 1]?.id ??
        null,
      isDirty: true,
      renderVersion: get().renderVersion + 1,
    });
  },

  redo: async () => {
    const { history } = get();
    if (history.future.length === 0) return;
    const next = redoHistory(history);
    if (!next.present) return;
    const restoredDoc = structuredClone(next.present.document);
    await restoreBuffersFromMap(restoredDoc, next.present.bitmapDataUrls);
    set({
      history: next,
      document: restoredDoc,
      activeLayerId:
        restoredDoc.layers.find((l) => l.id === get().activeLayerId)?.id ??
        restoredDoc.layers[restoredDoc.layers.length - 1]?.id ??
        null,
      isDirty: true,
      renderVersion: get().renderVersion + 1,
    });
  },

  jumpHistory: async (snapshotId) => {
    const { history } = get();
    const next = jumpToHistorySnapshot(history, snapshotId);
    if (!next.present) return;
    const restoredDoc = structuredClone(next.present.document);
    await restoreBuffersFromMap(restoredDoc, next.present.bitmapDataUrls);
    set({
      history: next,
      document: restoredDoc,
      isDirty: true,
      renderVersion: get().renderVersion + 1,
    });
  },

  saveCheckpoint: (name) => {
    const next = markPresentAsCheckpoint(get().history, name);
    set({ history: next, toastMessage: 'History checkpoint saved' });
  },

  bumpRenderVersion: () => set({ renderVersion: get().renderVersion + 1 }),

  addAsset: async (assetData) => {
    const asset: StudioAsset = {
      ...assetData,
      id: generateId('asset'),
      createdAt: Date.now(),
    };
    await saveAssetToDb(asset);
    const assets = await listAssetsFromDb();
    set({ assets, toastMessage: `Saved "${asset.name}" to Asset Library` });
  },

  removeAsset: async (id) => {
    await deleteAssetFromDb(id);
    const assets = await listAssetsFromDb();
    set({ assets, toastMessage: 'Asset removed' });
  },

  placeAssetOnCanvas: async (asset) => {
    const { document } = get();
    if (!document) return;
    await get().addImageLayerFromDataUrl(asset.dataUrl, asset.width, asset.height, asset.name);
    set({ activeModal: 'none', toastMessage: `Placed "${asset.name}" onto canvas` });
  },
}));
