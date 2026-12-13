import { useMemo, useState } from 'react';
import type { Data, Layout } from 'plotly.js-dist-min';
import { X, RotateCcw } from 'lucide-react';
import type { Matrix2x2, Point2D, Point3D } from '../types/math';
import {
  buildHomogeneous3DMatrix,
  getPresetShape2D,
  getUnitCube3D,
  matrix2x2ToLatex,
  multiply2x2,
  multiply2x2Point,
  reflectionMatrix2D,
  rotationMatrix2D,
  scalingMatrix2D,
  shearingMatrix2D,
  transformPoint3D,
} from '../math/linearAlgebra';
import { PlotlyChart } from './PlotlyChart';
import { MathFormula } from './MathFormula';

interface ExhibitionModeProps {
  onClose: () => void;
}

type DemoPresetId =
  | 'rot-triangle'
  | 'ref-square'
  | 'scale-poly'
  | 'shear-rect'
  | 'comp-demo'
  | 'cube-3d';

const DEMOS: Array<{
  id: DemoPresetId;
  title: string;
  description: string;
}> = [
  {
    id: 'rot-triangle',
    title: '1. Rotation of a Triangle',
    description: 'Anticlockwise rotation R(θ) preserves edge lengths and interior angles.',
  },
  {
    id: 'ref-square',
    title: '2. Reflection of a Square',
    description: 'Mirror reflection reverses orientation (det = -1) while preserving shape.',
  },
  {
    id: 'scale-poly',
    title: '3. Scaling of a Polygon',
    description: 'Enlargement and reduction scales area by |det(A)| = sx · sy.',
  },
  {
    id: 'shear-rect',
    title: '4. Shearing of a Rectangle',
    description: 'Horizontal shear slides layers proportionally while preserving area (det = 1).',
  },
  {
    id: 'comp-demo',
    title: '5. Composition of Transformations',
    description: 'Combined matrix A = S × R first rotates 60°, then scales by 1.5×.',
  },
  {
    id: 'cube-3d',
    title: '6. 3D Cube Rotation',
    description: 'Three-dimensional Euler rotation using 3×3 orthogonal matrices.',
  },
];

