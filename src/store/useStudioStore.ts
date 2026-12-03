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
