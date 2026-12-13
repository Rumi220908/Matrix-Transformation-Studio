/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useState } from 'react';
import {
  Home,
  Compass,
  Calculator,
  Box,
  Crosshair,
  Cpu,
  BookOpen,
  Trophy,
  Info,
  Presentation,
  Sun,
  Moon,
  RotateCcw,
  Menu,
  X,
} from 'lucide-react';
import type { ModuleId } from './types/math';
import { HomeDashboard } from './components/HomeDashboard';
import { TransformationStudio2D } from './components/TransformationStudio2D';
import { MatrixCalculator } from './components/MatrixCalculator';
import { Transformation3D } from './components/Transformation3D';
import { EigenExplorer } from './components/EigenExplorer';
import { RealWorldApplications } from './components/RealWorldApplications';
import { LearningCenter } from './components/LearningCenter';
import { ChallengeMode } from './components/ChallengeMode';
import { ExhibitionMode } from './components/ExhibitionMode';
import { AboutProject } from './components/AboutProject';

const NAV_ITEMS: Array<{
  id: ModuleId;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'studio', label: 'Transformation Studio', icon: Compass },
  { id: 'calculator', label: 'Matrix Calculator', icon: Calculator },
  { id: 'transform3d', label: '3D Transformation', icon: Box },
  { id: 'eigen', label: 'Eigenvalue Explorer', icon: Crosshair },
  { id: 'applications', label: 'Real-World Applications', icon: Cpu },
  { id: 'learn', label: 'Learn Mathematics', icon: BookOpen },
  { id: 'challenges', label: 'Challenge Mode', icon: Trophy },
  { id: 'about', label: 'About Project', icon: Info },
];

export default function App() {
  const [activeModule, setActiveModule] = useState<ModuleId>('home');
  const [isDark, setIsDark] = useState(true);
  const [resetSignal, setResetSignal] = useState(0);
  const [exhibitionOpen, setExhibitionOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isDark]);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeModule) ?? NAV_ITEMS[0];

  const handleNavigate = (id: ModuleId) => {
    setActiveModule(id);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleReset = () => {
    setResetSignal((s) => s + 1);
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-[#070B14] text-slate-900 dark:text-slate-100">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-950/60 backdrop-blur-xs lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Navigation Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-68 shrink-0 flex flex-col border-r border-slate-200 dark:border-slate-800/90 bg-white dark:bg-[#0A101E] transition-transform duration-200 ease-out ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800/90">
          <button
            type="button"
            onClick={() => handleNavigate('home')}
            className="flex items-center gap-2.5 text-left cursor-pointer whitespace-nowrap shrink-0"
          >
            <svg
              viewBox="0 0 32 32"
              className="w-8 h-8 shrink-0"
              aria-hidden="true"
            >
              <rect
                x="2"
                y="2"
                width="28"
                height="28"
                rx="7"
                className="fill-cyan-500/15 stroke-cyan-500"
                strokeWidth="1.75"
              />
              <path
                d="M11 9H8v14h3M21 9h3v14h-3"
                fill="none"
                stroke="#06B6D4"
                strokeWidth="2"
                strokeLinecap="round"
              />
              <circle cx="13" cy="13" r="1.7" fill="#A855F7" />
              <circle cx="19" cy="13" r="1.7" fill="#06B6D4" />
              <circle cx="13" cy="19" r="1.7" fill="#06B6D4" />
              <circle cx="19" cy="19" r="1.7" fill="#A855F7" />
            </svg>
            <span className="font-bold text-sm tracking-tight text-slate-900 dark:text-white">
              Matrix Studio
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:text-slate-900 dark:hover:text-white cursor-pointer"
            aria-label="Close navigation menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeModule === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavigate(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-cyan-600/12 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-300'
                    : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/60 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                <Icon
                  className={`w-4 h-4 shrink-0 ${
                    active ? 'text-cyan-600 dark:text-cyan-400' : 'text-slate-400 dark:text-slate-500'
                  }`}
                />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 dark:border-slate-800/90">
          <button
            type="button"
            onClick={() => {
              setMobileMenuOpen(false);
              setExhibitionOpen(true);
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap"
          >
            <Presentation className="w-4 h-4 shrink-0" />
            <span>Exhibition Mode</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 flex items-center justify-between gap-4 border-b border-slate-200 dark:border-slate-800/90 bg-white/90 dark:bg-[#070B14]/90 backdrop-blur-md">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 min-w-0">
              <span className="hidden sm:inline font-bold text-sm text-slate-900 dark:text-white whitespace-nowrap shrink-0">
                Matrix Transformation Studio
              </span>
              <span className="hidden sm:inline text-slate-300 dark:text-slate-700" aria-hidden="true">
                /
              </span>
              <span className="text-sm font-semibold text-cyan-600 dark:text-cyan-400 truncate">
                {currentNav.label}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setIsDark((d) => !d)}
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-cyan-500/60 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
              <span className="hidden sm:inline">{isDark ? 'Light' : 'Dark'}</span>
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900 hover:border-cyan-500/60 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">
          {activeModule === 'home' && (
            <HomeDashboard
              onNavigate={handleNavigate}
              onEnterExhibition={() => setExhibitionOpen(true)}
            />
          )}
          {activeModule === 'studio' && (
            <TransformationStudio2D isDark={isDark} resetSignal={resetSignal} />
          )}
          {activeModule === 'calculator' && (
            <MatrixCalculator resetSignal={resetSignal} />
          )}
          {activeModule === 'transform3d' && (
            <Transformation3D isDark={isDark} resetSignal={resetSignal} />
          )}
          {activeModule === 'eigen' && (
            <EigenExplorer isDark={isDark} resetSignal={resetSignal} />
          )}
          {activeModule === 'applications' && <RealWorldApplications />}
          {activeModule === 'learn' && <LearningCenter />}
          {activeModule === 'challenges' && <ChallengeMode isDark={isDark} />}
          {activeModule === 'about' && <AboutProject />}
        </main>
      </div>

      {/* Full-Screen Exhibition Presentation Mode */}
      {exhibitionOpen && (
        <ExhibitionMode onClose={() => setExhibitionOpen(false)} />
      )}
    </div>
  );
}
