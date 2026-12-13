import { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import { AlertCircle, Compass } from 'lucide-react';
import type { Matrix2x2 } from '../types/math';
import {
  analyzeEigen2x2,
  cleanFloat,
  formatNumber,
  matrix2x2ToLatex,
  multiply2x2Point,
  parseNumericInput,
} from '../math/linearAlgebra';
import { PlotlyChart } from './PlotlyChart';
import { MathFormula } from './MathFormula';

interface EigenExplorerProps {
  isDark: boolean;
  resetSignal: number;
}

const EIGEN_PRESETS: Array<{ label: string; matrix: [[string, string], [string, string]] }> = [
  { label: 'Symmetric Stretch', matrix: [['3', '1'], ['1', '3']] },
  { label: 'Diagonal Scale', matrix: [['2', '0'], ['0', '-1']] },
  { label: 'Shear (Repeated λ)', matrix: [['2', '1'], ['0', '2']] },
  { label: '90° Rotation (Complex)', matrix: [['0', '-1'], ['1', '0']] },
  { label: 'Spiral Expansion (Complex)', matrix: [['1', '-1'], ['1', '1']] },
];

export function EigenExplorer({ isDark, resetSignal }: EigenExplorerProps) {
  const [inputs, setInputs] = useState<[[string, string], [string, string]]>([
    ['3', '1'],
    ['1', '3'],
  ]);
  const [matrix, setMatrix] = useState<Matrix2x2>([
    [3, 1],
    [1, 3],
  ]);
  const [error, setError] = useState<string | null>(null);
  const [probeAngleDeg, setProbeAngleDeg] = useState(45);

  const [lastReset, setLastReset] = useState(resetSignal);
  if (resetSignal !== lastReset) {
    setLastReset(resetSignal);
    setInputs([
      ['3', '1'],
      ['1', '3'],
    ]);
    setMatrix([
      [3, 1],
      [1, 3],
    ]);
    setError(null);
    setProbeAngleDeg(45);
  }

  const applyInputs = (nextInputs = inputs) => {
    const a = parseNumericInput(nextInputs[0][0]);
    const b = parseNumericInput(nextInputs[0][1]);
    const c = parseNumericInput(nextInputs[1][0]);
    const d = parseNumericInput(nextInputs[1][1]);
    const bad = [a, b, c, d].find((r) => !r.valid);
    if (bad) {
      setError(bad.error ?? 'Invalid number.');
      return;
    }
    setError(null);
    setMatrix([
      [cleanFloat(a.value), cleanFloat(b.value)],
      [cleanFloat(c.value), cleanFloat(d.value)],
    ]);
  };

  const analysis = useMemo(() => analyzeEigen2x2(matrix), [matrix]);

  // Interactive test vector u and its image A*u
  const probeVec = useMemo(() => {
    const rad = (probeAngleDeg * Math.PI) / 180;
    return {
      x: cleanFloat(Math.cos(rad)),
      y: cleanFloat(Math.sin(rad)),
      label: 'u',
    };
  }, [probeAngleDeg]);

  const transformedProbe = useMemo(
    () => multiply2x2Point(matrix, probeVec),
    [matrix, probeVec]
  );

  // Check if probe vector is aligned with an eigenvector (cross product ~ 0)
  const crossProd = Math.abs(probeVec.x * transformedProbe.y - probeVec.y * transformedProbe.x);
  const isProbeAligned = crossProd < 0.08 && Math.hypot(transformedProbe.x, transformedProbe.y) > 0.01;

  const plotData = useMemo<Data[]>(() => {
    const traces: Data[] = [];

    // Unit circle & transformed ellipse
    const thetaSteps = Array.from({ length: 73 }, (_, i) => (i * 2 * Math.PI) / 72);
    const circlePts = thetaSteps.map((t) => ({ x: Math.cos(t), y: Math.sin(t), label: '' }));
    const ellipsePts = circlePts.map((p) => multiply2x2Point(matrix, p));

    traces.push({
      x: circlePts.map((p) => p.x),
      y: circlePts.map((p) => p.y),
      mode: 'lines',
      type: 'scatter',
      name: 'Unit Circle ||u|| = 1',
      line: { color: 'rgba(148, 163, 184, 0.45)', width: 1.5, dash: 'dot' },
    });

    traces.push({
      x: ellipsePts.map((p) => p.x),
      y: ellipsePts.map((p) => p.y),
      mode: 'lines',
      type: 'scatter',
      name: 'Transformed A(Circle)',
      line: { color: 'rgba(6, 182, 212, 0.4)', width: 2 },
    });

    // Real eigenvector span lines & scaled vectors
    if (analysis.kind !== 'complex') {
      const spanColors = ['#A855F7', '#10B981'];
      analysis.eigenvectors.forEach((ev, idx) => {
        const col = spanColors[idx % spanColors.length];
        const extent = 6;
        traces.push({
          x: [-ev.x * extent, ev.x * extent],
          y: [-ev.y * extent, ev.y * extent],
          mode: 'lines',
          type: 'scatter',
          name: `Eigenspace Span v${idx + 1}`,
          line: { color: col, width: 1.5, dash: 'dash' },
        });
        traces.push({
          x: [0, ev.x],
          y: [0, ev.y],
          text: ['', `v${idx + 1}`],
          mode: 'text+lines+markers',
          type: 'scatter',
          name: `Eigenvector v${idx + 1}`,
          textposition: 'top right',
          textfont: { color: col, size: 12, family: 'IBM Plex Mono, monospace' },
          line: { color: col, width: 3 },
          marker: { color: col, size: 8 },
        });
        traces.push({
          x: [0, ev.x * ev.lambdaReal],
          y: [0, ev.y * ev.lambdaReal],
          text: ['', `Av${idx + 1} = ${formatNumber(ev.lambdaReal, 2)}v${idx + 1}`],
          mode: 'text+lines+markers',
          type: 'scatter',
          name: `A·v${idx + 1}`,
          textposition: 'bottom right',
          textfont: { color: col, size: 11, family: 'IBM Plex Mono, monospace' },
          line: { color: col, width: 2, dash: 'dot' },
          marker: { color: col, size: 6, symbol: 'diamond' },
        });
      });
    }

    // Interactive probe vector u and A*u
    traces.push({
      x: [0, probeVec.x],
      y: [0, probeVec.y],
      text: ['', `u (${formatNumber(probeVec.x, 2)}, ${formatNumber(probeVec.y, 2)})`],
      mode: 'text+lines+markers',
      type: 'scatter',
      name: 'Probe Vector u',
      textposition: 'top left',
      textfont: { color: '#F59E0B', size: 11, family: 'IBM Plex Mono, monospace' },
      line: { color: '#F59E0B', width: 3 },
      marker: { color: '#F59E0B', size: 8 },
    });

    traces.push({
      x: [0, transformedProbe.x],
      y: [0, transformedProbe.y],
      text: ['', `Au (${formatNumber(transformedProbe.x, 2)}, ${formatNumber(transformedProbe.y, 2)})`],
      mode: 'text+lines+markers',
      type: 'scatter',
      name: 'Transformed A·u',
      textposition: 'bottom left',
      textfont: { color: '#06B6D4', size: 11, family: 'IBM Plex Mono, monospace' },
      line: { color: '#06B6D4', width: 3.5 },
      marker: { color: '#06B6D4', size: 9 },
    });

    return traces;
  }, [matrix, analysis, probeVec, transformedProbe]);

  const plotLayout = useMemo<Partial<Layout>>(() => {
    const maxCoord = Math.max(
      3.5,
      Math.abs(transformedProbe.x) + 1,
      Math.abs(transformedProbe.y) + 1,
      ...analysis.eigenvectors.map((e) => Math.max(Math.abs(e.x * e.lambdaReal), Math.abs(e.y * e.lambdaReal)) + 1)
    );
    const lim = Math.min(8, Math.ceil(maxCoord));
    const gridColor = isDark ? 'rgba(148,163,184,0.14)' : 'rgba(100,116,139,0.16)';
    const zeroColor = isDark ? 'rgba(226,232,240,0.45)' : 'rgba(30,41,59,0.45)';

    return {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: isDark ? '#060A14' : '#FFFFFF',
      margin: { l: 46, r: 20, t: 24, b: 44 },
      font: { family: 'IBM Plex Mono, monospace', color: isDark ? '#CBD5E1' : '#334155', size: 11 },
      xaxis: {
        range: [-lim, lim],
        dtick: 1,
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        zerolinewidth: 2,
      },
      yaxis: {
        range: [-lim, lim],
        dtick: 1,
        scaleanchor: 'x',
        scaleratio: 1,
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        zerolinewidth: 2,
      },
      legend: {
        orientation: 'h',
        yanchor: 'bottom',
        y: 1.02,
        bgcolor: 'rgba(0,0,0,0)',
      },
    };
  }, [transformedProbe, analysis, isDark]);

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Eigenvalue &amp; Eigenvector Explorer
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Eigenvectors keep their invariant line of direction under transformation A (Av = λv), while only their magnitude or sign scales by eigenvalue λ.
        </p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Control & Analysis */}
        <div className="xl:col-span-5 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              2×2 Matrix Input &amp; Presets
            </h3>

            <div className="flex flex-wrap gap-1.5">
              {EIGEN_PRESETS.map((p) => (
                <button
                  key={p.label}
                  type="button"
                  onClick={() => {
                    setInputs(p.matrix);
                    applyInputs(p.matrix);
                  }}
                  className="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 hover:border-cyan-500 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer"
                >
                  {p.label}
                </button>
              ))}
            </div>

            <div className="flex items-center justify-center gap-3 py-2">
              <span className="text-lg font-mono font-semibold text-slate-700 dark:text-slate-200">
                A =
              </span>
              <div className="grid grid-cols-2 gap-2 p-3 rounded-xl border-x-2 border-purple-500/70 bg-slate-50 dark:bg-slate-900/70">
                {[0, 1].map((r) =>
                  [0, 1].map((c) => (
                    <input
                      key={`${r}-${c}`}
                      type="text"
                      value={inputs[r][c]}
                      aria-label={`Eigen matrix row ${r + 1} col ${c + 1}`}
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

            {error && (
              <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <button
              type="button"
              onClick={() => applyInputs()}
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-semibold text-sm cursor-pointer transition-colors"
            >
              <Compass className="w-4 h-4" />
              <span>Analyze Eigenvalues</span>
            </button>
          </div>

          {/* Algebraic Readout */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Characteristic Analysis
            </h3>

            <div className="grid grid-cols-2 gap-3 text-xs font-mono tabular-nums">
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400">Trace tr(A)</div>
                <div className="text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                  {formatNumber(analysis.trace)}
                </div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                <div className="text-slate-500 dark:text-slate-400">Determinant det(A)</div>
                <div className="text-lg font-bold text-cyan-600 dark:text-cyan-400 mt-0.5">
                  {formatNumber(analysis.determinant)}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-1.5 overflow-x-auto">
              <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
                Characteristic Polynomial: det(A − λI) = 0
              </div>
              <MathFormula tex={analysis.characteristicLatex} display />
            </div>

            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Eigenvalues &amp; Eigenvectors
              </div>
              <div className="space-y-2">
                {analysis.eigenvalues.map((ev, i) => (
                  <div
                    key={i}
                    className="p-3 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 flex flex-wrap items-center justify-between gap-3 overflow-x-auto"
                  >
                    <MathFormula tex={ev.latex} />
                    {analysis.eigenvectors[i] && (
                      <MathFormula tex={analysis.eigenvectors[i].latex} />
                    )}
                  </div>
                ))}
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {analysis.explanation}
            </p>
          </div>
        </div>

        {/* Right Vector & Invariant Line Visualizer */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-4 sm:p-5 space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label htmlFor="probe-angle" className="font-medium text-slate-700 dark:text-slate-300">
                  Rotate Test Vector u (Angle θ = <span className="font-mono text-amber-500">{probeAngleDeg}°</span>)
                </label>
                <span
                  className={`font-mono font-semibold ${
                    isProbeAligned
                      ? 'text-emerald-600 dark:text-emerald-400'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {isProbeAligned
                    ? '● Aligned with Eigenvector! (Au ∥ u)'
                    : 'Sweep angle to find invariant directions'}
                </span>
              </div>
              <input
                id="probe-angle"
                type="range"
                min={0}
                max={360}
                step={1}
                value={probeAngleDeg}
                onChange={(e) => setProbeAngleDeg(Number(e.target.value))}
                className="w-full lab-slider"
              />
            </div>

            <div className="h-[440px] sm:h-[500px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
              <PlotlyChart data={plotData} layout={plotLayout} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <MathFormula
                tex={`A u = ${matrix2x2ToLatex(matrix)} \\begin{bmatrix} ${formatNumber(probeVec.x, 2)} \\\\ ${formatNumber(probeVec.y, 2)} \\end{bmatrix} = \\begin{bmatrix} ${formatNumber(transformedProbe.x, 2)} \\\\ ${formatNumber(transformedProbe.y, 2)} \\end{bmatrix}`}
              />
              <span>Drag to pan · Scroll to zoom</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
