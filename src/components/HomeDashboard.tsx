import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  Box,
  Calculator,
  Compass,
  Cpu,
  BookOpen,
  Trophy,
  Presentation,
  Play,
  Pause,
  Info,
} from 'lucide-react';
import type { ModuleId, Matrix2x2, Point2D } from '../types/math';
import {
  det2x2,
  formatNumber,
  matrix2x2ToLatex,
  multiply2x2Point,
  rotationMatrix2D,
  scalingMatrix2D,
  shearingMatrix2D,
} from '../math/linearAlgebra';
import { MathFormula } from './MathFormula';

interface HomeDashboardProps {
  onNavigate: (module: ModuleId) => void;
  onEnterExhibition: () => void;
}

const DEMO_SEQUENCE: Array<{
  title: string;
  subtitle: string;
  buildMatrix: (t: number) => Matrix2x2;
}> = [
  {
    title: 'Anticlockwise Rotation',
    subtitle: 'Continuous orthogonal transformation preserving length and angles',
    buildMatrix: (t) => rotationMatrix2D(t * 90, 'ccw'),
  },
  {
    title: 'Horizontal Shearing',
    subtitle: 'Slides parallel layers proportional to their y-coordinate',
    buildMatrix: (t) => shearingMatrix2D(t * 1.1, 0),
  },
  {
    title: 'Anisotropic Scaling',
    subtitle: 'Stretches horizontal axis while compressing vertical axis',
    buildMatrix: (t) => scalingMatrix2D(1 + 0.65 * t, 1 - 0.3 * t),
  },
];

const BASE_SQUARE: Point2D[] = [
  { x: 0, y: 0, label: 'A' },
  { x: 2, y: 0, label: 'B' },
  { x: 2, y: 2, label: 'C' },
  { x: 0, y: 2, label: 'D' },
];

