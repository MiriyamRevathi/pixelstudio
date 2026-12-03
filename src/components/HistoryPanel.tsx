import React, { useState } from 'react';
import { Bookmark, Redo2, Undo2 } from 'lucide-react';
import { useStudioStore } from '../store/useStudioStore';

export const HistoryPanel: React.FC = () => {
  const history = useStudioStore((s) => s.history);
  const [checkpointName, setCheckpointName] = useState('');

  const allEntries = [
    ...history.past.map((s) => ({ snap: s, status: 'past' as const })),
    ...(history.present ? [{ snap: history.present, status: 'present' as const }] : []),
    ...history.future.map((s) => ({ snap: s, status: 'future' as const })),
  ];

  return (
    <div className="flex h-full flex-col text-xs text-[#29243A]">
      {/* Undo / Redo + Checkpoint Bar */}
      <div className="border-b border-[#E8E1F0] bg-[#FAF8FF] p-3 space-y-2">
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            disabled={history.past.length === 0}
            onClick={() => void useStudioStore.getState().undo()}
            className="flex items-center justify-center gap-1.5 rounded border border-[#E8E1F0] bg-white py-1.5 font-medium hover:bg-[#F3EEFF] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5 text-[#7148C9]" /> Undo
          </button>
          <button
            type="button"
            disabled={history.future.length === 0}
            onClick={() => void useStudioStore.getState().redo()}
            className="flex items-center justify-center gap-1.5 rounded border border-[#E8E1F0] bg-white py-1.5 font-medium hover:bg-[#F3EEFF] disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5 text-[#7148C9]" /> Redo
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <input
            value={checkpointName}
            onChange={(e) => setCheckpointName(e.target.value)}
            placeholder="Checkpoint label..."
            className="flex-1 rounded border border-[#E8E1F0] bg-white px-2 py-1 text-[11px]"
          />
          <button
            type="button"
            onClick={() => {
              useStudioStore.getState().saveCheckpoint(checkpointName);
              setCheckpointName('');
            }}
            className="flex items-center gap-1 rounded bg-[#7148C9] px-2.5 py-1 text-[11px] font-medium text-white hover:bg-[#5A35AA] whitespace-nowrap"
          >
            <Bookmark className="h-3 w-3" /> Save
          </button>
        </div>
      </div>

      {/* History Timeline */}
      <div className="flex-1 overflow-y-auto p-2 space-y-1">
        {allEntries.map(({ snap, status }) => (
          <button
            key={snap.id}
            type="button"
            onClick={() => void useStudioStore.getState().jumpHistory(snap.id)}
            className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left transition-colors ${
              status === 'present'
                ? 'bg-[#7148C9] text-white font-medium'
                : status === 'future'
                  ? 'text-[#81798F] opacity-65 hover:bg-[#FAF8FF]'
                  : 'text-[#29243A] hover:bg-[#F3EEFF]'
            }`}
          >
            <span className="flex items-center gap-1.5 truncate pr-2">
              {snap.isCheckpoint && (
                <Bookmark
                  className={`h-3 w-3 shrink-0 ${
                    status === 'present' ? 'text-[#F8DDF0]' : 'text-[#7148C9]'
                  }`}
                />
              )}
              <span className="truncate">{snap.label}</span>
            </span>
            <span
              className={`font-mono text-[10px] tabular-nums shrink-0 ${
                status === 'present' ? 'text-[#E9DEFF]' : 'text-[#81798F]'
              }`}
            >
              {new Date(snap.timestamp).toLocaleTimeString([], {
                hour: '2-digit',
                minute: '2-digit',
                second: '2-digit',
              })}
            </span>
          </button>
        ))}
      </div>

      <div className="border-t border-[#E8E1F0] bg-[#FAF8FF] px-3 py-2 text-[11px] text-[#81798F] tabular-nums">
        {allEntries.length} states · Max {history.maxEntries} (checkpoints protected)
      </div>
    </div>
  );
};
