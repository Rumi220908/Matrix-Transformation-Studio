import { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import {
  RotateCw,
  Maximize2,
  FlipHorizontal2,
  MoveDiagonal,
  Sliders,
  Plus,
  Trash2,
  Layers,
  ArrowRightLeft,
  Play,
  AlertCircle,
} from 'lucide-react';
import type {
  Matrix2x2,
  Point2D,
  Shape2DType,
  TransformationCategory,
} from '../types/math';
import {
  buildTransformationSteps,
  cleanFloat,
  det2x2,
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
  trace2x2,
} from '../math/linearAlgebra';
import { PlotlyChart } from './PlotlyChart';
import { MathFormula } from './MathFormula';

interface TransformationStudio2DProps {
  isDark: boolean;
  resetSignal: number;
}

type StudioTab = 'single' | 'composition';

type PresetOpId =
  | 'rot-ccw-90'
  | 'rot-cw-90'
  | 'rot-45'
  | 'scale-2'
  | 'scale-half'
  | 'reflect-x'
  | 'reflect-y'
  | 'shear-x';

function getNamedMatrix(id: PresetOpId): { label: string; matrix: Matrix2x2 } {
  switch (id) {
    case 'rot-ccw-90':
      return { label: 'Rotate 90° CCW', matrix: rotationMatrix2D(90, 'ccw') };
    case 'rot-cw-90':
      return { label: 'Rotate 90° CW', matrix: rotationMatrix2D(90, 'cw') };
    case 'rot-45':
      return { label: 'Rotate 45° CCW', matrix: rotationMatrix2D(45, 'ccw') };
    case 'scale-2':
      return { label: 'Scale 2× Uniform', matrix: scalingMatrix2D(2, 2) };
    case 'scale-half':
      return { label: 'Scale 0.5× Uniform', matrix: scalingMatrix2D(0.5, 0.5) };
    case 'reflect-x':
      return { label: 'Reflect X-axis', matrix: reflectionMatrix2D('x') };
    case 'reflect-y':
      return { label: 'Reflect Y-axis', matrix: reflectionMatrix2D('y') };
    case 'shear-x':
      return { label: 'Horizontal Shear (k=1)', matrix: shearingMatrix2D(1, 0) };
  }
}

export function TransformationStudio2D({ isDark, resetSignal }: TransformationStudio2DProps) {
  const [studioTab, setStudioTab] = useState<StudioTab>('single');

  // Shape selection
  const [shapeType, setShapeType] = useState<Shape2DType>('square');
  const [customVertices, setCustomVertices] = useState<Point2D[]>(() =>
    getPresetShape2D('custom')
  );

  // Matrix inputs (string-backed so users can edit freely and see clear validation)
  const [matrixInputs, setMatrixInputs] = useState<[[string, string], [string, string]]>([
    ['1', '0'],
    ['0', '1'],
  ]);
  const [appliedMatrix, setAppliedMatrix] = useState<Matrix2x2>([
    [1, 0],
    [0, 1],
  ]);
  const [matrixError, setMatrixError] = useState<string | null>(null);

  // Category & real-time sliders
  const [category, setCategory] = useState<TransformationCategory>('rotation');
  const [rotAngle, setRotAngle] = useState(45);
  const [rotDir, setRotDir] = useState<'ccw' | 'cw'>('ccw');
  const [uniformScale, setUniformScale] = useState(false);
  const [scaleX, setScaleX] = useState(1.5);
  const [scaleY, setScaleY] = useState(1.5);
  const [reflectAxis, setReflectAxis] = useState<'x' | 'y' | 'origin' | 'y=x'>('x');
  const [shearX, setShearX] = useState(0.8);
  const [shearY, setShearY] = useState(0);
  const [showBasisVectors, setShowBasisVectors] = useState(true);
  const [showTransformedGrid, setShowTransformedGrid] = useState(true);

  // Composition state
  const [firstOp, setFirstOp] = useState<PresetOpId>('rot-ccw-90');
  const [secondOp, setSecondOp] = useState<PresetOpId>('shear-x');
  const [customT1, setCustomT1] = useState<Matrix2x2>(rotationMatrix2D(90, 'ccw'));
  const [customT2, setCustomT2] = useState<Matrix2x2>(shearingMatrix2D(1, 0));
  const [useCustomComp, setUseCustomComp] = useState(false);
  const [showReversedOrder, setShowReversedOrder] = useState(true);

  // Sync reset signal from top bar
  const [lastReset, setLastReset] = useState(resetSignal);
  if (resetSignal !== lastReset) {
    setLastReset(resetSignal);
    setShapeType('square');
    setMatrixInputs([
      ['1', '0'],
      ['0', '1'],
    ]);
    setAppliedMatrix([
      [1, 0],
      [0, 1],
    ]);
    setMatrixError(null);
    setRotAngle(45);
    setRotDir('ccw');
    setScaleX(1.5);
    setScaleY(1.5);
    setShearX(0.8);
    setShearY(0);
    setFirstOp('rot-ccw-90');
    setSecondOp('shear-x');
    setCustomT1(rotationMatrix2D(90, 'ccw'));
    setCustomT2(shearingMatrix2D(1, 0));
    setUseCustomComp(false);
  }

  const syncMatrixFromPreset = (m: Matrix2x2) => {
    setAppliedMatrix(m);
    setMatrixInputs([
      [formatNumber(m[0][0], 4), formatNumber(m[0][1], 4)],
      [formatNumber(m[1][0], 4), formatNumber(m[1][1], 4)],
    ]);
    setMatrixError(null);
  };

  const handleCategoryChange = (cat: TransformationCategory) => {
    setCategory(cat);
    if (cat === 'rotation') {
      syncMatrixFromPreset(rotationMatrix2D(rotAngle, rotDir));
    } else if (cat === 'scaling') {
      syncMatrixFromPreset(scalingMatrix2D(scaleX, uniformScale ? scaleX : scaleY));
    } else if (cat === 'reflection') {
      syncMatrixFromPreset(reflectionMatrix2D(reflectAxis));
    } else if (cat === 'shearing') {
      syncMatrixFromPreset(shearingMatrix2D(shearX, shearY));
    }
  };

  const handleApplyManualMatrix = () => {
    const a = parseNumericInput(matrixInputs[0][0]);
    const b = parseNumericInput(matrixInputs[0][1]);
    const c = parseNumericInput(matrixInputs[1][0]);
    const d = parseNumericInput(matrixInputs[1][1]);

    const firstInvalid = [a, b, c, d].find((r) => !r.valid);
    if (firstInvalid) {
      setMatrixError(firstInvalid.error ?? 'Invalid matrix entry.');
      return;
    }

    setMatrixError(null);
    setCategory('custom');
    setAppliedMatrix([
      [cleanFloat(a.value), cleanFloat(b.value)],
      [cleanFloat(c.value), cleanFloat(d.value)],
    ]);
  };

  const activeShapePoints = useMemo(() => {
    if (shapeType === 'custom') return customVertices;
    return getPresetShape2D(shapeType);
  }, [shapeType, customVertices]);

  // Composition matrices
  const compT1 = useCustomComp ? customT1 : getNamedMatrix(firstOp).matrix;
  const compT2 = useCustomComp ? customT2 : getNamedMatrix(secondOp).matrix;
  const compLabel1 = useCustomComp ? 'Custom T₁' : getNamedMatrix(firstOp).label;
  const compLabel2 = useCustomComp ? 'Custom T₂' : getNamedMatrix(secondOp).label;
  // Applying T1 first, then T2 gives A = T2 * T1
  const combinedT2T1 = useMemo(() => multiply2x2(compT2, compT1), [compT1, compT2]);
  const combinedT1T2 = useMemo(() => multiply2x2(compT1, compT2), [compT1, compT2]);
  const isCommutative = useMemo(
    () => matricesEqual2x2(combinedT2T1, combinedT1T2),
    [combinedT2T1, combinedT1T2]
  );

  // Single mode transformed vertices & calculation steps
  const transformedPoints = useMemo(
    () => activeShapePoints.map((p) => multiply2x2Point(appliedMatrix, p)),
    [activeShapePoints, appliedMatrix]
  );

  const calculationSteps = useMemo(
    () => buildTransformationSteps(appliedMatrix, activeShapePoints),
    [appliedMatrix, activeShapePoints]
  );

  // Composition mode points
  const compStep1Points = useMemo(
    () => activeShapePoints.map((p) => multiply2x2Point(compT1, p)),
    [activeShapePoints, compT1]
  );
  const compFinalPoints = useMemo(
    () => activeShapePoints.map((p) => multiply2x2Point(combinedT2T1, p)),
    [activeShapePoints, combinedT2T1]
  );
  const compReversedPoints = useMemo(
    () => activeShapePoints.map((p) => multiply2x2Point(combinedT1T2, p)),
    [activeShapePoints, combinedT1T2]
  );

  // Build Plotly 2D Data
  const plotData = useMemo<Data[]>(() => {
    const traces: Data[] = [];
    const activeM = studioTab === 'single' ? appliedMatrix : combinedT2T1;

    // Optional transformed coordinate grid lines in subtle cyan/purple
    if (showTransformedGrid) {
      const gridXs: Array<number | null> = [];
      const gridYs: Array<number | null> = [];
      for (let k = -5; k <= 5; k++) {
        const p1 = multiply2x2Point(activeM, { x: k, y: -5, label: '' });
        const p2 = multiply2x2Point(activeM, { x: k, y: 5, label: '' });
        gridXs.push(p1.x, p2.x, null);
        gridYs.push(p1.y, p2.y, null);

        const q1 = multiply2x2Point(activeM, { x: -5, y: k, label: '' });
        const q2 = multiply2x2Point(activeM, { x: 5, y: k, label: '' });
        gridXs.push(q1.x, q2.x, null);
        gridYs.push(q1.y, q2.y, null);
      }
      traces.push({
        x: gridXs,
        y: gridYs,
        mode: 'lines',
        type: 'scatter',
        name: 'Transformed Grid',
        line: {
          color: isDark ? 'rgba(6, 182, 212, 0.16)' : 'rgba(8, 145, 178, 0.18)',
          width: 1,
        },
        hoverinfo: 'skip',
      });
    }

    const pushShapeTrace = (
      pts: Point2D[],
      name: string,
      color: string,
      fillColor: string,
      dash: 'solid' | 'dash' | 'dot'
    ) => {
      if (pts.length === 0) return;
      const isPolygon = pts.length >= 3;
      const closed = isPolygon ? [...pts, pts[0]] : pts;
      traces.push({
        x: closed.map((p) => p.x),
        y: closed.map((p) => p.y),
        text: closed.map((p) => `${p.label} (${formatNumber(p.x)}, ${formatNumber(p.y)})`),
        mode: pts.length === 1 ? 'text+markers' : 'text+lines+markers',
        type: 'scatter',
        name,
        textposition: 'top center',
        textfont: {
          color,
          size: 11,
          family: 'IBM Plex Mono, monospace',
        },
        line: {
          color,
          width: dash === 'solid' ? 3 : 2,
          dash,
        },
        marker: {
          color,
          size: pts.length === 1 ? 11 : 7,
        },
        fill: isPolygon ? 'toself' : 'none',
        fillcolor: fillColor,
        hovertemplate: '%{text}<extra>' + name + '</extra>',
      });
    };

    // Original shape
    pushShapeTrace(
      activeShapePoints,
      'Original Shape',
      '#F59E0B',
      'rgba(245, 158, 11, 0.12)',
      'dash'
    );

    if (studioTab === 'single') {
      pushShapeTrace(
        transformedPoints,
        'Transformed Shape',
        '#06B6D4',
        'rgba(6, 182, 212, 0.22)',
        'solid'
      );
    } else {
      pushShapeTrace(
        compStep1Points,
        `Step 1 (${compLabel1})`,
        '#A855F7',
        'rgba(168, 85, 247, 0.10)',
        'dot'
      );
      pushShapeTrace(
        compFinalPoints,
        `Combined T₂ × T₁`,
        '#06B6D4',
        'rgba(6, 182, 212, 0.22)',
        'solid'
      );
      if (showReversedOrder) {
        pushShapeTrace(
          compReversedPoints,
          `Reversed T₁ × T₂`,
          '#F43F5E',
          'rgba(244, 63, 94, 0.10)',
          'dash'
        );
      }
    }

    // Basis vectors i-hat & j-hat
    if (showBasisVectors) {
      const iHat = multiply2x2Point(activeM, { x: 1, y: 0, label: 'î' });
      const jHat = multiply2x2Point(activeM, { x: 0, y: 1, label: 'ĵ' });
      traces.push({
        x: [0, iHat.x],
        y: [0, iHat.y],
        text: ['', `î' (${formatNumber(iHat.x)}, ${formatNumber(iHat.y)})`],
        mode: 'text+lines+markers',
        type: 'scatter',
        name: "Basis î'",
        textposition: 'bottom right',
        textfont: { color: '#10B981', size: 11, family: 'IBM Plex Mono, monospace' },
        line: { color: '#10B981', width: 2.5 },
        marker: { color: '#10B981', size: 7 },
      });
      traces.push({
        x: [0, jHat.x],
        y: [0, jHat.y],
        text: ['', `ĵ' (${formatNumber(jHat.x)}, ${formatNumber(jHat.y)})`],
        mode: 'text+lines+markers',
        type: 'scatter',
        name: "Basis ĵ'",
        textposition: 'top left',
        textfont: { color: '#A855F7', size: 11, family: 'IBM Plex Mono, monospace' },
        line: { color: '#A855F7', width: 2.5 },
        marker: { color: '#A855F7', size: 7 },
      });
    }

    return traces;
  }, [
    studioTab,
    appliedMatrix,
    combinedT2T1,
    showTransformedGrid,
    isDark,
    activeShapePoints,
    transformedPoints,
    compStep1Points,
    compFinalPoints,
    compReversedPoints,
    compLabel1,
    showReversedOrder,
    showBasisVectors,
  ]);

  const plotLayout = useMemo<Partial<Layout>>(() => {
    const allPoints = [
      ...activeShapePoints,
      ...(studioTab === 'single' ? transformedPoints : [...compStep1Points, ...compFinalPoints, ...(showReversedOrder ? compReversedPoints : [])]),
      { x: 0, y: 0, label: '' },
      { x: 3, y: 3, label: '' },
      { x: -3, y: -3, label: '' },
    ];
    const xs = allPoints.map((p) => p.x);
    const ys = allPoints.map((p) => p.y);
    const minX = Math.min(-4, Math.floor(Math.min(...xs)) - 1);
    const maxX = Math.max(4, Math.ceil(Math.max(...xs)) + 1);
    const minY = Math.min(-4, Math.floor(Math.min(...ys)) - 1);
    const maxY = Math.max(4, Math.ceil(Math.max(...ys)) + 1);

    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(100, 116, 139, 0.16)';
    const zeroColor = isDark ? 'rgba(226, 232, 240, 0.45)' : 'rgba(30, 41, 59, 0.45)';
    const fontColor = isDark ? '#CBD5E1' : '#334155';

    return {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: isDark ? '#060A14' : '#FFFFFF',
      margin: { l: 48, r: 20, t: 24, b: 44 },
      font: { family: 'IBM Plex Mono, monospace', color: fontColor, size: 11 },
      xaxis: {
        title: { text: 'X axis' },
        range: [minX, maxX],
        dtick: 1,
        gridcolor: gridColor,
        zerolinecolor: zeroColor,
        zerolinewidth: 2,
      },
      yaxis: {
        title: { text: 'Y axis' },
        range: [minY, maxY],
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
        xanchor: 'left',
        x: 0,
        bgcolor: 'rgba(0,0,0,0)',
      },
    };
  }, [
    activeShapePoints,
    studioTab,
    transformedPoints,
    compStep1Points,
    compFinalPoints,
    compReversedPoints,
    showReversedOrder,
    isDark,
  ]);

  const activeDet = det2x2(studioTab === 'single' ? appliedMatrix : combinedT2T1);
  const activeTrace = trace2x2(studioTab === 'single' ? appliedMatrix : combinedT2T1);

  return (
    <div className="space-y-6 pb-8">
      {/* Studio Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            2D Matrix Transformation Studio
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Manipulate linear transformations in real time and verify every coordinate multiplication step.
          </p>
        </div>

        <div className="inline-flex items-center p-1 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424]">
          <button
            type="button"
            onClick={() => setStudioTab('single')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              studioTab === 'single'
                ? 'bg-cyan-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Sliders className="w-4 h-4" />
            <span>Single Transformation</span>
          </button>
          <button
            type="button"
            onClick={() => setStudioTab('composition')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              studioTab === 'composition'
                ? 'bg-purple-600 text-white'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            <Layers className="w-4 h-4" />
            <span>Transformation Composition</span>
          </button>
        </div>
      </div>

      {/* Main Split Workspace: Left Controls + Right Plotly Viewport */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-5 space-y-5">
          {/* Shape Selector */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
            <div className="flex items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                1. Geometric Object
              </h3>
              <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {activeShapePoints.length} {activeShapePoints.length === 1 ? 'vertex' : 'vertices'}
              </span>
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {(
                [
                  { id: 'point', label: 'Point' },
                  { id: 'line', label: 'Line' },
                  { id: 'triangle', label: 'Triangle' },
                  { id: 'square', label: 'Square' },
                  { id: 'rectangle', label: 'Rectangle' },
                  { id: 'pentagon', label: 'Pentagon' },
                  { id: 'custom', label: 'Custom' },
                ] as const
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setShapeType(item.id)}
                  className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                    shapeType === item.id
                      ? 'bg-cyan-600/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Custom Polygon Vertex Editor */}
            {shapeType === 'custom' && (
              <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                    Custom Polygon Coordinates
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setCustomVertices((prev) => [
                        ...prev,
                        { x: 1, y: 1, label: `V${prev.length + 1}` },
                      ])
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium bg-cyan-600 hover:bg-cyan-500 text-white cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Vertex</span>
                  </button>
                </div>
                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {customVertices.map((pt, idx) => (
                    <div key={pt.label + idx} className="flex items-center gap-2">
                      <span className="w-8 text-xs font-mono text-amber-600 dark:text-amber-400">
                        {pt.label}
                      </span>
                      <input
                        type="number"
                        step="0.5"
                        value={pt.x}
                        aria-label={`${pt.label} x`}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setCustomVertices((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, x: Number.isFinite(v) ? v : 0 } : p
                            )
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                      />
                      <input
                        type="number"
                        step="0.5"
                        value={pt.y}
                        aria-label={`${pt.label} y`}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setCustomVertices((prev) =>
                            prev.map((p, i) =>
                              i === idx ? { ...p, y: Number.isFinite(v) ? v : 0 } : p
                            )
                          );
                        }}
                        className="w-full px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-mono text-slate-900 dark:text-white"
                      />
                      {customVertices.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            setCustomVertices((prev) =>
                              prev
                                .filter((_, i) => i !== idx)
                                .map((p, i) => ({ ...p, label: `V${i + 1}` }))
                            )
                          }
                          aria-label={`Remove ${pt.label}`}
                          className="p-1.5 rounded-md text-slate-400 hover:text-rose-500 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {studioTab === 'single' ? (
            <>
              {/* Transformation Preset Tabs & Real-time Sliders */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  2. Transformation Operation
                </h3>

                <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5">
                  {(
                    [
                      { id: 'rotation', label: 'Rotate', icon: RotateCw },
                      { id: 'scaling', label: 'Scale', icon: Maximize2 },
                      { id: 'reflection', label: 'Reflect', icon: FlipHorizontal2 },
                      { id: 'shearing', label: 'Shear', icon: MoveDiagonal },
                      { id: 'custom', label: 'Custom', icon: Sliders },
                    ] as const
                  ).map((tab) => {
                    const Icon = tab.icon;
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        onClick={() => handleCategoryChange(tab.id)}
                        className={`flex flex-col items-center justify-center gap-1 py-2 px-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                          category === tab.id
                            ? 'bg-cyan-600 text-white border-cyan-600'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span className="whitespace-nowrap">{tab.label}</span>
                      </button>
                    );
                  })}
                </div>

                {/* Category Specific Real-Time Controls */}
                {category === 'rotation' && (
                  <div className="space-y-4 pt-2">
                    <div className="flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-slate-600 dark:text-slate-300">
                        Direction
                      </span>
                      <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 p-0.5 bg-slate-50 dark:bg-slate-900">
                        <button
                          type="button"
                          onClick={() => {
                            setRotDir('ccw');
                            syncMatrixFromPreset(rotationMatrix2D(rotAngle, 'ccw'));
                          }}
                          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                            rotDir === 'ccw'
                              ? 'bg-cyan-600 text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Anticlockwise
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setRotDir('cw');
                            syncMatrixFromPreset(rotationMatrix2D(rotAngle, 'cw'));
                          }}
                          className={`px-3 py-1 rounded-md text-xs font-medium cursor-pointer ${
                            rotDir === 'cw'
                              ? 'bg-cyan-600 text-white'
                              : 'text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          Clockwise
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="rot-angle-slider" className="text-slate-600 dark:text-slate-300">
                          Rotation Angle (θ)
                        </label>
                        <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                          {rotAngle}° ({rotDir.toUpperCase()})
                        </span>
                      </div>
                      <input
                        id="rot-angle-slider"
                        type="range"
                        min={0}
                        max={360}
                        step={1}
                        value={rotAngle}
                        onChange={(e) => {
                          const deg = Number(e.target.value);
                          setRotAngle(deg);
                          syncMatrixFromPreset(rotationMatrix2D(deg, rotDir));
                        }}
                        className="w-full lab-slider"
                      />
                      <div className="flex flex-wrap gap-1.5 pt-1">
                        {[30, 45, 60, 90, 180, 270].map((deg) => (
                          <button
                            key={deg}
                            type="button"
                            onClick={() => {
                              setRotAngle(deg);
                              syncMatrixFromPreset(rotationMatrix2D(deg, rotDir));
                            }}
                            className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
                          >
                            {deg}°
                          </button>
                        ))}
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
                      <MathFormula
                        tex={
                          rotDir === 'ccw'
                            ? `R(${rotAngle}^\\circ) = \\begin{bmatrix} \\cos ${rotAngle}^\\circ & -\\sin ${rotAngle}^\\circ \\\\ \\sin ${rotAngle}^\\circ & \\cos ${rotAngle}^\\circ \\end{bmatrix}`
                            : `R_{\\text{cw}}(${rotAngle}^\\circ) = \\begin{bmatrix} \\cos ${rotAngle}^\\circ & \\sin ${rotAngle}^\\circ \\\\ -\\sin ${rotAngle}^\\circ & \\cos ${rotAngle}^\\circ \\end{bmatrix}`
                        }
                      />
                    </div>
                  </div>
                )}

                {category === 'scaling' && (
                  <div className="space-y-4 pt-2">
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={uniformScale}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setUniformScale(checked);
                          if (checked) {
                            setScaleY(scaleX);
                            syncMatrixFromPreset(scalingMatrix2D(scaleX, scaleX));
                          }
                        }}
                        className="rounded border-slate-400 text-cyan-600"
                      />
                      <span>Uniform Scaling (sx = sy)</span>
                    </label>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="sx-slider" className="text-slate-600 dark:text-slate-300">
                          X-axis Scale Factor (sx)
                        </label>
                        <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                          {formatNumber(scaleX, 2)}×
                        </span>
                      </div>
                      <input
                        id="sx-slider"
                        type="range"
                        min={-3}
                        max={3}
                        step={0.1}
                        value={scaleX}
                        onChange={(e) => {
                          const sx = Number(e.target.value);
                          setScaleX(sx);
                          const nextSy = uniformScale ? sx : scaleY;
                          if (uniformScale) setScaleY(sx);
                          syncMatrixFromPreset(scalingMatrix2D(sx, nextSy));
                        }}
                        className="w-full lab-slider"
                      />
                    </div>

                    {!uniformScale && (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between text-xs">
                          <label htmlFor="sy-slider" className="text-slate-600 dark:text-slate-300">
                            Y-axis Scale Factor (sy)
                          </label>
                          <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                            {formatNumber(scaleY, 2)}×
                          </span>
                        </div>
                        <input
                          id="sy-slider"
                          type="range"
                          min={-3}
                          max={3}
                          step={0.1}
                          value={scaleY}
                          onChange={(e) => {
                            const sy = Number(e.target.value);
                            setScaleY(sy);
                            syncMatrixFromPreset(scalingMatrix2D(scaleX, sy));
                          }}
                          className="w-full lab-slider"
                        />
                      </div>
                    )}

                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { label: '0.5× Reduction', sx: 0.5, sy: 0.5 },
                        { label: '2× Enlargement', sx: 2, sy: 2 },
                        { label: 'Stretch X (2, 1)', sx: 2, sy: 1 },
                        { label: 'Stretch Y (1, 2)', sx: 1, sy: 2 },
                      ].map((p) => (
                        <button
                          key={p.label}
                          type="button"
                          onClick={() => {
                            setUniformScale(p.sx === p.sy);
                            setScaleX(p.sx);
                            setScaleY(p.sy);
                            syncMatrixFromPreset(scalingMatrix2D(p.sx, p.sy));
                          }}
                          className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 text-xs font-mono text-slate-700 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {category === 'reflection' && (
                  <div className="grid grid-cols-2 gap-2 pt-2">
                    {(
                      [
                        { id: 'x', label: 'Across X-axis' },
                        { id: 'y', label: 'Across Y-axis' },
                        { id: 'origin', label: 'Across Origin' },
                        { id: 'y=x', label: 'Across Line y = x' },
                      ] as const
                    ).map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => {
                          setReflectAxis(opt.id);
                          syncMatrixFromPreset(reflectionMatrix2D(opt.id));
                        }}
                        className={`px-3 py-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors ${
                          reflectAxis === opt.id
                            ? 'bg-cyan-600/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                            : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                )}

                {category === 'shearing' && (
                  <div className="space-y-4 pt-2">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="kx-slider" className="text-slate-600 dark:text-slate-300">
                          Horizontal Shear (kx)
                        </label>
                        <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                          {formatNumber(shearX, 2)}
                        </span>
                      </div>
                      <input
                        id="kx-slider"
                        type="range"
                        min={-2.5}
                        max={2.5}
                        step={0.1}
                        value={shearX}
                        onChange={(e) => {
                          const kx = Number(e.target.value);
                          setShearX(kx);
                          syncMatrixFromPreset(shearingMatrix2D(kx, shearY));
                        }}
                        className="w-full lab-slider"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <label htmlFor="ky-slider" className="text-slate-600 dark:text-slate-300">
                          Vertical Shear (ky)
                        </label>
                        <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                          {formatNumber(shearY, 2)}
                        </span>
                      </div>
                      <input
                        id="ky-slider"
                        type="range"
                        min={-2.5}
                        max={2.5}
                        step={0.1}
                        value={shearY}
                        onChange={(e) => {
                          const ky = Number(e.target.value);
                          setShearY(ky);
                          syncMatrixFromPreset(shearingMatrix2D(shearX, ky));
                        }}
                        className="w-full lab-slider"
                      />
                    </div>
                  </div>
                )}

                {category === 'custom' && (
                  <p className="text-xs text-slate-600 dark:text-slate-400 pt-1">
                    Edit any entry [a, b, c, d] in the 2×2 Transformation Matrix below and click
                    <span className="font-semibold text-cyan-600 dark:text-cyan-400"> Transform</span>.
                  </p>
                )}
              </div>

              {/* Editable 2x2 Matrix Input & TRANSFORM Button */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                    3. 2×2 Transformation Matrix A
                  </h3>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    Supports decimals &amp; fractions (e.g. 1/2)
                  </span>
                </div>

                <div className="flex items-center justify-center gap-3 py-2">
                  <span className="text-lg font-mono font-semibold text-slate-700 dark:text-slate-200">
                    A =
                  </span>
                  <div className="grid grid-cols-2 gap-2.5 p-3 rounded-xl border-x-2 border-cyan-500/70 bg-slate-50 dark:bg-slate-900/70">
                    {(
                      [
                        [0, 0, 'a'],
                        [0, 1, 'b'],
                        [1, 0, 'c'],
                        [1, 1, 'd'],
                      ] as const
                    ).map(([r, c, lbl]) => (
                      <div key={lbl} className="relative">
                        <span className="absolute left-2 top-1 text-[10px] font-mono text-slate-400">
                          {lbl}
                        </span>
                        <input
                          type="text"
                          value={matrixInputs[r][c]}
                          aria-label={`Matrix entry ${lbl}`}
                          onChange={(e) => {
                            const val = e.target.value;
                            setMatrixInputs((prev) => {
                              const next: [[string, string], [string, string]] = [
                                [prev[0][0], prev[0][1]],
                                [prev[1][0], prev[1][1]],
                              ];
                              next[r][c] = val;
                              return next;
                            });
                          }}
                          className="w-24 pt-4 pb-1.5 px-2.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] text-center font-mono text-sm font-semibold text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {matrixError && (
                  <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-500/10 border border-rose-500/30 text-xs text-rose-600 dark:text-rose-400">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{matrixError}</span>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleApplyManualMatrix}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition-colors cursor-pointer"
                >
                  <Play className="w-4 h-4" />
                  <span>TRANSFORM</span>
                </button>
              </div>
            </>
          ) : (
            /* Transformation Composition Panel */
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-5">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                  2. Sequential Composition (A = T₂ × T₁)
                </h3>
                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={useCustomComp}
                    onChange={(e) => setUseCustomComp(e.target.checked)}
                    className="rounded"
                  />
                  <span>Custom Matrices</span>
                </label>
              </div>

              {!useCustomComp ? (
                <div className="space-y-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-purple-600 dark:text-purple-400">
                      First Transformation (T₁ — applied first)
                    </label>
                    <select
                      value={firstOp}
                      onChange={(e) => setFirstOp(e.target.value as PresetOpId)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="rot-ccw-90">Rotation 90° Anticlockwise</option>
                      <option value="rot-cw-90">Rotation 90° Clockwise</option>
                      <option value="rot-45">Rotation 45° Anticlockwise</option>
                      <option value="scale-2">Uniform Scaling 2×</option>
                      <option value="scale-half">Uniform Scaling 0.5×</option>
                      <option value="reflect-x">Reflection across X-axis</option>
                      <option value="reflect-y">Reflection across Y-axis</option>
                      <option value="shear-x">Horizontal Shearing (k = 1)</option>
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-cyan-600 dark:text-cyan-400">
                      Second Transformation (T₂ — applied second)
                    </label>
                    <select
                      value={secondOp}
                      onChange={(e) => setSecondOp(e.target.value as PresetOpId)}
                      className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-sm text-slate-900 dark:text-white"
                    >
                      <option value="shear-x">Horizontal Shearing (k = 1)</option>
                      <option value="rot-ccw-90">Rotation 90° Anticlockwise</option>
                      <option value="rot-cw-90">Rotation 90° Clockwise</option>
                      <option value="rot-45">Rotation 45° Anticlockwise</option>
                      <option value="scale-2">Uniform Scaling 2×</option>
                      <option value="scale-half">Uniform Scaling 0.5×</option>
                      <option value="reflect-x">Reflection across X-axis</option>
                      <option value="reflect-y">Reflection across Y-axis</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      const prevFirst = firstOp;
                      setFirstOp(secondOp);
                      setSecondOp(prevFirst);
                    }}
                    className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-purple-500 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
                  >
                    <ArrowRightLeft className="w-3.5 h-3.5" />
                    <span>Swap Order (T₁ ↔ T₂)</span>
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { title: 'Matrix T₁ (First)', state: customT1, setter: setCustomT1 },
                    { title: 'Matrix T₂ (Second)', state: customT2, setter: setCustomT2 },
                  ].map((box) => (
                    <div key={box.title} className="space-y-2">
                      <div className="text-xs font-medium text-slate-700 dark:text-slate-300">
                        {box.title}
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        {[0, 1].map((r) =>
                          [0, 1].map((c) => (
                            <input
                              key={`${r}-${c}`}
                              type="number"
                              step="0.5"
                              value={box.state[r][c]}
                              onChange={(e) => {
                                const v = Number(e.target.value);
                                box.setter((prev) => {
                                  const next: Matrix2x2 = [
                                    [prev[0][0], prev[0][1]],
                                    [prev[1][0], prev[1][1]],
                                  ];
                                  next[r][c] = Number.isFinite(v) ? v : 0;
                                  return next;
                                });
                              }}
                              className="w-full px-2 py-1.5 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-center font-mono text-xs text-slate-900 dark:text-white"
                            />
                          ))
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer pt-1">
                <input
                  type="checkbox"
                  checked={showReversedOrder}
                  onChange={(e) => setShowReversedOrder(e.target.checked)}
                  className="rounded"
                />
                <span>Overlay reversed order (T₁ × T₂) in coral dashed line</span>
              </label>

              {/* Non-Commutativity Proof Box */}
              <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2.5 text-xs">
                <div className="font-semibold text-slate-900 dark:text-white">
                  {isCommutative
                    ? 'Special Case: These two matrices commute (T₂ × T₁ = T₁ × T₂)'
                    : 'Non-Commutativity Demonstrated: T₂ × T₁ ≠ T₁ × T₂'}
                </div>
                <div className="overflow-x-auto space-y-2">
                  <div>
                    <span className="text-cyan-600 dark:text-cyan-400 font-medium">
                      T₂ × T₁ (T₁ first, then T₂):
                    </span>
                    <div className="mt-1">
                      <MathFormula
                        tex={`${matrix2x2ToLatex(compT2)} ${matrix2x2ToLatex(compT1)} = ${matrix2x2ToLatex(combinedT2T1)}`}
                      />
                    </div>
                  </div>
                  <div>
                    <span className="text-rose-600 dark:text-rose-400 font-medium">
                      T₁ × T₂ (T₂ first, then T₁):
                    </span>
                    <div className="mt-1">
                      <MathFormula
                        tex={`${matrix2x2ToLatex(compT1)} ${matrix2x2ToLatex(compT2)} = ${matrix2x2ToLatex(combinedT1T2)}`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Right Interactive Coordinate Stage */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-4 sm:p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showBasisVectors}
                    onChange={(e) => setShowBasisVectors(e.target.checked)}
                    className="rounded"
                  />
                  <span>Show Basis Vectors (î&apos;, ĵ&apos;)</span>
                </label>
                <label className="flex items-center gap-1.5 text-slate-700 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showTransformedGrid}
                    onChange={(e) => setShowTransformedGrid(e.target.checked)}
                    className="rounded"
                  />
                  <span>Show Transformed Grid</span>
                </label>
              </div>

              <div className="flex items-center gap-4 text-xs font-mono tabular-nums">
                <span className="text-slate-600 dark:text-slate-400">
                  det(A) ={' '}
                  <strong className="text-cyan-600 dark:text-cyan-400">
                    {formatNumber(activeDet)}
                  </strong>
                </span>
                <span className="text-slate-600 dark:text-slate-400">
                  tr(A) ={' '}
                  <strong className="text-purple-600 dark:text-purple-400">
                    {formatNumber(activeTrace)}
                  </strong>
                </span>
              </div>
            </div>

            <div className="h-[400px] sm:h-[480px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
              <PlotlyChart data={plotData} layout={plotLayout} />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Area scaling factor: |det(A)| = {formatNumber(Math.abs(activeDet))}×
                {activeDet < 0 ? ' (Orientation reversed)' : activeDet === 0 ? ' (Space collapsed to lower dimension)' : ' (Orientation preserved)'}
              </span>
              <span className="font-mono">Scroll to zoom · Drag to pan</span>
            </div>
          </div>

          {/* Step-by-Step Vertex Calculation */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Step-by-Step Matrix Multiplication
              </h3>
              <div className="text-xs overflow-x-auto">
                <MathFormula
                  tex={`\\begin{bmatrix} x' \\\\ y' \\end{bmatrix} = ${matrix2x2ToLatex(
                    studioTab === 'single' ? appliedMatrix : combinedT2T1
                  )} \\begin{bmatrix} x \\\\ y \\end{bmatrix}`}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {(studioTab === 'single'
                ? calculationSteps
                : buildTransformationSteps(combinedT2T1, activeShapePoints)
              ).map((step) => (
                <div
                  key={step.label}
                  className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50 space-y-1.5 text-xs font-mono"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-amber-600 dark:text-amber-400">
                      {step.label}({formatNumber(step.original.x)}, {formatNumber(step.original.y)})
                    </span>
                    <span className="font-semibold text-cyan-600 dark:text-cyan-400">
                      → {step.transformed.label}({formatNumber(step.transformed.x)}, {formatNumber(step.transformed.y)})
                    </span>
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    x&apos; = {step.xFormula}
                  </div>
                  <div className="text-slate-600 dark:text-slate-300">
                    y&apos; = {step.yFormula}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