export function HomeDashboard({ onNavigate, onEnterExhibition }: HomeDashboardProps) {
  const [playing, setPlaying] = useState(true);
  const [phase, setPhase] = useState(0);
  const [demoIndex, setDemoIndex] = useState(0);

  useEffect(() => {
    if (!playing) return;
    let rafId = 0;
    let start: number | null = null;
    const duration = 3600;

    const tick = (ts: number) => {
      if (start === null) start = ts;
      const elapsed = (ts - start) % (duration * DEMO_SEQUENCE.length);
      const idx = Math.floor(elapsed / duration);
      const local = (elapsed % duration) / duration;
      // Smooth ease-in-out ping-pong 0 -> 1 -> 0
      const pingPong = local < 0.5 ? local * 2 : (1 - local) * 2;
      const eased = 0.5 - 0.5 * Math.cos(Math.PI * pingPong);
      setDemoIndex(idx);
      setPhase(eased);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [playing]);

  const activeDemo = DEMO_SEQUENCE[demoIndex];
  const currentMatrix = useMemo(
    () => activeDemo.buildMatrix(phase),
    [activeDemo, phase]
  );

  const transformedSquare = useMemo(
    () => BASE_SQUARE.map((pt) => multiply2x2Point(currentMatrix, pt)),
    [currentMatrix]
  );

  const detValue = det2x2(currentMatrix);

  const toSvg = (x: number, y: number) => {
    // Map [-3.5, 4.5] x [-2.5, 4.5] to 360 x 300 SVG viewport
    const scale = 42;
    const cx = 145;
    const cy = 185;
    return {
      sx: cx + x * scale,
      sy: cy - y * scale,
    };
  };

  const buildPolygonPoints = (pts: Point2D[]) =>
    pts
      .map((p) => {
        const { sx, sy } = toSvg(p.x, p.y);
        return `${sx.toFixed(1)},${sy.toFixed(1)}`;
      })
      .join(' ');

  const basisI = multiply2x2Point(currentMatrix, { x: 1, y: 0, label: 'i' });
  const basisJ = multiply2x2Point(currentMatrix, { x: 0, y: 1, label: 'j' });
  const originSvg = toSvg(0, 0);
  const basisISvg = toSvg(basisI.x, basisI.y);
  const basisJSvg = toSvg(basisJ.x, basisJ.y);

  const moduleCards: Array<{
    id: ModuleId;
    title: string;
    description: string;
    metrics: string;
    icon: typeof Compass;
  }> = [
    {
      id: 'studio',
      title: '2D Transformation Studio',
      description:
        'Apply rotations, reflections, scaling, shearing, custom 2×2 matrices, and sequential compositions on an interactive Cartesian plane.',
      metrics: 'Rotation · Scaling · Reflection · Shear · Composition',
      icon: Compass,
    },
    {
      id: 'calculator',
      title: 'Matrix Calculator',
      description:
        'Perform addition, subtraction, multiplication, transpose, rank, determinant, and inverse calculations with step-by-step derivations.',
      metrics: 'Up to 5×5 · Gauss-Jordan Inverse · Rank & RREF',
      icon: Calculator,
    },
    {
      id: 'transform3d',
      title: '3D Matrix Transformation',
      description:
        'Rotate, scale, reflect, and translate a 3D cube in interactive space using 3×3 rotation matrices and 4×4 homogeneous coordinates.',
      metrics: 'Rx · Ry · Rz · 4×4 Homogeneous Coordinates',
      icon: Box,
    },
    {
      id: 'eigen',
      title: 'Eigenvalue Explorer',
      description:
        'Solve characteristic polynomials, inspect real and complex eigenvalues, and visualize invariant eigenvector directions.',
      metrics: 'Eigenvalues · Eigenvectors · Characteristic Equation',
      icon: Compass,
    },
    {
      id: 'applications',
      title: 'Real-World Applications',
      description:
        'See how linear algebra powers computer graphics, image pixel kernels, robotics kinematics, machine learning, and 3D animation.',
      metrics: 'Graphics · Image Filters · Robotics · AI · Animation',
      icon: Cpu,
    },
    {
      id: 'learn',
      title: 'Learn Mathematics',
      description:
        'Structured first-year engineering guide covering matrix types, determinants, inverses, linear transformations, and common pitfalls.',
      metrics: '7 Core Topics · Worked Examples · Formulas',
      icon: BookOpen,
    },
    {
      id: 'challenges',
      title: 'Interactive Challenge Mode',
      description:
        'Test your geometric intuition with exhibition challenges, instant verification, hints, and live session scoring.',
      metrics: '5+ Challenges · Guided Hints · Instant Feedback',
      icon: Trophy,
    },
    {
      id: 'about',
      title: 'About Project',
      description:
        'Academic context, project objectives, and exhibition documentation for Linear Algebra and Multivariable Calculus.',
      metrics: 'Engineering Mathematics Exhibition Documentation',
      icon: Info,
    },
  ];

  return (
    <div className="space-y-10 pb-8">
      {/* Hero Split Section */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 sm:p-8 lg:p-10 bg-coord-grid">
        <div className="lg:col-span-6 flex flex-col justify-between gap-6">
          <div className="space-y-4">
            <p className="text-xs font-mono tracking-wider uppercase text-cyan-600 dark:text-cyan-400">
              Engineering Mathematics Exhibition · Linear Algebra Laboratory
            </p>
            <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold tracking-tight text-slate-900 dark:text-white leading-tight [text-wrap:balance]">
              MATRIX TRANSFORMATION STUDIO
            </h1>
            <p className="text-lg sm:text-xl font-medium text-purple-700 dark:text-purple-300">
              Discover how matrices transform the mathematical world.
            </p>
            <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed max-w-xl">
              A matrix is a mathematical structure that can transform vectors and geometric objects
              through operations such as rotation, reflection, scaling, and shearing.
            </p>
          </div>

          <div className="space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onNavigate('studio')}
                className="inline-flex items-center gap-2.5 px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition-colors shadow-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                <span>Start Exploring</span>
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onEnterExhibition}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-800 dark:text-slate-100 font-medium text-sm transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Presentation className="w-4 h-4 text-purple-600 dark:text-purple-400" />
                <span>Exhibition Mode</span>
              </button>
            </div>

            <div className="grid grid-cols-3 gap-4 pt-4 border-t border-slate-200 dark:border-slate-800/80">
              <div>
                <div className="text-2xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
                  24+
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Matrix Operations
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tabular-nums text-cyan-600 dark:text-cyan-400">
                  2D &amp; 3D
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Plotly Viewports
                </div>
              </div>
              <div>
                <div className="text-2xl font-bold font-mono tabular-nums text-purple-600 dark:text-purple-400">
                  Live
                </div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Step-by-Step MathJax
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Live Animated Sample Transformation Stage */}
        <div className="lg:col-span-6 flex flex-col justify-between rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/90 dark:bg-[#080D1A]/90 p-4 sm:p-5">
          <div className="flex items-center justify-between gap-4 pb-3 border-b border-slate-200 dark:border-slate-800">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-slate-900 dark:text-white truncate">
                Live Preview: {activeDemo.title}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 truncate">
                {activeDemo.subtitle}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              {playing ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{playing ? 'Pause' : 'Play'}</span>
            </button>
          </div>

          <div className="my-3 relative rounded-lg bg-white dark:bg-[#050811] border border-slate-200 dark:border-slate-800/80 overflow-hidden">
            <svg
              viewBox="0 0 360 280"
              className="w-full h-64 sm:h-72 select-none"
              role="img"
              aria-label="Animated 2D linear transformation of a unit square"
            >
              {/* Coordinate Grid */}
              {[-3, -2, -1, 0, 1, 2, 3, 4].map((gx) => {
                const p = toSvg(gx, 0);
                return (
                  <line
                    key={`gx-${gx}`}
                    x1={p.sx}
                    y1={0}
                    x2={p.sx}
                    y2={280}
                    stroke={gx === 0 ? 'rgba(148,163,184,0.65)' : 'rgba(148,163,184,0.16)'}
                    strokeWidth={gx === 0 ? 1.5 : 1}
                  />
                );
              })}
              {[-2, -1, 0, 1, 2, 3, 4].map((gy) => {
                const p = toSvg(0, gy);
                return (
                  <line
                    key={`gy-${gy}`}
                    x1={0}
                    y1={p.sy}
                    x2={360}
                    y2={p.sy}
                    stroke={gy === 0 ? 'rgba(148,163,184,0.65)' : 'rgba(148,163,184,0.16)'}
                    strokeWidth={gy === 0 ? 1.5 : 1}
                  />
                );
              })}

              {/* Original Square */}
              <polygon
                points={buildPolygonPoints(BASE_SQUARE)}
                fill="rgba(245, 158, 11, 0.12)"
                stroke="#F59E0B"
                strokeWidth={1.75}
                strokeDasharray="5 4"
              />

              {/* Transformed Square */}
              <polygon
                points={buildPolygonPoints(transformedSquare)}
                fill="rgba(6, 182, 212, 0.22)"
                stroke="#06B6D4"
                strokeWidth={2.5}
              />

              {/* Transformed Basis Vectors i-hat & j-hat */}
              <line
                x1={originSvg.sx}
                y1={originSvg.sy}
                x2={basisISvg.sx}
                y2={basisISvg.sy}
                stroke="#34D399"
                strokeWidth={2.25}
              />
              <circle cx={basisISvg.sx} cy={basisISvg.sy} r={3.5} fill="#34D399" />

              <line
                x1={originSvg.sx}
                y1={originSvg.sy}
                x2={basisJSvg.sx}
                y2={basisJSvg.sy}
                stroke="#A855F7"
                strokeWidth={2.25}
              />
              <circle cx={basisJSvg.sx} cy={basisJSvg.sy} r={3.5} fill="#A855F7" />

              {/* Transformed Vertices */}
              {transformedSquare.map((pt) => {
                const { sx, sy } = toSvg(pt.x, pt.y);
                return (
                  <g key={pt.label}>
                    <circle cx={sx} cy={sy} r={3.5} fill="#06B6D4" />
                  </g>
                );
              })}

              {/* Legend */}
              <g transform="translate(12, 16)">
                <rect width="142" height="44" rx="6" fill="rgba(15, 23, 42, 0.78)" />
                <line x1="10" y1="15" x2="26" y2="15" stroke="#F59E0B" strokeWidth="2" strokeDasharray="4 3" />
                <text x="32" y="19" fill="#FDE68A" fontSize="10" fontFamily="monospace">
                  Original Square
                </text>
                <line x1="10" y1="32" x2="26" y2="32" stroke="#06B6D4" strokeWidth="2.5" />
                <text x="32" y="36" fill="#A5F3FC" fontSize="10" fontFamily="monospace">
                  Transformed A(S)
                </text>
              </g>
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-xs">
            <div className="flex items-center gap-2 text-slate-700 dark:text-slate-200 overflow-x-auto">
              <span className="font-mono text-slate-500 dark:text-slate-400">A =</span>
              <MathFormula tex={matrix2x2ToLatex(currentMatrix)} />
            </div>
            <div className="font-mono tabular-nums text-slate-600 dark:text-slate-300">
              det(A) = <span className="text-cyan-600 dark:text-cyan-400 font-semibold">{formatNumber(detValue, 2)}</span>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Module Cards Grid */}
      <section className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="text-xl sm:text-2xl font-bold text-slate-900 dark:text-white">
            Interactive Laboratory Modules
          </h2>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Select any module to launch
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
          {moduleCards.map((card) => {
            const Icon = card.icon;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onNavigate(card.id)}
                className="group text-left rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] hover:border-cyan-500/60 dark:hover:border-cyan-500/50 p-5 transition-colors flex flex-col justify-between gap-4 cursor-pointer"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="w-9 h-9 rounded-lg bg-cyan-500/10 dark:bg-cyan-500/15 flex items-center justify-center text-cyan-600 dark:text-cyan-400">
                      <Icon className="w-5 h-5" />
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-cyan-500 group-hover:translate-x-0.5 transition-all" />
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                    {card.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    {card.description}
                  </p>
                </div>
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800/80 text-[11px] font-mono text-slate-500 dark:text-slate-400 truncate">
                  {card.metrics}
                </div>
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
