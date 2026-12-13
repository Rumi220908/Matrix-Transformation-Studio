import { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import { Trophy, HelpCircle, CheckCircle2, XCircle, Eye, ArrowRight } from 'lucide-react';
import type { Matrix2x2, Shape2DType } from '../types/math';
import {
  cleanFloat,
  formatNumber,
  getPresetShape2D,
  matricesEqual2x2,
  matrix2x2ToLatex,
  multiply2x2,
  multiply2x2Point,
  parseNumericInput,
  reflectionMatrix2D,
  rotationMatrix2D,
  scalingMatrix2D,
  shearingMatrix2D,
} from '../math/linearAlgebra';
import { PlotlyChart } from './PlotlyChart';
import { MathFormula } from './MathFormula';

interface ChallengeModeProps {
  isDark: boolean;
}

interface ChallengeItem {
  id: string;
  title: string;
  difficulty: 'Beginner' | 'Intermediate' | 'Advanced';
  prompt: string;
  shape: Shape2DType;
  targetMatrix: Matrix2x2;
  hint: string;
  solutionTex: string;
}

const CHALLENGES: ChallengeItem[] = [
  {
    id: 'c1',
    title: 'Challenge 1: 90° Anticlockwise Rotation',
    difficulty: 'Beginner',
    prompt: 'Enter the 2×2 matrix that rotates the unit square by 90° anticlockwise about the origin.',
    shape: 'square',
    targetMatrix: rotationMatrix2D(90, 'ccw'),
    hint: 'Recall R(θ) = [cos θ, -sin θ; sin θ, cos θ]. With θ = 90°, cos 90° = 0 and sin 90° = 1.',
    solutionTex: matrix2x2ToLatex(rotationMatrix2D(90, 'ccw')),
  },
  {
    id: 'c2',
    title: 'Challenge 2: Reflect Across X-Axis',
    difficulty: 'Beginner',
    prompt: 'Find the 2×2 matrix that reflects the triangle across the horizontal X-axis.',
    shape: 'triangle',
    targetMatrix: reflectionMatrix2D('x'),
    hint: 'X-coordinates remain unchanged (x\' = x), while Y-coordinates flip sign (y\' = -y).',
    solutionTex: matrix2x2ToLatex(reflectionMatrix2D('x')),
  },
  {
    id: 'c3',
    title: 'Challenge 3: Double Rectangle Size',
    difficulty: 'Beginner',
    prompt: 'Construct the uniform scaling matrix that doubles the width and height of the rectangle.',
    shape: 'rectangle',
    targetMatrix: scalingMatrix2D(2, 2),
    hint: 'Scale both basis vectors by 2: x\' = 2x and y\' = 2y.',
    solutionTex: matrix2x2ToLatex(scalingMatrix2D(2, 2)),
  },
  {
    id: 'c4',
    title: 'Challenge 4: Sequential Composition',
    difficulty: 'Intermediate',
    prompt:
      'Apply two transformations sequentially: first rotate 90° anticlockwise, then reflect across the X-axis (Compute R_x × R_90).',
    shape: 'triangle',
    targetMatrix: multiply2x2(reflectionMatrix2D('x'), rotationMatrix2D(90, 'ccw')),
    hint: 'Multiply [1, 0; 0, -1] × [0, -1; 1, 0]. Note: the second transformation sits on the LEFT.',
    solutionTex: `${matrix2x2ToLatex(reflectionMatrix2D('x'))} ${matrix2x2ToLatex(rotationMatrix2D(90, 'ccw'))} = ${matrix2x2ToLatex(
      multiply2x2(reflectionMatrix2D('x'), rotationMatrix2D(90, 'ccw'))
    )}`,
  },
  {
    id: 'c5',
    title: 'Challenge 5: Identify Matrix From Visual Result',
    difficulty: 'Advanced',
    prompt:
      'Look at the target emerald shape on the graph (it is sheared horizontally with kx = 1.5). Determine the exact 2×2 matrix.',
    shape: 'square',
    targetMatrix: shearingMatrix2D(1.5, 0),
    hint: 'The bottom edge stays on the X-axis (î\' = [1, 0]), while the top edge shifts right by 1.5× its height (ĵ\' = [1.5, 1]).',
    solutionTex: matrix2x2ToLatex(shearingMatrix2D(1.5, 0)),
  },
];

export function ChallengeMode({ isDark }: ChallengeModeProps) {
  const [index, setIndex] = useState(0);
  const [inputs, setInputs] = useState<[[string, string], [string, string]]>([
    ['1', '0'],
    ['0', '1'],
  ]);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [showHint, setShowHint] = useState(false);
  const [showSolution, setShowSolution] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  const challenge = CHALLENGES[index];

  const userMatrix = useMemo<Matrix2x2>(() => {
    const a = parseNumericInput(inputs[0][0]);
    const b = parseNumericInput(inputs[0][1]);
    const c = parseNumericInput(inputs[1][0]);
    const d = parseNumericInput(inputs[1][1]);
    return [
      [a.valid ? cleanFloat(a.value) : 0, b.valid ? cleanFloat(b.value) : 0],
      [c.valid ? cleanFloat(c.value) : 0, d.valid ? cleanFloat(d.value) : 0],
    ];
  }, [inputs]);

  const basePts = useMemo(() => getPresetShape2D(challenge.shape), [challenge.shape]);
  const targetPts = useMemo(
    () => basePts.map((p) => multiply2x2Point(challenge.targetMatrix, p)),
    [basePts, challenge.targetMatrix]
  );
  const userPts = useMemo(
    () => basePts.map((p) => multiply2x2Point(userMatrix, p)),
    [basePts, userMatrix]
  );

  const handleCheck = () => {
    const a = parseNumericInput(inputs[0][0]);
    const b = parseNumericInput(inputs[0][1]);
    const c = parseNumericInput(inputs[1][0]);
    const d = parseNumericInput(inputs[1][1]);
    const invalid = [a, b, c, d].find((r) => !r.valid);
    if (invalid) {
      setFeedback({ type: 'error', message: invalid.error ?? 'Enter valid numbers in all 4 cells.' });
      return;
    }

    const candidate: Matrix2x2 = [
      [cleanFloat(a.value), cleanFloat(b.value)],
      [cleanFloat(c.value), cleanFloat(d.value)],
    ];

    if (matricesEqual2x2(candidate, challenge.targetMatrix, 1e-2)) {
      setFeedback({
        type: 'success',
        message: 'Exact match! Your matrix transforms every vertex onto the target shape.',
      });
      setSolvedIds((prev) => (prev.includes(challenge.id) ? prev : [...prev, challenge.id]));
    } else {
      setFeedback({
        type: 'error',
        message: 'Not quite — compare your cyan shape against the emerald target shape and check each basis column.',
      });
    }
  };

  const selectChallenge = (nextIdx: number) => {
    setIndex(nextIdx);
    setInputs([
      ['1', '0'],
      ['0', '1'],
    ]);
    setShowHint(false);
    setShowSolution(false);
    setFeedback(null);
  };

  const plotData = useMemo<Data[]>(() => {
    const closed = (pts: typeof basePts) => (pts.length >= 3 ? [...pts, pts[0]] : pts);
    return [
      {
        x: closed(basePts).map((p) => p.x),
        y: closed(basePts).map((p) => p.y),
        mode: 'lines+markers',
        type: 'scatter',
        name: 'Original Shape',
        line: { color: '#F59E0B', width: 1.5, dash: 'dot' },
        marker: { color: '#F59E0B', size: 6 },
      },
      {
        x: closed(targetPts).map((p) => p.x),
        y: closed(targetPts).map((p) => p.y),
        mode: 'lines+markers',
        type: 'scatter',
        name: 'Target Result',
        line: { color: '#10B981', width: 3, dash: 'dash' },
        fill: 'toself',
        fillcolor: 'rgba(16, 185, 129, 0.14)',
        marker: { color: '#10B981', size: 7 },
      },
      {
        x: closed(userPts).map((p) => p.x),
        y: closed(userPts).map((p) => p.y),
        mode: 'lines+markers',
        type: 'scatter',
        name: 'Your Matrix Output',
        line: { color: '#06B6D4', width: 2.5 },
        fill: 'toself',
        fillcolor: 'rgba(6, 182, 212, 0.18)',
        marker: { color: '#06B6D4', size: 7 },
      },
    ];
  }, [basePts, targetPts, userPts]);

  const plotLayout = useMemo<Partial<Layout>>(() => {
    const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.16)';
    const zeroColor = isDark ? 'rgba(226,232,240,0.45)' : 'rgba(30,41,59,0.45)';
    return {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: isDark ? '#060A14' : '#FFFFFF',
      margin: { l: 42, r: 16, t: 20, b: 36 },
      font: { family: 'IBM Plex Mono, monospace', color: isDark ? '#CBD5E1' : '#334155', size: 11 },
      xaxis: { range: [-4, 6.5], dtick: 1, gridcolor: gridColor, zerolinecolor: zeroColor, zerolinewidth: 2 },
      yaxis: { range: [-4, 5.5], dtick: 1, scaleanchor: 'x', scaleratio: 1, gridcolor: gridColor, zerolinecolor: zeroColor, zerolinewidth: 2 },
      legend: { orientation: 'h', yanchor: 'bottom', y: 1.02, bgcolor: 'rgba(0,0,0,0)' },
    };
  }, [isDark]);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            Interactive Challenge Mode
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Align your cyan transformed polygon directly onto the emerald target shape.
          </p>
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424]">
          <Trophy className="w-4 h-4 text-amber-500" />
          <span className="text-xs font-medium text-slate-600 dark:text-slate-300">Session Score:</span>
          <span className="font-mono font-bold text-sm tabular-nums text-cyan-600 dark:text-cyan-400">
            {solvedIds.length} / {CHALLENGES.length}
          </span>
        </div>
      </div>

      {/* Challenge Selector Bar */}
      <div className="flex flex-wrap gap-2">
        {CHALLENGES.map((ch, idx) => {
          const solved = solvedIds.includes(ch.id);
          return (
            <button
              key={ch.id}
              type="button"
              onClick={() => selectChallenge(idx)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                index === idx
                  ? 'bg-cyan-600 text-white border-cyan-600'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] text-slate-700 dark:text-slate-300'
              }`}
            >
              <span>#{idx + 1}</span>
              <span className="opacity-75">· {ch.difficulty}</span>
              {solved && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Prompt & Matrix Entry */}
        <div className="xl:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-5">
          <div className="space-y-2">
            <div className="text-xs font-mono text-purple-600 dark:text-purple-400">
              {challenge.difficulty} · {challenge.shape.toUpperCase()}
            </div>
            <h3 className="text-lg font-bold text-slate-900 dark:text-white">
              {challenge.title}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {challenge.prompt}
            </p>
          </div>

          <div className="flex items-center justify-center gap-3 py-2">
            <span className="text-lg font-mono font-semibold text-slate-700 dark:text-slate-200">
              A =
            </span>
            <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl border-x-2 border-cyan-500/70 bg-slate-50 dark:bg-slate-900/70">
              {[0, 1].map((r) =>
                [0, 1].map((c) => (
                  <input
                    key={`${r}-${c}`}
                    type="text"
                    value={inputs[r][c]}
                    onChange={(e) => {
                      const val = e.target.value;
                      setInputs((prev) => {
                        const next: [[string, string], [string, string]] = [
                          [prev[0][0], prev[0][1]],
                          [prev[1][0], prev[1][1]],
                        ];
                        next[r][c] = val;
                        return next;
                      });
                    }}
                    className="w-20 py-2 px-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] text-center font-mono text-sm text-slate-900 dark:text-white"
                  />
                ))
              )}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleCheck}
              className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Check Answer</span>
            </button>
            <button
              type="button"
              onClick={() => setShowHint((h) => !h)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <HelpCircle className="w-4 h-4" />
              <span>Hint</span>
            </button>
            <button
              type="button"
              onClick={() => setShowSolution((s) => !s)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              <Eye className="w-4 h-4" />
              <span>Solution</span>
            </button>
          </div>

          {feedback && (
            <div
              className={`flex items-start gap-2.5 p-3.5 rounded-xl border text-xs sm:text-sm ${
                feedback.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-300'
                  : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-300'
              }`}
            >
              {feedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span>{feedback.message}</span>
            </div>
          )}

          {showHint && (
            <div className="p-3.5 rounded-xl bg-amber-500/10 border border-amber-500/30 text-xs text-amber-800 dark:text-amber-200">
              <strong>Hint:</strong> {challenge.hint}
            </div>
          )}

          {showSolution && (
            <div className="p-3.5 rounded-xl bg-purple-500/10 border border-purple-500/30 space-y-2 overflow-x-auto">
              <div className="text-xs font-semibold text-purple-700 dark:text-purple-300">
                Correct Transformation Matrix:
              </div>
              <MathFormula tex={challenge.solutionTex} display />
            </div>
          )}

          {index < CHALLENGES.length - 1 && (
            <button
              type="button"
              onClick={() => selectChallenge(index + 1)}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-cyan-500 text-xs font-medium text-slate-600 dark:text-slate-300 cursor-pointer"
            >
              <span>Next Challenge</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Right Graph */}
        <div className="xl:col-span-7 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-4 sm:p-5 space-y-3">
          <div className="h-[420px] sm:h-[480px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
            <PlotlyChart data={plotData} layout={plotLayout} />
          </div>
          <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Current Matrix: {formatNumber(userMatrix[0][0])}, {formatNumber(userMatrix[0][1])} / {formatNumber(userMatrix[1][0])}, {formatNumber(userMatrix[1][1])}
          </div>
        </div>
      </div>
    </div>
  );
}
