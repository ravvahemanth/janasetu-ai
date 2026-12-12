import React from 'react';
import { ActiveDocBar } from '../components/common/ActiveDocBar';
import { ActionPlanPanel } from '../components/checklist/ActionPlanPanel';

export const ActionPlannerPage: React.FC = () => {
  return (
    <ActiveDocBar
      title="Action Planner"
      subtitle="Follow your step-by-step application checklist, track required certificates, and view extracted deadlines."
      requireAnalysis
    >
      {({ analysis }) => (analysis ? <ActionPlanPanel analysis={analysis} /> : null)}
    </ActiveDocBar>
  );
};
