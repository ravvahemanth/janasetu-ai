import { create } from 'zustand';

export interface CustomTask {
  id: string;
  title: string;
  description: string;
  dueDate: string; // YYYY-MM-DD or ''
  priority: 'high' | 'medium' | 'low';
  category: string;
  docId?: string;
  docName?: string;
  sourcePage?: string;
  origin: 'user' | 'ai_chat';
  createdAt: string;
}

const TASKS_KEY = 'janasetu_custom_tasks_v1';
const DONE_KEY = 'janasetu_task_done_v1';

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore storage quota errors
  }
}

interface ActionPlanState {
  customTasks: CustomTask[];
  completedMap: Record<string, boolean>;

  addTask: (task: Omit<CustomTask, 'id' | 'createdAt'>) => { added: boolean; id: string };
  toggleCompleted: (taskId: string) => void;
  deleteCustomTask: (taskId: string) => void;
  updateCustomTask: (taskId: string, patch: Partial<CustomTask>) => void;
}

export const useActionPlanStore = create<ActionPlanState>((set, get) => ({
  customTasks: loadJson<CustomTask[]>(TASKS_KEY, []),
  completedMap: loadJson<Record<string, boolean>>(DONE_KEY, {}),

  addTask: (input) => {
    const existing = get().customTasks.find(
      (t) =>
        t.title.trim().toLowerCase() === input.title.trim().toLowerCase() &&
        (t.docId || '') === (input.docId || '')
    );
    if (existing) {
      return { added: false, id: existing.id };
    }
    const id = `task-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newTask: CustomTask = {
      ...input,
      id,
      createdAt: new Date().toISOString(),
    };
    const next = [newTask, ...get().customTasks];
    saveJson(TASKS_KEY, next);
    set({ customTasks: next });
    return { added: true, id };
  },

  toggleCompleted: (taskId) => {
    const next = { ...get().completedMap, [taskId]: !get().completedMap[taskId] };
    saveJson(DONE_KEY, next);
    set({ completedMap: next });
  },

  deleteCustomTask: (taskId) => {
    const nextTasks = get().customTasks.filter((t) => t.id !== taskId);
    const nextDone = { ...get().completedMap };
    delete nextDone[taskId];
    saveJson(TASKS_KEY, nextTasks);
    saveJson(DONE_KEY, nextDone);
    set({ customTasks: nextTasks, completedMap: nextDone });
  },

  updateCustomTask: (taskId, patch) => {
    const nextTasks = get().customTasks.map((t) => (t.id === taskId ? { ...t, ...patch } : t));
    saveJson(TASKS_KEY, nextTasks);
    set({ customTasks: nextTasks });
  },
}));
