import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { CustomTask } from '../../stores/actionPlanStore';

interface Props {
  open: boolean;
  defaultDate?: string;
  docId?: string;
  docName?: string;
  onClose: () => void;
  onSave: (task: Omit<CustomTask, 'id' | 'createdAt'>) => void;
}

export const AddTaskModal: React.FC<Props> = ({
  open,
  defaultDate = '',
  docId,
  docName,
  onClose,
  onSave,
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [dueDate, setDueDate] = useState(defaultDate);
  const [priority, setPriority] = useState<'high' | 'medium' | 'low'>('medium');
  const [category, setCategory] = useState('application');
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedTitle = title.trim();
    if (!cleanedTitle) {
      setError('Please enter a task title.');
      return;
    }
    if (dueDate && !/^\d{4}-\d{2}-\d{2}$/.test(dueDate)) {
      setError('Please select a valid date.');
      return;
    }
    onSave({
      title: cleanedTitle,
      description: description.trim(),
      dueDate,
      priority,
      category,
      docId,
      docName,
      origin: 'user',
    });
    setTitle('');
    setDescription('');
    setDueDate('');
    setPriority('medium');
    setCategory('application');
    setError(null);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Add Custom Task"
    >
      <div className="bg-white rounded-2xl border border-light-outline-variant shadow-modal w-full max-w-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-light-outline-variant flex items-center justify-between gap-3">
          <h2 className="font-display text-[20px] text-light-primary">Add Custom Task</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="w-9 h-9 rounded-lg inline-flex items-center justify-center text-light-on-surface-variant hover:bg-light-surface-container-low"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {error && (
            <p className="text-xs font-medium text-light-error bg-light-error-container border border-light-error/30 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          <div>
            <label htmlFor="task-title" className="block text-xs font-semibold text-light-primary mb-1">
              Task Title <span className="text-light-error">*</span>
            </label>
            <input
              id="task-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                setError(null);
              }}
              placeholder="e.g. Renew Income Certificate at MeeSeva"
              className="w-full min-h-[44px] rounded-lg border border-light-outline-variant bg-light-surface px-3.5 py-2 text-sm text-light-on-surface focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div>
            <label htmlFor="task-desc" className="block text-xs font-semibold text-light-primary mb-1">
              Description (optional)
            </label>
            <textarea
              id="task-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Carry Aadhaar card and previous receipt…"
              className="w-full rounded-lg border border-light-outline-variant bg-light-surface px-3.5 py-2 text-sm text-light-on-surface focus:outline-none focus:ring-1 focus:ring-light-primary"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label htmlFor="task-date" className="block text-xs font-semibold text-light-primary mb-1">
                Due Date
              </label>
              <input
                id="task-date"
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-light-outline-variant bg-light-surface px-3 py-1.5 text-sm text-light-on-surface focus:outline-none focus:ring-1 focus:ring-light-primary"
              />
            </div>

            <div>
              <label htmlFor="task-priority" className="block text-xs font-semibold text-light-primary mb-1">
                Priority
              </label>
              <select
                id="task-priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value as 'high' | 'medium' | 'low')}
                className="w-full min-h-[42px] rounded-lg border border-light-outline-variant bg-light-surface px-3 py-1.5 text-sm text-light-on-surface"
              >
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div>
              <label htmlFor="task-cat" className="block text-xs font-semibold text-light-primary mb-1">
                Category
              </label>
              <select
                id="task-cat"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full min-h-[42px] rounded-lg border border-light-outline-variant bg-light-surface px-3 py-1.5 text-sm text-light-on-surface"
              >
                <option value="application">Application</option>
                <option value="document">Document</option>
                <option value="deadline">Deadline</option>
                <option value="fee">Fee / Bank</option>
                <option value="verification">Verification</option>
              </select>
            </div>
          </div>

          {docName && (
            <p className="text-[11px] font-mono text-light-on-surface-variant">
              Linked to: {docName}
            </p>
          )}

          <div className="pt-2 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] px-4 py-2 rounded-lg border border-light-outline-variant text-sm font-semibold text-light-on-surface hover:bg-light-surface-container-low"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[44px] px-5 py-2 rounded-lg bg-light-secondary hover:opacity-95 text-white text-sm font-semibold"
            >
              Save Task
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
