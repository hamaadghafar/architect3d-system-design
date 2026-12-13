import { useLayoutEffect } from 'react';
import { useBuilderStore } from '../studio/useBuilderStore';
import { BuilderPage } from './BuilderPage';

/** Loads a Chaos Labs mission into the builder; restores the learner's own canvas on exit. */
export function ChaosMissionPage({ id }: { id: string }) {
  useLayoutEffect(() => {
    useBuilderStore.getState().startMission(id);
    return () => useBuilderStore.getState().endMission();
  }, [id]);
  return <BuilderPage />;
}
