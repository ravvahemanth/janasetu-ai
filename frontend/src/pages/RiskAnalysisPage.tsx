import React from 'react';
import { ActiveDocBar } from '../components/common/ActiveDocBar';
import { RisksPanel } from '../components/analysis/RisksPanel';

export const RiskAnalysisPage: React.FC = () => {
  return (
    <ActiveDocBar
      title="Risk Analysis"
      subtitle="Review extracted warnings, penalties, obligations, and restrictions with source page references."
      requireAnalysis
    >
      {({ analysis }) => (analysis ? <RisksPanel analysis={analysis} /> : null)}
    </ActiveDocBar>
  );
};
