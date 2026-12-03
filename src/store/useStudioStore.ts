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
