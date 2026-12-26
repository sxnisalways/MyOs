import { Clock, FolderKanban, Globe, Layers } from 'lucide-react';

const PLANNED_SLOTS = [
  {
    name: 'Personal Web Apps',
    status: 'TASK-002 Slot',
    note: 'Pinned iframe & external app cards with RAM-safe pause covers.',
    icon: Globe,
  },
  {
    name: 'Active Workspaces',
    status: 'Ready',
    note: 'Multi-window presets tailored for iPad Landscape and Desktop.',
    icon: Layers,
  },
  {
    name: 'Recent Prototypes',
    status: 'Queued',
    note: 'Connect GitHub deployments and quick preview URLs next.',
    icon: Clock,
  },
];

export function ProjectHubApp() {
  return (
    <div className="sxn-scroll h-full w-full p-4 sm:p-5 space-y-4">
      <div className="rounded-2xl p-4 bg-slate-900/50 border border-sky-200/18 flex items-center gap-3">
        <span className="w-11 h-11 rounded-xl bg-gradient-to-br from-sky-500 to-blue-600 flex items-center justify-center text-white shrink-0">
          <FolderKanban className="w-5 h-5" aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 className="text-base font-semibold text-slate-100">Ready for TASK-002 Project Hub</h2>
          <p className="text-xs text-slate-300 mt-0.5">
            App Registry slots are wired for native cards, RAM-safe iframes, and external links.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {PLANNED_SLOTS.map(({ name, status, note, icon: Icon }) => (
          <div
            key={name}
            className="rounded-xl p-3.5 bg-slate-900/45 border border-sky-100/12 space-y-2"
          >
            <div className="flex items-center justify-between gap-2">
              <Icon className="w-4 h-4 text-sky-300 shrink-0" aria-hidden="true" />
              <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-sky-500/15 border border-sky-400/30 text-sky-200 shrink-0">
                {status}
              </span>
            </div>
            <h3 className="text-sm font-medium text-slate-100">{name}</h3>
            <p className="text-xs text-slate-400 leading-relaxed">{note}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
