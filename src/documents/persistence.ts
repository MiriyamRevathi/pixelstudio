import { generateId } from '../layers/layerUtils';
import type {
  ProjectMetadata,
  SerializedProjectFile,
  StudioAsset,
  StudioDocument,
  WorkspacePreferences,
} from '../types/document';

const DB_NAME = 'PixelStudioDB';
const DB_VERSION = 1;
const STORE_PROJECTS = 'projects';
const STORE_ASSETS = 'assets';
const STORE_SETTINGS = 'settings';

export interface StoredProjectRecord {
  id: string;
  meta: ProjectMetadata;
  file: SerializedProjectFile;
}

export const DEFAULT_PREFERENCES: WorkspacePreferences = {
  showGrid: false,
  gridSize: 32,
  showRulers: true,
  showGuides: true,
  snapToGrid: false,
  snapToGuides: true,
  snapToEdges: true,
  autosaveEnabled: true,
  autosaveIntervalSec: 30,
  canvasBackdrop: 'lavender',
  maxHistoryStates: 45,
};

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_PROJECTS)) {
        db.createObjectStore(STORE_PROJECTS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_ASSETS)) {
        db.createObjectStore(STORE_ASSETS, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SETTINGS)) {
        db.createObjectStore(STORE_SETTINGS, { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export function serializeProjectDocument(
  doc: StudioDocument,
  bitmaps: Record<string, string>
): SerializedProjectFile {
  return {
    format: 'pixelstudio-project',
    version: 1,
    document: structuredClone(doc),
    bitmaps: { ...bitmaps },
  };
}

export function parseSerializedProject(rawJson: string): SerializedProjectFile {
  const parsed = JSON.parse(rawJson) as Partial<SerializedProjectFile>;
  if (
    parsed.format !== 'pixelstudio-project' ||
    !parsed.document ||
    typeof parsed.document.width !== 'number' ||
    typeof parsed.document.height !== 'number' ||
    !Array.isArray(parsed.document.layers)
  ) {
    throw new Error('Invalid PixelStudio project file format.');
  }
  return {
    format: 'pixelstudio-project',
    version: 1,
    document: parsed.document,
    bitmaps: parsed.bitmaps ?? {},
  };
}

export async function saveProjectToDb(
  doc: StudioDocument,
  bitmaps: Record<string, string>,
  thumbnailDataUrl: string
): Promise<ProjectMetadata> {
  const updatedDoc: StudioDocument = { ...doc, updatedAt: Date.now() };
  const file = serializeProjectDocument(updatedDoc, bitmaps);
  const meta: ProjectMetadata = {
    id: updatedDoc.id,
    name: updatedDoc.name,
    width: updatedDoc.width,
    height: updatedDoc.height,
    dpi: updatedDoc.dpi,
    layerCount: updatedDoc.layers.length,
    createdAt: updatedDoc.createdAt,
    updatedAt: updatedDoc.updatedAt,
    thumbnailDataUrl,
  };
  const record: StoredProjectRecord = { id: updatedDoc.id, meta, file };

  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).put(record);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
  return meta;
}

export async function listProjectsFromDb(): Promise<ProjectMetadata[]> {
  try {
    const db = await openDatabase();
    return await new Promise<ProjectMetadata[]>((resolve, reject) => {
      const tx = db.transaction(STORE_PROJECTS, 'readonly');
      const req = tx.objectStore(STORE_PROJECTS).getAll();
      req.onsuccess = () => {
        const records = (req.result as StoredProjectRecord[]) ?? [];
        const metas = records.map((r) => r.meta).sort((a, b) => b.updatedAt - a.updatedAt);
        resolve(metas);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function loadProjectFromDb(id: string): Promise<StoredProjectRecord | null> {
  const db = await openDatabase();
  return await new Promise<StoredProjectRecord | null>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readonly');
    const req = tx.objectStore(STORE_PROJECTS).get(id);
    req.onsuccess = () => resolve((req.result as StoredProjectRecord) ?? null);
    req.onerror = () => reject(req.error);
  });
}

export async function deleteProjectFromDb(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_PROJECTS, 'readwrite');
    tx.objectStore(STORE_PROJECTS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function duplicateProjectInDb(id: string): Promise<ProjectMetadata | null> {
  const existing = await loadProjectFromDb(id);
  if (!existing) return null;
  const newId = generateId('doc');
  const now = Date.now();
  const clonedDoc: StudioDocument = {
    ...structuredClone(existing.file.document),
    id: newId,
    name: `${existing.meta.name} Copy`,
    createdAt: now,
    updatedAt: now,
  };
  return saveProjectToDb(clonedDoc, existing.file.bitmaps, existing.meta.thumbnailDataUrl);
}

export async function saveAssetToDb(asset: StudioAsset): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ASSETS, 'readwrite');
    tx.objectStore(STORE_ASSETS).put(asset);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function listAssetsFromDb(): Promise<StudioAsset[]> {
  try {
    const db = await openDatabase();
    return await new Promise<StudioAsset[]>((resolve, reject) => {
      const tx = db.transaction(STORE_ASSETS, 'readonly');
      const req = tx.objectStore(STORE_ASSETS).getAll();
      req.onsuccess = () => {
        const list = (req.result as StudioAsset[]) ?? [];
        resolve(list.sort((a, b) => b.createdAt - a.createdAt));
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function deleteAssetFromDb(id: string): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(STORE_ASSETS, 'readwrite');
    tx.objectStore(STORE_ASSETS).delete(id);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function saveSettingToDb<T>(key: string, value: T): Promise<void> {
  try {
    const db = await openDatabase();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readwrite');
      tx.objectStore(STORE_SETTINGS).put({ key, value });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // Fallback quietly if IndexedDB unavailable
  }
}

export async function loadSettingFromDb<T>(key: string): Promise<T | null> {
  try {
    const db = await openDatabase();
    return await new Promise<T | null>((resolve, reject) => {
      const tx = db.transaction(STORE_SETTINGS, 'readonly');
      const req = tx.objectStore(STORE_SETTINGS).get(key);
      req.onsuccess = () => {
        const rec = req.result as { key: string; value: T } | undefined;
        resolve(rec ? rec.value : null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function clearAllStorageDb(): Promise<void> {
  const db = await openDatabase();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction([STORE_PROJECTS, STORE_ASSETS], 'readwrite');
    tx.objectStore(STORE_PROJECTS).clear();
    tx.objectStore(STORE_ASSETS).clear();
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function getStorageUsageSummary(): Promise<{
  projectCount: number;
  assetCount: number;
  estimatedBytes: number;
}> {
  const projects = await listProjectsFromDb();
  const assets = await listAssetsFromDb();
  let estimatedBytes = 0;
  try {
    if (navigator.storage && navigator.storage.estimate) {
      const est = await navigator.storage.estimate();
      estimatedBytes = est.usage ?? 0;
    }
  } catch {
    estimatedBytes = 0;
  }
  return {
    projectCount: projects.length,
    assetCount: assets.length,
    estimatedBytes,
  };
}
