import React from 'react';
import { ActiveDocBar } from '../components/common/ActiveDocBar';
import { ComparePanel } from '../components/analysis/ComparePanel';

export const DocumentComparisonPage: React.FC = () => {
  return (
    <ActiveDocBar
      title="Document Comparison"
      subtitle="Select two documents to spot changed dates, amounts, eligibility conditions, and revised clauses."
    >
      {() => <ComparePanel />}
    </ActiveDocBar>
  );
};
