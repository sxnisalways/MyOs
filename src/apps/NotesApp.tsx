import { useEffect, useState } from 'react';
import { ChevronLeft, Plus, StickyNote, Trash2 } from 'lucide-react';
import { useOSStore } from '../store/useOSStore';

function formatThaiTimestamp(ts: number): string {
  try {
    return new Date(ts).toLocaleString('th-TH', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return '';
  }
}

export function NotesApp() {
  const { notes, addNote, updateNote, deleteNote } = useOSStore();
  const [selectedId, setSelectedId] = useState<string | null>(() => notes[0]?.id ?? null);
  const [mobileShowEditor, setMobileShowEditor] = useState(false);

  useEffect(() => {
    if (selectedId && !notes.some((n) => n.id === selectedId)) {
      setSelectedId(notes[0]?.id ?? null);
      setMobileShowEditor(false);
    } else if (!selectedId && notes.length > 0) {
      setSelectedId(notes[0].id);
    }
  }, [notes, selectedId]);

  const activeNote = notes.find((n) => n.id === selectedId) ?? null;

  const handleCreate = () => {
    const created = addNote('โน้ตใหม่', '');
    setSelectedId(created.id);
    setMobileShowEditor(true);
  };

  const handleDelete = (id: string) => {
    deleteNote(id);
    setMobileShowEditor(false);
  };

  return (
    <div className="h-full w-full flex overflow-hidden">
      {/* Sidebar List */}
      <aside
        className={`${
          mobileShowEditor ? 'hidden sm:flex' : 'flex'
        } w-full sm:w-56 shrink-0 flex-col border-r border-white/15 bg-slate-950/20`}
      >
        <div className="shrink-0 flex items-center justify-between gap-2 px-3 py-2.5 border-b border-white/12">
          <span className="text-xs font-semibold text-white">โน้ตทั้งหมด ({notes.length})</span>
          <button
            type="button"
            data-testid="notes-add-btn"
            onClick={handleCreate}
            className="sxn-pressable inline-flex items-center gap-1 h-7 px-2.5 rounded-full text-xs font-medium bg-amber-400/25 hover:bg-amber-400/35 border border-amber-200/40 text-amber-50"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span>สร้าง</span>
          </button>
        </div>

        <div className="sxn-scroll flex-1 p-2 space-y-1.5">
          {notes.length === 0 ? (
            <div className="text-center py-10 px-3 text-xs text-slate-300/80 space-y-2">
              <StickyNote className="w-6 h-6 mx-auto text-amber-200/60" aria-hidden="true" />
              <p>ยังไม่มีโน้ต</p>
            </div>
          ) : (
            notes.map((note) => {
              const active = note.id === activeNote?.id;
              return (
                <button
                  key={note.id}
                  type="button"
                  data-testid={`note-item-${note.id}`}
                  onClick={() => {
                    setSelectedId(note.id);
                    setMobileShowEditor(true);
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border transition-colors ${
                    active
                      ? 'bg-white/20 border-white/30 text-white'
                      : 'bg-white/5 border-transparent hover:bg-white/12 text-slate-200'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{note.title || 'ไม่มีชื่อ'}</div>
                  <div className="text-[11px] text-slate-200/65 mt-0.5 tabular-nums">
                    {formatThaiTimestamp(note.updatedAt)}
                  </div>
                </button>
              );
            })
          )}
        </div>
      </aside>

      {/* Editor Pane */}
      <div
        className={`${
          mobileShowEditor ? 'flex' : 'hidden sm:flex'
        } flex-1 min-w-0 flex-col bg-slate-950/10`}
      >
        {activeNote ? (
          <>
            <div className="shrink-0 flex items-center justify-between gap-2 px-3.5 py-2 border-b border-white/12">
              <div className="flex items-center gap-2 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileShowEditor(false)}
                  aria-label="กลับไปหน้ารายการโน้ต"
                  className="sm:hidden sxn-pressable w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center text-white shrink-0"
                >
                  <ChevronLeft className="w-4 h-4" aria-hidden="true" />
                </button>
                <span className="text-[11px] text-emerald-200/90 font-medium truncate">
                  บันทึกอัตโนมัติ · {formatThaiTimestamp(activeNote.updatedAt)}
                </span>
              </div>
              <button
                type="button"
                data-testid="notes-delete-btn"
                aria-label="ลบโน้ตนี้"
                onClick={() => handleDelete(activeNote.id)}
                className="sxn-pressable w-8 h-8 rounded-lg bg-rose-500/20 hover:bg-rose-500/35 border border-rose-300/30 flex items-center justify-center text-rose-100 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>

            <div className="flex-1 min-h-0 flex flex-col p-4 gap-2.5">
              <input
                type="text"
                value={activeNote.title}
                data-testid="notes-title-input"
                placeholder="หัวข้อโน้ต..."
                onChange={(e) => updateNote(activeNote.id, { title: e.target.value })}
                className="w-full bg-transparent text-base font-semibold text-white placeholder:text-slate-300/50 border-b border-white/12 pb-2 focus:outline-none focus:border-cyan-300/60"
              />
              <textarea
                value={activeNote.content}
                data-testid="notes-content-input"
                placeholder="พิมพ์ข้อความของคุณที่นี่..."
                onChange={(e) => updateNote(activeNote.id, { content: e.target.value })}
                className="sxn-scroll flex-1 w-full bg-transparent text-sm text-slate-100/95 placeholder:text-slate-300/45 leading-relaxed resize-none focus:outline-none"
              />
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center gap-3 p-6 text-slate-200/80">
            <StickyNote className="w-8 h-8 text-amber-200/70" aria-hidden="true" />
            <p className="text-sm">เลือกโน้ตหรือกดสร้างโน้ตใหม่</p>
            <button
              type="button"
              onClick={handleCreate}
              className="sxn-pressable inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-amber-400/25 border border-amber-200/40 text-white"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>สร้างโน้ตใหม่</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
