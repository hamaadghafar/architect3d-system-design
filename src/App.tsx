import { useCallback, useEffect, useLayoutEffect, useState } from 'react';
import { matchRoute, navigate, usePathname, type Route } from './router';
import { topicRef } from './content/navigation';
import { useSystemStore } from './store/useSystemStore';
import { TopNav } from './layout/TopNav';
import { SiteFooter } from './layout/SiteFooter';
import { CurriculumDrawer } from './layout/CurriculumDrawer';
import { HomePage } from './pages/HomePage';
import { TopicPage } from './pages/TopicPage';
import { LabPage } from './pages/LabPage';
import { StudioPage } from './pages/StudioPage';
import { BlueprintViewPage } from './pages/BlueprintViewPage';
import { BuilderPage } from './pages/BuilderPage';
import { ChaosLabsPage } from './pages/ChaosLabsPage';
import { ChaosMissionPage } from './pages/ChaosMissionPage';
import { EvolutionPage } from './pages/EvolutionPage';
import { CalculatorPage } from './pages/CalculatorPage';
import { ComparisonsPage } from './pages/ComparisonsPage';
import { PracticePage } from './pages/PracticePage';
import { DashboardPage } from './pages/DashboardPage';
import { MockInterviewPage } from './pages/MockInterviewPage';
import { SearchModal } from './search/SearchModal';
import { WelcomeTour } from './onboarding/WelcomeTour';
import { useTheme } from './theme/useTheme';
import { findBlueprint } from './studio/blueprints';
import { findMission } from './studio/chaos';
import { ReportsPage } from './pages/ReportsPage';

const PAGE_TITLES: Partial<Record<Route['name'], string>> = {
  studio: 'Architecture Studio',
  builder: '3D Architecture Builder',
  chaos: 'Chaos Labs',
  evolution: 'How Systems Scale: 100 → 100M Users',
  calculator: 'Capacity & QPS Estimator',
  comparisons: 'When to Use What',
  practice: 'Practice: Quiz & Flashcards',
  mock: 'Mock System Design Interview',
  dashboard: 'Dashboard: All Modules',
  reports: 'My Reports: Scores & Results',
};

export default function App() {
  const route = matchRoute(usePathname());
  const [drawerOpen, setDrawerOpen] = useState(false);
  const theme = useTheme((s) => s.mode);
  const closeDrawer = useCallback(() => setDrawerOpen(false), [setDrawerOpen]);
  const topicId = route.name === 'topic' || route.name === 'lab' ? route.topicId : undefined;
  const blueprint = route.name === 'blueprint' ? findBlueprint(route.blueprintId) : undefined;
  const mission = route.name === 'mission' ? findMission(route.missionId) : undefined;
  const valid = topicId ? Boolean(topicRef(topicId)) : route.name === 'blueprint' ? Boolean(blueprint) : route.name === 'mission' ? Boolean(mission) : true;

  // The URL is the source of truth for which topic the simulation shows.
  useLayoutEffect(() => {
    if (topicId && valid) useSystemStore.getState().setTopic(topicId);
  }, [topicId, valid]);

  useEffect(() => {
    if (!valid) navigate(route.name === 'blueprint' ? '/studio' : route.name === 'mission' ? '/studio/chaos' : '/', { replace: true });
  }, [valid, route.name]);

  // Keep the document title meaningful for tabs/bookmarks.
  useEffect(() => {
    const ref = topicId ? topicRef(topicId) : undefined;
    const pageTitle = blueprint ? `${blueprint.title} · 3D` : mission ? (mission.kind === 'build' ? mission.title : `Chaos Lab: ${mission.title}`) : PAGE_TITLES[route.name];
    document.title = ref
      ? `${ref.topic.title}${route.name === 'lab' ? ' · 3D Lab' : ''} · Architect3D`
      : pageTitle
        ? `${pageTitle} · Architect3D`
        : 'Architect3D · System Design & Cloud Infrastructure';
  }, [topicId, route.name, blueprint, mission]);

  if (!valid) return null;

  // Full-screen 3D experiences (no navbar).
  if (route.name === 'lab') return <LabPage moduleId={route.moduleId} topicId={route.topicId} />;
  if (route.name === 'builder') return <BuilderPage />;
  if (route.name === 'mission') return <ChaosMissionPage key={route.missionId} id={route.missionId} />;
  if (route.name === 'blueprint') return <BlueprintViewPage key={route.blueprintId} id={route.blueprintId} />;
  if (route.name === 'evolution') return <EvolutionPage />;

  let page = null;
  if (route.name === 'home') page = <HomePage />;
  else if (route.name === 'studio') page = <StudioPage />;
  else if (route.name === 'chaos') page = <ChaosLabsPage />;
  else if (route.name === 'calculator') page = <CalculatorPage />;
  else if (route.name === 'comparisons') page = <ComparisonsPage />;
  else if (route.name === 'practice') page = <PracticePage />;
  else if (route.name === 'dashboard') page = <DashboardPage />;
  else if (route.name === 'mock') page = <MockInterviewPage />;
  else if (route.name === 'reports') page = <ReportsPage />;
  else if (route.name === 'topic') page = <TopicPage key={route.topicId} topicId={route.topicId} />;

  return (
    <div className={`min-h-screen bg-canvas text-slate-200 ${theme === 'light' ? 'theme-light' : ''}`}>
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[90] focus:rounded-lg focus:bg-cyan-500 focus:px-4 focus:py-2 focus:text-slate-950">
        Skip to content
      </a>
      <TopNav route={route} onOpenDrawer={() => setDrawerOpen(true)} />
      <CurriculumDrawer open={drawerOpen} onClose={closeDrawer} activeTopicId={topicId} />
      <div id="main">{page}</div>
      <SiteFooter />
      <SearchModal />
      {route.name === 'home' && <WelcomeTour />}
    </div>
  );
}
