import React, { useState } from 'react';
import { Dumbbell, Home, TrendingUp, User } from 'lucide-react';
import { useFitPlannerStore } from './hooks/useFitPlannerStore.ts';
import { HomeDashboard } from './components/HomeDashboard.tsx';
import { WorkoutsHub } from './components/WorkoutsHub.tsx';
import { ProgressHub } from './components/ProgressHub.tsx';
import { ProfileHub } from './components/ProfileHub.tsx';
import { AssessmentWizardModal } from './components/AssessmentWizardModal.tsx';

type NavTab = 'home' | 'workouts' | 'progress' | 'profile';

export default function App() {
  const store = useFitPlannerStore();
  const [activeTab, setActiveTab] = useState<NavTab>('home');
  const [subTabHint, setSubTabHint] = useState<string | undefined>(undefined);
  const [showWizard, setShowWizard] = useState<boolean>(
    () => !store.state.profile.assessment.onboardingCompleted
  );

  const isNe = store.state.profile.assessment.language === 'ne';

  const navigate = (tab: NavTab, subTab?: string) => {
    setActiveTab(tab);
    setSubTabHint(subTab);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navItems: { id: NavTab; label: string; icon: typeof Home }[] = [
    { id: 'home', label: isNe ? 'गृह' : 'Home', icon: Home },
    { id: 'workouts', label: isNe ? 'कसरत' : 'Workouts', icon: Dumbbell },
    { id: 'progress', label: isNe ? 'प्रगति' : 'Progress', icon: TrendingUp },
    { id: 'profile', label: isNe ? 'प्रोफाइल' : 'Profile', icon: User },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      {/* Three-Zone Top Bar Contract (compact 52px on mobile, 64px on desktop) */}
      <header className="sticky top-0 z-30 h-13 lg:h-16 bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-7xl mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-lg font-bold font-display tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
          >
            Body Garage
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links (Desktop) */}
          <nav className="hidden lg:flex items-center gap-7" aria-label="Main navigation">
            {navItems.map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`py-1.5 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    active
                      ? 'border-emerald-600 text-slate-900 dark:text-slate-100'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Contextual CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() => navigate('workouts', 'active')}
              className="min-h-[38px] lg:min-h-[42px] px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0"
            >
              {isNe ? 'कसरत सुरु' : 'Start Workout'}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Canvas */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 lg:pb-10">
        {activeTab === 'home' && (
          <HomeDashboard
            store={store}
            onNavigate={navigate}
            onOpenWizard={() => setShowWizard(true)}
          />
        )}
        {activeTab === 'workouts' && <WorkoutsHub store={store} initialSubTab={subTabHint} />}
        {activeTab === 'progress' && <ProgressHub store={store} initialSubTab={subTabHint} />}
        {activeTab === 'profile' && (
          <ProfileHub store={store} onOpenWizard={() => setShowWizard(true)} />
        )}
      </main>

      {showWizard && (
        <AssessmentWizardModal store={store} onClose={() => setShowWizard(false)} />
      )}

      {/* Fixed Bottom Thumb Navigation Bar (Mobile / Tablet only, 4 destinations) */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 pb-safe"
      >
        <div className="grid grid-cols-4 h-15 items-center max-w-lg mx-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => navigate(item.id)}
                className={`min-h-[44px] flex flex-col items-center justify-center gap-0.5 transition-colors ${
                  active
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="w-5 h-5" strokeWidth={active ? 2.4 : 1.9} />
                <span className="text-[11px] font-medium tracking-tight leading-none">
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
