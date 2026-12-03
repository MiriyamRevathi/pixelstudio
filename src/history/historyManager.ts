import { generateId } from '../layers/layerUtils';
import type { HistorySnapshot, StudioDocument } from '../types/document';

export interface HistoryStackState {
  past: HistorySnapshot[];
  present: HistorySnapshot | null;
  future: HistorySnapshot[];
  maxEntries: number;
}

export function createInitialHistoryState(maxEntries = 45): HistoryStackState {
  return {
    past: [],
    present: null,
    future: [],
    maxEntries,
  };
}

export function createHistorySnapshot(
  doc: StudioDocument,
  bitmapDataUrls: Record<string, string>,
  label: string,
  isCheckpoint = false
): HistorySnapshot {
  return {
    id: generateId('hist'),
    label,
    timestamp: Date.now(),
    isCheckpoint,
    document: structuredClone(doc),
    bitmapDataUrls: { ...bitmapDataUrls },
  };
}

export function pushHistorySnapshot(
  state: HistoryStackState,
  snapshot: HistorySnapshot
): HistoryStackState {
  if (!state.present) {
    return {
      ...state,
      present: snapshot,
      future: [],
    };
  }

  const nextPast = [...state.past, state.present];
  // Memory-conscious eviction: drop oldest non-checkpoint entries when exceeding limit
  while (nextPast.length > state.maxEntries) {
    const dropIdx = nextPast.findIndex((s) => !s.isCheckpoint);
    if (dropIdx >= 0) {
      nextPast.splice(dropIdx, 1);
    } else {
      nextPast.shift();
    }
  }

  return {
    ...state,
    past: nextPast,
    present: snapshot,
    future: [],
  };
}

export function undoHistory(state: HistoryStackState): HistoryStackState {
  if (state.past.length === 0 || !state.present) return state;
  const previous = state.past[state.past.length - 1];
  return {
    ...state,
    past: state.past.slice(0, -1),
    present: previous,
    future: [state.present, ...state.future],
  };
}

export function redoHistory(state: HistoryStackState): HistoryStackState {
  if (state.future.length === 0 || !state.present) return state;
  const next = state.future[0];
  return {
    ...state,
    past: [...state.past, state.present],
    present: next,
    future: state.future.slice(1),
  };
}

export function jumpToHistorySnapshot(
  state: HistoryStackState,
  snapshotId: string
): HistoryStackState {
  if (!state.present) return state;
  if (state.present.id === snapshotId) return state;

  const all: HistorySnapshot[] = [...state.past, state.present, ...state.future];
  const targetIdx = all.findIndex((s) => s.id === snapshotId);
  if (targetIdx === -1) return state;

  return {
    ...state,
    past: all.slice(0, targetIdx),
    present: all[targetIdx],
    future: all.slice(targetIdx + 1),
  };
}

export function markPresentAsCheckpoint(
  state: HistoryStackState,
  checkpointName?: string
): HistoryStackState {
  if (!state.present) return state;
  return {
    ...state,
    present: {
      ...state.present,
      isCheckpoint: true,
      label: checkpointName?.trim() || `Checkpoint · ${state.present.label}`,
    },
  };
}
