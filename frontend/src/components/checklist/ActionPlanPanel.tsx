import React, { useState } from 'react';
import {
  Calendar,
  CheckSquare,
  Square,
  Volume2,
  Bell,
} from 'lucide-react';
import { useDocumentStore } from '../../stores/documentStore';
import { useVoiceStore } from '../../stores/voiceStore';
import type { FullDocumentAnalysis } from '../../types';

interface Props {
  analysis: FullDocumentAnalysis;
}

export const ActionPlanPanel: React.FC<Props> = ({ analysis }) => {
  const { selectedLanguage, setHighlightTarget } = useDocumentStore();
  const { speakAnswer } = useVoiceStore();
  const [completed, setCompleted] = useState<Record<string, boolean>>({});

  const items = analysis.action_plan;
  const doneCount = items.filter((i) => completed[i.id]).length;
  const progress = items.length ? Math.round((doneCount / items.length) * 100) : 0;
  const deadlineEvents = items.filter((i) => i.deadline);

  const toggle = (id: string) =>
    setCompleted((prev) => ({ ...prev, [id]: !prev[id] }));

  return (
    <div className="space-y-4">
      {/* Progress Header */}
      <div className="bg-white rounded-2xl border border-sand-200 p-5 shadow-card">
        <div className="flex items-center justify-between gap-2 mb-2">
          <h3 className="text-base font-bold text-navy-900">Smart Action Planner</h3>
          <span className="text-xs font-bold text-teal-700 bg-teal-50 px-2.5 py-1 rounded-full tabular-nums">
            {doneCount} / {items.length} Done ({progress}%)
          </span>
        </div>
        <div className="h-2.5 bg-sand-100 rounded-full overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-teal-600 to-emerald-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Checklist Items */}
      <div className="space-y-2.5">
        {items.map((item) => {
          const isDone = Boolean(completed[item.id]);
          return (
            <div
              key={item.id}
              className={`rounded-2xl border p-4 transition-all ${
                isDone
                  ? 'bg-emerald-50/40 border-emerald-200 opacity-85'
                  : 'bg-white border-sand-200 shadow-card'
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  onClick={() => toggle(item.id)}
                  className="mt-0.5 text-teal-600 shrink-0"
                  aria-label={`Mark step ${item.step_number} complete`}
                >
                  {isDone ? (
                    <CheckSquare className="w-5 h-5 text-emerald-600" />
                  ) : (
                    <Square className="w-5 h-5" />
                  )}
                </button>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4
                      className={`text-sm font-bold ${
                        isDone ? 'line-through text-slate-500' : 'text-navy-900'
                      }`}
                    >
                      Step {item.step_number}: {item.title}
                    </h4>
                    <span
                      className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full ${
                        item.priority === 'high'
                          ? 'bg-rose-100 text-rose-700'
                          : item.priority === 'medium'
                            ? 'bg-amber-100 text-amber-800'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {item.priority}
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 mt-1 leading-relaxed">
                    {item.description}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-2 text-[11px]">
                    {item.deadline && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 font-medium">
                        <Calendar className="w-3 h-3" />
                        Due: {item.deadline}
                      </span>
                    )}
                    {item.required_certificate && (
                      <span className="px-2 py-0.5 rounded-full bg-sand-100 text-slate-700 font-medium">
                        Cert: {item.required_certificate}
                      </span>
                    )}
                    {item.amount && (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 font-medium">
                        Fee/Amount: {item.amount}
                      </span>
                    )}
                    {item.page_reference && (
                      <button
                        onClick={() => {
                          const m = item.page_reference?.match(/\d+/);
                          if (m)
                            setHighlightTarget({
                              pageNumber: parseInt(m[0], 10),
                              excerpt: item.title,
                            });
                        }}
                        className="text-teal-700 font-semibold hover:underline"
                      >
                        {item.page_reference}
                      </button>
                    )}
                    <button
                      onClick={() =>
                        speakAnswer(
                          `Step ${item.step_number}: ${item.title}. ${item.description}`,
                          selectedLanguage
                        )
                      }
                      className="ml-auto inline-flex items-center gap-1 text-teal-700 hover:underline font-semibold"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Speak Step
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Reminder-Ready Important Date Calendar */}
      {deadlineEvents.length > 0 && (
        <div className="bg-white rounded-2xl border border-sand-200 p-5">
          <h4 className="text-sm font-bold text-navy-900 flex items-center gap-1.5 mb-3">
            <Bell className="w-4 h-4 text-amber-600" />
            Deadline Calendar (Reminder-Ready)
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {deadlineEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 text-xs"
              >
                <p className="font-bold text-amber-900">{ev.deadline}</p>
                <p className="text-navy-900 font-medium mt-0.5">{ev.title}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