export function ExhibitionMode({ onClose }: ExhibitionModeProps) {
  const [activeDemo, setActiveDemo] = useState<DemoPresetId>('rot-triangle');
  const [param, setParam] = useState(60);

  const handleSelectDemo = (id: DemoPresetId) => {
    setActiveDemo(id);
    if (id === 'rot-triangle') setParam(60);
    if (id === 'ref-square') setParam(1);
    if (id === 'scale-poly') setParam(1.8);
    if (id === 'shear-rect') setParam(1.2);
    if (id === 'comp-demo') setParam(60);
    if (id === 'cube-3d') setParam(45);
  };

  const resetDemo = () => handleSelectDemo(activeDemo);

  const demo2D = useMemo(() => {
    let base: Point2D[] = getPresetShape2D('triangle');
    let matrix: Matrix2x2 = rotationMatrix2D(param, 'ccw');

    if (activeDemo === 'rot-triangle') {
      base = getPresetShape2D('triangle');
      matrix = rotationMatrix2D(param, 'ccw');
    } else if (activeDemo === 'ref-square') {
      base = getPresetShape2D('square');
      const axis = param === 1 ? 'x' : param === 2 ? 'y' : 'y=x';
      matrix = reflectionMatrix2D(axis);
    } else if (activeDemo === 'scale-poly') {
      base = getPresetShape2D('pentagon');
      matrix = scalingMatrix2D(param, param);
    } else if (activeDemo === 'shear-rect') {
      base = getPresetShape2D('rectangle');
      matrix = shearingMatrix2D(param, 0);
    } else if (activeDemo === 'comp-demo') {
      base = getPresetShape2D('square');
      matrix = multiply2x2(scalingMatrix2D(1.5, 1.5), rotationMatrix2D(param, 'ccw'));
    }

    const transformed = base.map((p) => multiply2x2Point(matrix, p));
    return { base, matrix, transformed };
  }, [activeDemo, param]);

  const plotData = useMemo<Data[]>(() => {
    if (activeDemo === 'cube-3d') {
      const { vertices, edges } = getUnitCube3D();
      const { homogeneous4x4 } = buildHomogeneous3DMatrix({
        rx: param,
        ry: param * 0.7,
        rz: 20,
        sx: 1,
        sy: 1,
        sz: 1,
        reflectXY: false,
        reflectYZ: false,
        reflectXZ: false,
        tx: 0,
        ty: 0,
        tz: 0,
      });
      const tr = vertices.map((v) => transformPoint3D(homogeneous4x4, v));

      const makeWire = (pts: Point3D[], color: string, name: string, dash: 'solid' | 'dash'): Data => {
        const x: Array<number | null> = [];
        const y: Array<number | null> = [];
        const z: Array<number | null> = [];
        for (const [i, j] of edges) {
          x.push(pts[i].x, pts[j].x, null);
          y.push(pts[i].y, pts[j].y, null);
          z.push(pts[i].z, pts[j].z, null);
        }
        return {
          type: 'scatter3d',
          mode: 'lines',
          name,
          x,
          y,
          z,
          line: { color, width: 5, dash },
        };
      };

      return [
        makeWire(vertices, '#F59E0B', 'Original Cube', 'dash'),
        makeWire(tr, '#06B6D4', 'Rotated Cube', 'solid'),
      ];
    }

    const closed = (pts: Point2D[]) => [...pts, pts[0]];
    return [
      {
        x: closed(demo2D.base).map((p) => p.x),
        y: closed(demo2D.base).map((p) => p.y),
        mode: 'lines+markers',
        type: 'scatter',
        name: 'Original Shape',
        line: { color: '#F59E0B', width: 2.5, dash: 'dash' },
        fill: 'toself',
        fillcolor: 'rgba(245, 158, 11, 0.14)',
        marker: { size: 8, color: '#F59E0B' },
      },
      {
        x: closed(demo2D.transformed).map((p) => p.x),
        y: closed(demo2D.transformed).map((p) => p.y),
        mode: 'lines+markers',
        type: 'scatter',
        name: 'Transformed Shape',
        line: { color: '#06B6D4', width: 4 },
        fill: 'toself',
        fillcolor: 'rgba(6, 182, 212, 0.24)',
        marker: { size: 9, color: '#06B6D4' },
      },
    ];
  }, [activeDemo, param, demo2D]);

  const plotLayout = useMemo<Partial<Layout>>(() => {
    if (activeDemo === 'cube-3d') {
      return {
        paper_bgcolor: 'rgba(0,0,0,0)',
        margin: { l: 0, r: 0, t: 10, b: 0 },
        font: { color: '#E2E8F0', family: 'IBM Plex Mono, monospace' },
        scene: {
          bgcolor: '#050914',
          aspectmode: 'cube',
          xaxis: { range: [-3, 3], gridcolor: 'rgba(148,163,184,0.2)' },
          yaxis: { range: [-3, 3], gridcolor: 'rgba(148,163,184,0.2)' },
          zaxis: { range: [-3, 3], gridcolor: 'rgba(148,163,184,0.2)' },
        },
      };
    }
    return {
      paper_bgcolor: 'rgba(0,0,0,0)',
      plot_bgcolor: '#050914',
      margin: { l: 50, r: 20, t: 24, b: 44 },
      font: { color: '#E2E8F0', family: 'IBM Plex Mono, monospace', size: 13 },
      xaxis: {
        range: [-5, 6],
        dtick: 1,
        gridcolor: 'rgba(148,163,184,0.16)',
        zerolinecolor: 'rgba(226,232,240,0.5)',
        zerolinewidth: 2,
      },
      yaxis: {
        range: [-5, 6],
        dtick: 1,
        scaleanchor: 'x',
        scaleratio: 1,
        gridcolor: 'rgba(148,163,184,0.16)',
        zerolinecolor: 'rgba(226,232,240,0.5)',
        zerolinewidth: 2,
      },
      legend: { orientation: 'h', y: 1.04, bgcolor: 'rgba(0,0,0,0)' },
    };
  }, [activeDemo]);

  const currentInfo = DEMOS.find((d) => d.id === activeDemo) ?? DEMOS[0];

  return (
    <div className="fixed inset-0 z-50 bg-[#070B14] text-slate-100 overflow-y-auto">
      <div className="max-w-7xl mx-auto p-4 sm:p-8 space-y-6">
        {/* Top Presentation Bar */}
        <header className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-800">
          <div>
            <div className="text-xs font-mono uppercase tracking-wider text-cyan-400">
              Exhibition Presentation Mode
            </div>
            <h1 className="text-2xl sm:text-3xl font-bold text-white">
              Matrix Transformation Studio
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={resetDemo}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-700 hover:border-cyan-500 text-sm font-medium cursor-pointer"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Reset Demonstration</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-white cursor-pointer"
            >
              <X className="w-4 h-4" />
              <span>Exit Presentation</span>
            </button>
          </div>
        </header>

        {/* One-Click Demonstration Selector */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {DEMOS.map((d) => (
            <button
              key={d.id}
              type="button"
              onClick={() => handleSelectDemo(d.id)}
              className={`px-3 py-3 rounded-xl border text-left text-xs sm:text-sm font-semibold cursor-pointer transition-colors ${
                activeDemo === d.id
                  ? 'bg-cyan-600 border-cyan-500 text-white'
                  : 'bg-[#0D1424] border-slate-800 text-slate-300 hover:border-slate-600'
              }`}
            >
              {d.title}
            </button>
          ))}
        </div>

        {/* Large Interactive Stage */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-8 rounded-2xl border border-slate-800 bg-[#0D1424] p-4">
            <div className="h-[460px] sm:h-[540px]">
              <PlotlyChart data={plotData} layout={plotLayout} />
            </div>
          </div>

          <div className="lg:col-span-4 rounded-2xl border border-slate-800 bg-[#0D1424] p-6 flex flex-col justify-between gap-6">
            <div className="space-y-4">
              <h2 className="text-xl sm:text-2xl font-bold text-white">
                {currentInfo.title}
              </h2>
              <p className="text-base text-slate-300 leading-relaxed">
                {currentInfo.description}
              </p>

              {activeDemo !== 'cube-3d' && (
                <div className="p-4 rounded-xl bg-slate-900/90 border border-slate-800 overflow-x-auto">
                  <MathFormula tex={`A = ${matrix2x2ToLatex(demo2D.matrix)}`} display />
                </div>
              )}

              {/* Live Presentation Parameter Control */}
              <div className="pt-2 space-y-2">
                {activeDemo === 'ref-square' ? (
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { v: 1, l: 'X-axis' },
                      { v: 2, l: 'Y-axis' },
                      { v: 3, l: 'y = x' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setParam(opt.v)}
                        className={`py-2.5 rounded-lg border text-sm font-medium cursor-pointer ${
                          param === opt.v
                            ? 'bg-purple-600 border-purple-500 text-white'
                            : 'border-slate-700 text-slate-300'
                        }`}
                      >
                        {opt.l}
                      </button>
                    ))}
                  </div>
                ) : (
                  <>
                    <div className="flex justify-between text-sm">
                      <span className="text-slate-300">
                        {activeDemo === 'scale-poly'
                          ? 'Scale Factor'
                          : activeDemo === 'shear-rect'
                            ? 'Shear Factor (kx)'
                            : 'Rotation Angle'}
                      </span>
                      <span className="font-mono font-bold text-cyan-400">
                        {param}
                        {activeDemo === 'scale-poly' ? '×' : activeDemo === 'shear-rect' ? '' : '°'}
                      </span>
                    </div>
                    <input
                      type="range"
                      min={activeDemo === 'scale-poly' ? 0.5 : activeDemo === 'shear-rect' ? -2 : 0}
                      max={activeDemo === 'scale-poly' ? 2.5 : activeDemo === 'shear-rect' ? 2 : 360}
                      step={activeDemo === 'scale-poly' || activeDemo === 'shear-rect' ? 0.1 : 5}
                      value={param}
                      onChange={(e) => setParam(Number(e.target.value))}
                      className="w-full lab-slider"
                    />
                  </>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Why Are Matrix Transformations Important? */}
        <section className="rounded-2xl border border-slate-800 bg-[#0D1424] p-6 sm:p-8 space-y-5">
          <h2 className="text-2xl font-bold text-white">
            Why Are Matrix Transformations Important?
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {[
              {
                title: 'Video Games',
                text: 'Every camera view, character movement, and collision box is computed via 4×4 matrix pipelines at 60–120 frames per second.',
              },
              {
                title: 'Computer Graphics',
                text: 'GPUs execute billions of parallel matrix-vector multiplications to project 3D geometry onto pixels on your screen.',
              },
              {
                title: 'Animation',
                text: 'Skeletal rigging blends bone rotation and translation matrices smoothly across animation keyframes.',
              },
              {
                title: 'Robotics',
                text: 'Robotic arms and autonomous drones track end-effector coordinates through chained joint transformation matrices.',
              },
              {
                title: 'Artificial Intelligence',
                text: 'Neural networks learn weight matrices that transform raw images, text, and sensor readings into intelligent predictions.',
              },
              {
                title: 'Engineering Simulations',
                text: 'Finite element stress analysis, aerodynamics, and structural dynamics solve massive matrix systems every second.',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="p-4 rounded-xl border border-slate-800 bg-[#070B14] space-y-1.5"
              >
                <h3 className="text-base font-semibold text-cyan-400">{item.title}</h3>
                <p className="text-sm text-slate-300 leading-relaxed">{item.text}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
