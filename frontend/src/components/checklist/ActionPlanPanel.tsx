import React, { useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Plus, Trash2, Volume2 } from 'lucide-react';
import { useActionPlanStore } from '../../stores/actionPlanStore';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';
import type { FullDocumentAnalysis } from '../../types';
import { AddTaskModal } from './AddTaskModal';

interface Props {
  analysis: FullDocumentAnalysis;
}

interface UnifiedTask {
  id: string;
  title: string;
  description: string;
  dueLabel: string; // original string or formatted
  dateKey: string | null; // YYYY-MM-DD (timezone-safe local key)
  priority: 'high' | 'medium' | 'low';
  category: string;
  origin: 'ai_doc' | 'ai_chat' | 'user';
  pageReference?: string | null;
  isCustom: boolean;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];
const MONTH_SHORT: Record<string, number> = {
  jan: 0, january: 0, feb: 1, february: 1, mar: 2, march: 2,
  apr: 3, april: 3, may: 4, jun: 5, june: 5, jul: 6, july: 6,
  aug: 7, august: 7, sep: 8, sept: 8, september: 8, oct: 9, october: 9,
  nov: 10, november: 10, dec: 11, december: 11,
};

function toDateKey(year: number, month: number, day: number): string {
  const m = String(month + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function getTodayLocalKey(): string {
  const now = new Date();
  return toDateKey(now.getFullYear(), now.getMonth(), now.getDate());
}

/** Timezone-safe parser for ISO dates, DD MMM YYYY, and DD/MM/YYYY strings. */
function parseDateKey(raw?: string | null): string | null {
  if (!raw) return null;
  const s = raw.trim();

  // YYYY-MM-DD
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return toDateKey(Number(m[1]), Number(m[2]) - 1, Number(m[3]));

  // DD Mon YYYY (e.g., 15 March 2026 or 31 Jan 2026)
  m = s.match(/(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})/);
  if (m) {
    const mon = MONTH_SHORT[m[2].toLowerCase()];
    if (mon !== undefined) return toDateKey(Number(m[3]), mon, Number(m[1]));
  }

  // DD/MM/YYYY or DD-MM-YYYY
  m = s.match(/(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
  if (m) return toDateKey(Number(m[3]), Number(m[2]) - 1, Number(m[1]));

  return null;
}

function daysBetween(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.split('-').map(Number);
  const [ty, tm, td] = toKey.split('-').map(Number);
  const fromUtc = Date.UTC(fy, fm - 1, fd);
  const toUtc = Date.UTC(ty, tm - 1, td);
  return Math.round((toUtc - fromUtc) / 86400000);
}

type FilterMode = 'all' | 'pending' | 'completed' | 'overdue' | 'high';

export const ActionPlanPanel: React.FC<Props> = ({ analysis }) => {
  const { currentDoc, selectedLanguage, setHighlightTarget } = useDocumentStore();
  const { speakAnswer } = useVoiceStore();
  const { customTasks, completedMap, addTask, toggleCompleted, deleteCustomTask } =
    useActionPlanStore();

  const todayKey = useMemo(() => getTodayLocalKey(), []);
  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDateKey, setSelectedDateKey] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [modalOpen, setModalOpen] = useState(false);

  const docId = currentDoc?.doc_id;

  // Combine real AI-extracted document steps + persisted custom/Ask-AI tasks
  const allTasks: UnifiedTask[] = useMemo(() => {
    const aiTasks: UnifiedTask[] = (analysis.action_plan || []).map((item) => ({
      id: `${docId || 'doc'}-${item.id}`,
      title: `${item.step_number}. ${item.title}`,
      description: item.description,
      dueLabel: item.deadline || '',
      dateKey: parseDateKey(item.deadline),
      priority: item.priority || 'medium',
      category: item.category || 'application',
      origin: 'ai_doc',
      pageReference: item.page_reference,
      isCustom: false,
    }));

    const userAndChatTasks: UnifiedTask[] = customTasks
      .filter((t) => !t.docId || !docId || t.docId === docId)
      .map((t) => ({
        id: t.id,
        title: t.title,
        description: t.description,
        dueLabel: t.dueDate,
        dateKey: parseDateKey(t.dueDate),
        priority: t.priority,
        category: t.category,
        origin: t.origin === 'ai_chat' ? 'ai_chat' : 'user',
        pageReference: t.sourcePage,
        isCustom: true,
      }));

    return [...aiTasks, ...userAndChatTasks];
  }, [analysis.action_plan, customTasks, docId]);

  const doneCount = allTasks.filter((t) => completedMap[t.id]).length;
  const progressPct = allTasks.length ? Math.round((doneCount / allTasks.length) * 100) : 0;

  const isOverdue = (t: UnifiedTask) =>
    !completedMap[t.id] && Boolean(t.dateKey && t.dateKey < todayKey);

  const filteredTasks = useMemo(() => {
    return allTasks.filter((t) => {
      if (selectedDateKey && t.dateKey !== selectedDateKey) return false;
      const done = Boolean(completedMap[t.id]);
      if (filter === 'pending') return !done;
      if (filter === 'completed') return done;
      if (filter === 'overdue') return isOverdue(t);
      if (filter === 'high') return t.priority === 'high';
      return true;
    });
  }, [allTasks, selectedDateKey, filter, completedMap, todayKey]);

  // Group tasks by dateKey for calendar indicators
  const tasksByDate = useMemo(() => {
    const map: Record<string, UnifiedTask[]> = {};
    allTasks.forEach((t) => {
      if (!t.dateKey) return;
      if (!map[t.dateKey]) map[t.dateKey] = [];
      map[t.dateKey].push(t);
    });
    return map;
  }, [allTasks]);

  // Compute accurate calendar cells (handles leap years & first weekday alignment)
  const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const calendarCells: (number | null)[] = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => i + 1),
  ];

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    const d = new Date();
    setViewYear(d.getFullYear());
    setViewMonth(d.getMonth());
    setSelectedDateKey(todayKey);
  };

  const keyDates = allTasks.filter((t) => t.dateKey).slice(0, 5);

  return (
    <div className="max-w-[1080px] space-y-6">
      {/* Header matching Stitch action_planner/code.html */}
      <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-headline text-[26px] md:text-[28px] leading-[34px] text-light-on-surface">
            Action Planner
          </h2>
          <p className="text-[14px] text-light-on-surface-variant mt-1">
            Follow extracted steps and custom tasks so you never miss an important deadline.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 self-start">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-lg px-4 py-2 flex items-center gap-2.5">
            <span className="text-[13px] font-semibold text-light-on-surface">Progress:</span>
            <span className="font-mono text-[13px] font-semibold text-light-secondary tabular-nums">
              {doneCount} of {allTasks.length} done
            </span>
          </div>

          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-lg bg-light-secondary hover:opacity-95 text-white text-[13px] font-semibold"
          >
            <Plus className="w-4 h-4" />
            Add Custom Task
          </button>
        </div>
      </header>

      {/* Progress Bar */}
      <div className="w-full h-3 rounded-full bg-light-surface-container overflow-hidden">
        <div
          className="h-full bg-light-secondary rounded-full transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: 'all', label: 'All Tasks' },
            { id: 'pending', label: 'Pending' },
            { id: 'completed', label: 'Completed' },
            { id: 'overdue', label: 'Overdue' },
            { id: 'high', label: 'High Priority' },
          ] as { id: FilterMode; label: string }[]
        ).map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`px-3 py-1.5 min-h-[36px] rounded-full text-xs font-semibold border transition-colors ${filter === f.id
                ? 'bg-light-primary text-white border-light-primary'
                : 'bg-white text-light-on-surface-variant border-light-outline-variant hover:text-light-primary'
              }`}
          >
            {f.label}
          </button>
        ))}

        {selectedDateKey && (
          <button
            type="button"
            onClick={() => setSelectedDateKey(null)}
            className="ml-auto text-xs font-semibold text-light-secondary hover:underline"
          >
            Showing {selectedDateKey} (Clear date filter)
          </button>
        )}
      </div>

      {/* Main 2-Column Stitch Grid: Checklist (7) + Calendar (5) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Interactive Checklist */}
        <section className="lg:col-span-7 bg-light-surface-container-lowest border border-light-outline-variant rounded-xl divide-y divide-light-outline-variant overflow-hidden">
          <div className="p-4 flex items-center justify-between gap-2">
            <h3 className="font-headline text-[20px] text-light-on-surface">
              Application Checklist
            </h3>
            <span className="font-mono text-[12px] text-light-on-surface-variant">
              {filteredTasks.length} shown
            </span>
          </div>

          {filteredTasks.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-[14px] font-semibold text-light-primary">
                No tasks match this filter
              </p>
              <p className="text-[12px] text-light-on-surface-variant">
                Clear the filter or click <strong>Add Custom Task</strong> to schedule one.
              </p>
            </div>
          ) : (
            filteredTasks.map((task) => {
              const done = Boolean(completedMap[task.id]);
              const overdue = isOverdue(task);
              const diffDays = task.dateKey ? daysBetween(todayKey, task.dateKey) : null;

              return (
                <div
                  key={task.id}
                  className={`p-4 md:p-5 flex items-start gap-3.5 transition-colors hover:bg-light-surface-container-low/50 ${done ? 'opacity-80' : ''
                    }`}
                >
                  <input
                    type="checkbox"
                    checked={done}
                    onChange={() => toggleCompleted(task.id)}
                    aria-label={`Mark ${task.title} complete`}
                    className="mt-1 w-5 h-5 rounded border-light-outline-variant text-light-secondary focus:ring-light-secondary cursor-pointer shrink-0"
                  />

                  <div className="flex-1 min-w-0">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <span
                        className={`font-title text-[15px] font-semibold ${done ? 'line-through text-light-on-surface-variant' : 'text-light-on-surface'
                          }`}
                      >
                        {task.title}
                      </span>

                      <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                        {done ? (
                          <span className="text-[11px] font-semibold text-light-success">
                            Done
                          </span>
                        ) : overdue ? (
                          <span className="px-2 py-0.5 rounded-full bg-light-error-container text-light-on-error-container text-[11px] font-semibold">
                            Overdue
                          </span>
                        ) : task.dueLabel ? (
                          <span className="px-2.5 py-0.5 rounded-full bg-light-warning-container text-light-on-warning-container text-[11px] font-semibold">
                            Due {task.dueLabel}
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {task.description && (
                      <p className="text-[13px] leading-[20px] text-light-on-surface-variant mt-1">
                        {task.description}
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${task.origin === 'user'
                            ? 'bg-light-surface-container text-light-primary'
                            : 'bg-light-secondary-container/60 text-light-on-secondary-container'
                          }`}
                      >
                        {task.origin === 'user' ? 'User Created' : 'AI Suggested'}
                      </span>

                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold uppercase ${task.priority === 'high'
                            ? 'bg-light-error-container text-light-on-error-container'
                            : task.priority === 'medium'
                              ? 'bg-light-warning-container text-light-on-warning-container'
                              : 'bg-light-surface-container-low text-light-on-surface-variant'
                          }`}
                      >
                        {task.priority}
                      </span>

                      {diffDays !== null && !done && diffDays >= 0 && (
                        <span className="font-mono text-light-on-surface-variant">
                          {diffDays === 0 ? 'Today' : `${diffDays}d left`}
                        </span>
                      )}

                      {task.pageReference && (
                        <button
                          type="button"
                          onClick={() => {
                            const m = task.pageReference?.match(/\d+/);
                            if (m) {
                              setHighlightTarget({
                                pageNumber: parseInt(m[0], 10),
                                excerpt: task.title,
                              });
                            }
                          }}
                          className="font-mono text-light-secondary font-semibold hover:underline"
                        >
                          {task.pageReference}
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          speakAnswer(`${task.title}. ${task.description}`, selectedLanguage)
                        }
                        className="ml-auto inline-flex items-center gap-1 text-light-secondary font-semibold hover:underline"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        Speak
                      </button>

                      {task.isCustom && (
                        <button
                          type="button"
                          onClick={() => deleteCustomTask(task.id)}
                          aria-label={`Delete ${task.title}`}
                          className="inline-flex items-center p-1 text-light-on-surface-variant hover:text-light-error"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </section>

        {/* Interactive Monthly Calendar (Right 5 cols) */}
        <section className="lg:col-span-5 flex flex-col gap-5">
          <div className="bg-light-surface-container-lowest border border-light-outline-variant rounded-xl p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-title text-[17px] font-semibold text-light-on-surface">
                {MONTH_NAMES[viewMonth]} {viewYear}
              </h3>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={goPrevMonth}
                  aria-label="Previous month"
                  className="w-8 h-8 rounded-lg border border-light-outline-variant inline-flex items-center justify-center hover:bg-light-surface-container-low"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={goToday}
                  className="px-2.5 h-8 rounded-lg border border-light-outline-variant text-[11px] font-semibold text-light-primary hover:bg-light-surface-container-low"
                >
                  Today
                </button>
                <button
                  type="button"
                  onClick={goNextMonth}
                  aria-label="Next month"
                  className="w-8 h-8 rounded-lg border border-light-outline-variant inline-flex items-center justify-center hover:bg-light-surface-container-low"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[12px] font-medium text-light-on-surface-variant">
              <span>Su</span><span>Mo</span><span>Tu</span><span>We</span><span>Th</span><span>Fr</span><span>Sa</span>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[13px] tabular-nums">
              {calendarCells.map((day, idx) => {
                if (day === null) return <span key={`empty-${idx}`} className="h-9" />;
                const key = toDateKey(viewYear, viewMonth, day);
                const dayTasks = tasksByDate[key] || [];
                const hasHighOrOverdue = dayTasks.some((t) => isOverdue(t) || t.priority === 'high');
                const hasTask = dayTasks.length > 0;
                const isToday = key === todayKey;
                const isSelected = key === selectedDateKey;

                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setSelectedDateKey(isSelected ? null : key)}
                    className={`h-9 rounded-lg flex flex-col items-center justify-center relative transition-colors ${isSelected
                        ? 'bg-light-primary text-white font-bold'
                        : isToday
                          ? 'bg-light-surface-container-low text-light-primary font-bold ring-1 ring-light-secondary'
                          : hasHighOrOverdue
                            ? 'bg-light-error-container text-light-on-error-container font-semibold'
                            : hasTask
                              ? 'bg-light-warning-container text-light-on-warning-container font-semibold'
                              : 'hover:bg-light-surface-container-low text-light-on-surface'
                      }`}
                  >
                    <span>{day}</span>
                    {hasTask && !isSelected && (
                      <span
                        className={`w-1.5 h-1.5 rounded-full absolute bottom-1 ${hasHighOrOverdue ? 'bg-light-error' : 'bg-light-secondary'
                          }`}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {/* Key Dates Legend */}
            <div className="pt-3 border-t border-light-outline-variant space-y-2 text-[12px]">
              <p className="font-semibold text-light-primary">Key Scheduled Deadlines</p>
              {keyDates.length === 0 ? (
                <p className="text-light-on-surface-variant">
                  No dated deadlines extracted yet. Add a custom task with a date to see it highlighted.
                </p>
              ) : (
                keyDates.map((t) => (
                  <button
                    key={`legend-${t.id}`}
                    type="button"
                    onClick={() => {
                      if (!t.dateKey) return;
                      const [y, m] = t.dateKey.split('-').map(Number);
                      setViewYear(y);
                      setViewMonth(m - 1);
                      setSelectedDateKey(t.dateKey);
                    }}
                    className="w-full text-left flex items-center gap-2 hover:underline text-light-on-surface-variant"
                  >
                    <span
                      className={`w-2.5 h-2.5 rounded-full shrink-0 ${isOverdue(t) || t.priority === 'high'
                          ? 'bg-light-error'
                          : 'bg-light-secondary'
                        }`}
                    />
                    <span className="font-mono text-[11px] shrink-0">{t.dateKey}</span>
                    <span className="truncate">{t.title}</span>
                  </button>
                ))
              )}
            </div>
          </div>
        </section>
      </div>

      <AddTaskModal
        open={modalOpen}
        defaultDate={selectedDateKey || ''}
        docId={docId}
        docName={currentDoc?.filename}
        onClose={() => setModalOpen(false)}
        onSave={(task) => {
          addTask(task);
          if (task.dueDate) {
            const [y, m] = task.dueDate.split('-').map(Number);
            setViewYear(y);
            setViewMonth(m - 1);
            setSelectedDateKey(task.dueDate);
          }
        }}
      />
    </div>
  );
};
