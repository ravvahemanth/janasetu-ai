import React from 'react';
import { ActiveDocBar } from '../components/common/ActiveDocBar';
import { EligibilityPanel } from '../components/analysis/EligibilityPanel';

export const EligibilityPage: React.FC = () => {
  return (
    <ActiveDocBar
      title="Eligibility Checker"
      subtitle="Compare your details against the requirements stated in your uploaded document. Informational estimate only — never guarantees approval."
      requireAnalysis
    >
      {({ analysis }) => (analysis ? <EligibilityPanel analysis={analysis} /> : null)}
    </ActiveDocBar>
  );
};
