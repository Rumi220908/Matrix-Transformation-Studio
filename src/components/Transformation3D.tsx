import { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import { RotateCcw } from 'lucide-react';
import type { Matrix3x3, Matrix4x4, Point3D } from '../types/math';
import {
  buildHomogeneous3DMatrix,
  formatNumber,
  generalMatrixToLatex,
  getUnitCube3D,
  transformPoint3D,
} from '../math/linearAlgebra';
import { PlotlyChart } from './PlotlyChart';
import { MathFormula } from './MathFormula';

interface Transformation3DProps {
  isDark: boolean;
  resetSignal: number;
}

function buildWireframeTrace(
  vertices: Point3D[],
  edges: Array<[number, number]>,
  name: string,
  color: string,
  width: number,
  dash: 'solid' | 'dash' = 'solid'
): Data {
  const x: Array<number | null> = [];
  const y: Array<number | null> = [];
  const z: Array<number | null> = [];

  for (const [i, j] of edges) {
    x.push(vertices[i].x, vertices[j].x, null);
    y.push(vertices[i].y, vertices[j].y, null);
    z.push(vertices[i].z, vertices[j].z, null);
  }

  return {
    type: 'scatter3d',
    mode: 'lines',
    name,
    x,
    y,
    z,
    line: {
      color,
      width,
      dash,
    },
    hoverinfo: 'skip',
  };
}

function buildCubeMeshTrace(vertices: Point3D[], name: string, color: string): Data {
  // 12 triangles forming the 6 faces of the cube
  const i = new Int32Array([0, 0, 4, 4, 0, 0, 1, 1, 2, 2, 3, 3]);
  const j = new Int32Array([1, 2, 5, 6, 1, 5, 2, 6, 3, 7, 0, 4]);
  const k = new Int32Array([2, 3, 6, 7, 5, 4, 6, 5, 7, 6, 4, 7]);

  return {
    type: 'mesh3d',
    name,
    x: vertices.map((v) => v.x),
    y: vertices.map((v) => v.y),
    z: vertices.map((v) => v.z),
    i,
    j,
    k,
    color,
    opacity: 0.22,
    flatshading: true,
    showscale: false,
    hoverinfo: 'skip',
  };
}

export function Transformation3D({ isDark, resetSignal }: Transformation3DProps) {
  const [rx, setRx] = useState(25);
  const [ry, setRy] = useState(35);
  const [rz, setRz] = useState(15);
  const [sx, setSx] = useState(1);
  const [sy, setSy] = useState(1);
  const [sz, setSz] = useState(1);
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [tz, setTz] = useState(0);
  const [reflectXY, setReflectXY] = useState(false);
  const [reflectYZ, setReflectYZ] = useState(false);
  const [reflectXZ, setReflectXZ] = useState(false);

  const resetAll3D = () => {
    setRx(0);
    setRy(0);
    setRz(0);
    setSx(1);
    setSy(1);
    setSz(1);
    setTx(0);
    setTy(0);
    setTz(0);
    setReflectXY(false);
    setReflectYZ(false);
    setReflectXZ(false);
  };

  const [lastReset, setLastReset] = useState(resetSignal);
  if (resetSignal !== lastReset) {
    setLastReset(resetSignal);
    resetAll3D();
  }

  const { vertices: baseVertices, edges } = useMemo(() => getUnitCube3D(), []);

  const { rotation3x3, homogeneous4x4 } = useMemo(
    () =>
      buildHomogeneous3DMatrix({
        rx,
        ry,
        rz,
        sx,
        sy,
        sz,
        reflectXY,
        reflectYZ,
        reflectXZ,
        tx,
        ty,
        tz,
      }),
    [rx, ry, rz, sx, sy, sz, reflectXY, reflectYZ, reflectXZ, tx, ty, tz]
  );

  const transformedVertices = useMemo(
    () => baseVertices.map((v) => transformPoint3D(homogeneous4x4, v)),
    [baseVertices, homogeneous4x4]
  );

  const plotData = useMemo<Data[]>(() => {
    const traces: Data[] = [
      // Coordinate X, Y, Z Reference Axes
      {
        type: 'scatter3d',
        mode: 'text+lines',
        name: 'X Axis',
        x: [-3.5, 3.5],
        y: [0, 0],
        z: [0, 0],
        text: ['', '+X'],
        textfont: { color: '#EF4444', size: 11 },
        line: { color: '#EF4444', width: 3 },
      },
      {
        type: 'scatter3d',
        mode: 'text+lines',
        name: 'Y Axis',
        x: [0, 0],
        y: [-3.5, 3.5],
        z: [0, 0],
        text: ['', '+Y'],
        textfont: { color: '#10B981', size: 11 },
        line: { color: '#10B981', width: 3 },
      },
      {
        type: 'scatter3d',
        mode: 'text+lines',
        name: 'Z Axis',
        x: [0, 0],
        y: [0, 0],
        z: [-3.5, 3.5],
        text: ['', '+Z'],
        textfont: { color: '#A855F7', size: 11 },
        line: { color: '#A855F7', width: 3 },
      },
      // Original Cube
      buildWireframeTrace(baseVertices, edges, 'Original Cube', '#F59E0B', 3, 'dash'),
      // Transformed Cube Wireframe + Shaded Mesh + Vertices
      buildWireframeTrace(transformedVertices, edges, 'Transformed Cube', '#06B6D4', 5, 'solid'),
      buildCubeMeshTrace(transformedVertices, 'Transformed Volume', '#06B6D4'),
      {
        type: 'scatter3d',
        mode: 'text+markers',
        name: 'Transformed Vertices',
        x: transformedVertices.map((v) => v.x),
        y: transformedVertices.map((v) => v.y),
        z: transformedVertices.map((v) => v.z),
        text: transformedVertices.map(
          (v) => `${v.label}(${formatNumber(v.x, 1)},${formatNumber(v.y, 1)},${formatNumber(v.z, 1)})`
        ),
        textposition: 'top center',
        textfont: {
          color: isDark ? '#A5F3FC' : '#0E7490',
          size: 10,
          family: 'IBM Plex Mono, monospace',
        },
        marker: { color: '#06B6D4', size: 4.5 },
      },
    ];
    return traces;
  }, [baseVertices, edges, transformedVertices, isDark]);

  const plotLayout = useMemo<Partial<Layout>>(() => {
    const axisColor = isDark ? '#94A3B8' : '#475569';
    const gridColor = isDark ? 'rgba(148,163,184,0.16)' : 'rgba(100,116,139,0.2)';
    const bgColor = isDark ? '#060A14' : '#FFFFFF';
    return {
      paper_bgcolor: 'rgba(0,0,0,0)',
      margin: { l: 0, r: 0, t: 10, b: 0 },
      font: { family: 'IBM Plex Mono, monospace', color: axisColor, size: 10 },
      legend: {
        orientation: 'h',
        y: 0.98,
        x: 0.02,
        bgcolor: 'rgba(0,0,0,0)',
      },
      scene: {
        bgcolor: bgColor,
        aspectmode: 'cube',
        xaxis: { title: { text: 'X' }, range: [-4, 4], gridcolor: gridColor, zerolinecolor: axisColor },
        yaxis: { title: { text: 'Y' }, range: [-4, 4], gridcolor: gridColor, zerolinecolor: axisColor },
        zaxis: { title: { text: 'Z' }, range: [-4, 4], gridcolor: gridColor, zerolinecolor: axisColor },
        camera: {
          eye: { x: 1.55, y: 1.45, z: 1.25 },
        },
      },
    };
  }, [isDark]);

  const toGeneral3x3 = (m: Matrix3x3) => m.map((r) => [...r]);
  const toGeneral4x4 = (m: Matrix4x4) => m.map((r) => [...r]);

  return (
    <div className="space-y-6 pb-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
            3D Matrix Transformation &amp; Homogeneous Coordinates
          </h2>
          <p className="text-sm text-slate-600 dark:text-slate-400">
            Drag to orbit the 3D cube. Combines 3×3 Euler rotations, scaling, reflections, and 4×4 homogeneous translation.
          </p>
        </div>
        <button
          type="button"
          onClick={resetAll3D}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-slate-300 dark:border-slate-700 hover:border-cyan-500 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5" />
          <span>Reset 3D Identity</span>
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="xl:col-span-5 space-y-4">
          {/* Rotations */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-3.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              3D Rotation Angles (Degrees)
            </h3>
            {[
              { label: 'Rotate around X-axis (Rx)', val: rx, set: setRx },
              { label: 'Rotate around Y-axis (Ry)', val: ry, set: setRy },
              { label: 'Rotate around Z-axis (Rz)', val: rz, set: setRz },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                  <span className="font-mono font-semibold text-cyan-600 dark:text-cyan-400">
                    {item.val}°
                  </span>
                </div>
                <input
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={item.val}
                  onChange={(e) => item.set(Number(e.target.value))}
                  className="w-full lab-slider"
                />
              </div>
            ))}
          </div>

          {/* Scaling & Reflections */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-3.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              3D Scaling &amp; Plane Reflections
            </h3>
            {[
              { label: 'Scale X (sx)', val: sx, set: setSx },
              { label: 'Scale Y (sy)', val: sy, set: setSy },
              { label: 'Scale Z (sz)', val: sz, set: setSz },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                  <span className="font-mono font-semibold text-purple-600 dark:text-purple-400">
                    {formatNumber(item.val, 2)}×
                  </span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={2}
                  step={0.1}
                  value={item.val}
                  onChange={(e) => item.set(Number(e.target.value))}
                  className="w-full lab-slider"
                />
              </div>
            ))}

            <div className="grid grid-cols-3 gap-2 pt-2">
              {[
                { label: 'Reflect YZ (x→-x)', active: reflectYZ, toggle: () => setReflectYZ((v) => !v) },
                { label: 'Reflect XZ (y→-y)', active: reflectXZ, toggle: () => setReflectXZ((v) => !v) },
                { label: 'Reflect XY (z→-z)', active: reflectXY, toggle: () => setReflectXY((v) => !v) },
              ].map((ref) => (
                <button
                  key={ref.label}
                  type="button"
                  onClick={ref.toggle}
                  className={`px-2 py-2 rounded-lg border text-[11px] font-medium cursor-pointer transition-colors ${
                    ref.active
                      ? 'bg-purple-600/20 border-purple-500 text-purple-700 dark:text-purple-300'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {ref.label}
                </button>
              ))}
            </div>
          </div>

          {/* 4x4 Homogeneous Translation */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-3.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Homogeneous Translation (tx, ty, tz)
            </h3>
            {[
              { label: 'Translate X (tx)', val: tx, set: setTx },
              { label: 'Translate Y (ty)', val: ty, set: setTy },
              { label: 'Translate Z (tz)', val: tz, set: setTz },
            ].map((item) => (
              <div key={item.label} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="text-slate-600 dark:text-slate-300">{item.label}</span>
                  <span className="font-mono font-semibold text-emerald-600 dark:text-emerald-400">
                    {formatNumber(item.val, 2)}
                  </span>
                </div>
                <input
                  type="range"
                  min={-2}
                  max={2}
                  step={0.2}
                  value={item.val}
                  onChange={(e) => item.set(Number(e.target.value))}
                  className="w-full lab-slider"
                />
              </div>
            ))}
          </div>
        </div>

        {/* 3D Plotly Viewport & Matrices */}
        <div className="xl:col-span-7 space-y-5">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-4 sm:p-5 space-y-3">
            <div className="h-[440px] sm:h-[500px] rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800">
              <PlotlyChart data={plotData} layout={plotLayout} />
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap justify-between gap-2">
              <span>Amber dashed: Original Cube [0, 1.5]³ · Cyan solid: Transformed Cube</span>
              <span className="font-mono">Drag to rotate · Scroll to zoom</span>
            </div>
          </div>

          {/* 3x3 Rotation & 4x4 Homogeneous Matrices */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                3×3 Rotation Matrix (Rz · Ry · Rx)
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 overflow-x-auto text-xs">
                <MathFormula tex={`R = ${generalMatrixToLatex(toGeneral3x3(rotation3x3))}`} display />
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-4 space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                4×4 Homogeneous Matrix M
              </div>
              <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 overflow-x-auto text-xs">
                <MathFormula tex={`M = ${generalMatrixToLatex(toGeneral4x4(homogeneous4x4))}`} display />
              </div>
            </div>
          </div>

          {/* Transformed Vertex Coordinates Table */}
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-3">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              Transformed 3D Vertex Coordinates
            </h3>
            <div className="overflow-x-auto">
              <table className="w-full text-xs font-mono tabular-nums text-left">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-2 pr-3">Vertex</th>
                    <th className="py-2 pr-3">Original (x, y, z)</th>
                    <th className="py-2">Transformed (x&apos;, y&apos;, z&apos;)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                  {baseVertices.map((orig, idx) => {
                    const tr = transformedVertices[idx];
                    return (
                      <tr key={orig.label}>
                        <td className="py-2 pr-3 font-semibold text-cyan-600 dark:text-cyan-400">
                          {orig.label} → {tr.label}
                        </td>
                        <td className="py-2 pr-3 text-slate-600 dark:text-slate-300">
                          ({formatNumber(orig.x)}, {formatNumber(orig.y)}, {formatNumber(orig.z)})
                        </td>
                        <td className="py-2 text-slate-900 dark:text-white font-semibold">
                          ({formatNumber(tr.x)}, {formatNumber(tr.y)}, {formatNumber(tr.z)})
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
