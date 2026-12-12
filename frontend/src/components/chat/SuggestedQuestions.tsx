import React from 'react';

const DEFAULT_QUESTIONS = [
  'What documents do I need?',
  'What happens if I miss the deadline?',
  'Does this cover bus pass fees?',
];

interface Props {
  questions?: string[];
  disabled?: boolean;
  onSelect: (question: string) => void;
}

export const SuggestedQuestions: React.FC<Props> = ({
  questions,
  disabled = false,
  onSelect,
}) => {
  const items = questions && questions.length > 0 ? questions.slice(0, 3) : DEFAULT_QUESTIONS;

  return (
    <section className="flex flex-col gap-2.5">
      <span className="text-[12px] font-medium text-light-on-surface-variant">
        Tap a common question for an instant answer:
      </span>
      <div className="flex flex-wrap gap-2.5">
        {items.map((q) => (
          <button
            key={q}
            type="button"
            disabled={disabled}
            onClick={() => onSelect(q)}
            className="min-h-[44px] px-4 py-2 rounded-full border border-light-outline-variant bg-light-surface-container-lowest text-[13px] font-semibold text-light-primary hover:bg-light-surface-container-low transition-colors duration-120 disabled:opacity-50 text-left"
          >
            {q}
          </button>
        ))}
      </div>
    </section>
  );
};
