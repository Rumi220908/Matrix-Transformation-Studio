import { useEffect, useMemo, useState } from 'react';
import { Monitor, Image as ImageIcon, Bot, Brain, Film, Play, Pause } from 'lucide-react';
import type { Matrix2x2, Point2D } from '../types/math';
import {
  cleanFloat,
  formatNumber,
  matrix2x2ToLatex,
  multiply2x2,
  multiply2x2Point,
  rotationMatrix2D,
  scalingMatrix2D,
} from '../math/linearAlgebra';
import { MathFormula } from './MathFormula';

const BASE_PIXEL_GRID = [
  [30, 40, 210, 40, 30],
  [40, 190, 240, 190, 40],
  [210, 240, 255, 240, 210],
  [40, 190, 240, 190, 40],
  [30, 40, 210, 40, 30],
];

const SHIP_SHAPE: Point2D[] = [
  { x: 0, y: 1.8, label: 'Nose' },
  { x: 1.1, y: -1.1, label: 'R' },
  { x: 0, y: -0.5, label: 'Tail' },
  { x: -1.1, y: -1.1, label: 'L' },
];

export function RealWorldApplications() {
  // 1. Computer Graphics state
  const [gfxAngle, setGfxAngle] = useState(30);
  const [gfxScale, setGfxScale] = useState(1.2);
  const gfxMatrix = useMemo(
    () => multiply2x2(scalingMatrix2D(gfxScale, gfxScale), rotationMatrix2D(gfxAngle, 'ccw')),
    [gfxAngle, gfxScale]
  );
  const gfxPoints = useMemo(
    () => SHIP_SHAPE.map((p) => multiply2x2Point(gfxMatrix, p)),
    [gfxMatrix]
  );

  // 2. Image Processing state
  const [imgFilter, setImgFilter] = useState<'original' | 'brighten' | 'contrast' | 'invert'>('original');
  const processedPixels = useMemo(() => {
    return BASE_PIXEL_GRID.map((row) =>
      row.map((px) => {
        if (imgFilter === 'brighten') return Math.min(255, px + 50);
        if (imgFilter === 'contrast') return Math.min(255, Math.max(0, Math.round((px - 128) * 1.6 + 128)));
        if (imgFilter === 'invert') return 255 - px;
        return px;
      })
    );
  }, [imgFilter]);

  // 3. Robotics 2-Link Forward Kinematics
  const [theta1, setTheta1] = useState(35);
  const [theta2, setTheta2] = useState(45);
  const L1 = 1.6;
  const L2 = 1.2;
  const joint1 = useMemo(() => {
    const R1 = rotationMatrix2D(theta1, 'ccw');
    return multiply2x2Point(R1, { x: L1, y: 0, label: 'J1' });
  }, [theta1]);
  const endEffector = useMemo(() => {
    const R12 = rotationMatrix2D(theta1 + theta2, 'ccw');
    const link2 = multiply2x2Point(R12, { x: L2, y: 0, label: 'EE' });
    return {
      x: cleanFloat(joint1.x + link2.x),
      y: cleanFloat(joint1.y + link2.y),
    };
  }, [joint1, theta1, theta2]);

  // 4. Artificial Intelligence single dense layer y = Wx + b
  const [x1, setX1] = useState(0.8);
  const [x2, setX2] = useState(0.4);
  const weights: Matrix2x2 = [
    [1.5, -0.8],
    [0.6, 1.4],
  ];
  const bias = [0.2, -0.1];
  const aiOut = useMemo(() => {
    const raw = multiply2x2Point(weights, { x: x1, y: x2, label: 'y' });
    return {
      y1: cleanFloat(raw.x + bias[0]),
      y2: cleanFloat(raw.y + bias[1]),
    };
  }, [x1, x2]);

  // 5. 3D Animation spinning wireframe octahedron projected onto 2D
  const [animPlaying, setAnimPlaying] = useState(true);
  const [animAngle, setAnimAngle] = useState(25);
  useEffect(() => {
    if (!animPlaying) return;
    const id = setInterval(() => {
      setAnimAngle((a) => (a + 3) % 360);
    }, 50);
    return () => clearInterval(id);
  }, [animPlaying]);

  const projectedOctahedron = useMemo(() => {
    const radY = (animAngle * Math.PI) / 180;
    const radX = (22 * Math.PI) / 180;
    const verts: Array<[number, number, number]> = [
      [0, 1.4, 0],
      [1.1, 0, 0],
      [0, 0, 1.1],
      [-1.1, 0, 0],
      [0, 0, -1.1],
      [0, -1.4, 0],
    ];
    const edges: Array<[number, number]> = [
      [0, 1], [0, 2], [0, 3], [0, 4],
      [5, 1], [5, 2], [5, 3], [5, 4],
      [1, 2], [2, 3], [3, 4], [4, 1],
    ];
    const projected = verts.map(([vx, vy, vz]) => {
      // Rotate Y then X
      const x1p = vx * Math.cos(radY) + vz * Math.sin(radY);
      const z1p = -vx * Math.sin(radY) + vz * Math.cos(radY);
      const y2p = vy * Math.cos(radX) - z1p * Math.sin(radX);
      const z2p = vy * Math.sin(radX) + z1p * Math.cos(radX);
      const perspective = 4.2 / (4.2 - z2p);
      return {
        sx: 120 + x1p * 48 * perspective,
        sy: 95 - y2p * 48 * perspective,
      };
    });
    return { projected, edges };
  }, [animAngle]);

  return (
    <div className="space-y-8 pb-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Real-World Applications of Matrix Transformations
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Interactive demonstrations showing how engineering, computer science, and artificial intelligence rely on linear algebra.
        </p>
      </div>

      {/* 1. Computer Graphics */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center gap-2.5 text-cyan-600 dark:text-cyan-400">
            <Monitor className="w-5 h-5" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              1. Computer Graphics &amp; Game Engines
            </h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Every 2D sprite and 3D mesh in video games, CAD tools, and UI rendering pipelines is
            stored as vertex coordinates. GPUs transform millions of vertices per frame in parallel
            using rotation and scaling matrices.
          </p>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
            <MathFormula tex={`M = S(${formatNumber(gfxScale, 1)}) \\cdot R(${gfxAngle}^\\circ) = ${matrix2x2ToLatex(gfxMatrix)}`} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Rotate Craft</span>
                <span className="font-mono text-cyan-600 dark:text-cyan-400">{gfxAngle}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={360}
                value={gfxAngle}
                onChange={(e) => setGfxAngle(Number(e.target.value))}
                className="w-full lab-slider"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Scale Craft</span>
                <span className="font-mono text-cyan-600 dark:text-cyan-400">{formatNumber(gfxScale, 2)}×</span>
              </div>
              <input
                type="range"
                min={0.4}
                max={1.8}
                step={0.1}
                value={gfxScale}
                onChange={(e) => setGfxScale(Number(e.target.value))}
                className="w-full lab-slider"
              />
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060A14] p-3">
          <svg viewBox="-120 -100 240 200" className="w-full h-48">
            <line x1="-110" y1="0" x2="110" y2="0" stroke="rgba(148,163,184,0.25)" strokeWidth="1" />
            <line x1="0" y1="-90" x2="0" y2="90" stroke="rgba(148,163,184,0.25)" strokeWidth="1" />
            <polygon
              points={gfxPoints.map((p) => `${(p.x * 28).toFixed(1)},${(-p.y * 28).toFixed(1)}`).join(' ')}
              fill="rgba(6, 182, 212, 0.25)"
              stroke="#06B6D4"
              strokeWidth="2.2"
            />
          </svg>
        </div>
      </section>

      {/* 2. Image Processing */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center gap-2.5 text-purple-600 dark:text-purple-400">
            <ImageIcon className="w-5 h-5" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              2. Digital Image Processing &amp; Pixel Matrices
            </h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            A grayscale digital image is literally a 2D matrix where each entry stores pixel intensity
            from <span className="font-mono">0</span> (black) to <span className="font-mono">255</span> (white).
            Filters, brightness shifts, contrast, and rotations are matrix operations applied across pixel grids.
          </p>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
            <MathFormula
              tex={
                imgFilter === 'original'
                  ? 'P_{\\text{out}} = P_{\\text{in}}'
                  : imgFilter === 'brighten'
                    ? 'P_{\\text{out}} = P_{\\text{in}} + 50 \\cdot \\mathbf{1}_{5\\times 5}'
                    : imgFilter === 'contrast'
                      ? 'P_{\\text{out}} = 1.6(P_{\\text{in}} - 128) + 128'
                      : 'P_{\\text{out}} = 255 \\cdot \\mathbf{1}_{5\\times 5} - P_{\\text{in}}'
              }
            />
          </div>
          <div className="flex flex-wrap gap-2 pt-1">
            {(
              [
                { id: 'original', label: 'Original Pixel Matrix' },
                { id: 'brighten', label: 'Brighten (+50)' },
                { id: 'contrast', label: 'High Contrast (1.6×)' },
                { id: 'invert', label: 'Negative (255 − P)' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setImgFilter(btn.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer ${
                  imgFilter === btn.id
                    ? 'bg-purple-600 text-white border-purple-600'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>
        <div className="lg:col-span-5 flex justify-center">
          <div className="grid grid-cols-5 gap-1 p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-[#060A14]">
            {processedPixels.flatMap((row, r) =>
              row.map((val, c) => (
                <div
                  key={`${r}-${c}`}
                  className="w-10 h-10 rounded flex items-center justify-center font-mono text-[11px] font-semibold border border-slate-300/30"
                  style={{
                    backgroundColor: `rgb(${val}, ${val}, ${val})`,
                    color: val > 135 ? '#0F172A' : '#F8FAFC',
                  }}
                >
                  {val}
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      {/* 3. Robotics Kinematics */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-3">
          <div className="flex items-center gap-2.5 text-emerald-600 dark:text-emerald-400">
            <Bot className="w-5 h-5" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              3. Robotics &amp; Forward Kinematics
            </h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Industrial robotic arms compute their gripper position by multiplying sequential joint
            rotation matrices. Each link rotates in its parent joint&apos;s coordinate frame.
          </p>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
            <MathFormula
              tex={`p_{\\text{end}} = R(${theta1}^\\circ)\\begin{bmatrix} ${L1} \\\\ 0 \\end{bmatrix} + R(${theta1 + theta2}^\\circ)\\begin{bmatrix} ${L2} \\\\ 0 \\end{bmatrix} = \\begin{bmatrix} ${formatNumber(endEffector.x, 2)} \\\\ ${formatNumber(endEffector.y, 2)} \\end{bmatrix}`}
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Shoulder Joint (θ₁)</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">{theta1}°</span>
              </div>
              <input
                type="range"
                min={-90}
                max={150}
                value={theta1}
                onChange={(e) => setTheta1(Number(e.target.value))}
                className="w-full lab-slider"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span className="text-slate-600 dark:text-slate-400">Elbow Joint (θ₂)</span>
                <span className="font-mono text-emerald-600 dark:text-emerald-400">{theta2}°</span>
              </div>
              <input
                type="range"
                min={-150}
                max={150}
                value={theta2}
                onChange={(e) => setTheta2(Number(e.target.value))}
                className="w-full lab-slider"
              />
            </div>
          </div>
        </div>
        <div className="lg:col-span-5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060A14] p-3">
          <svg viewBox="-120 -110 240 160" className="w-full h-48">
            <line x1="-110" y1="0" x2="110" y2="0" stroke="rgba(148,163,184,0.3)" strokeWidth="1" />
            <line x1="0" y1="-100" x2="0" y2="40" stroke="rgba(148,163,184,0.3)" strokeWidth="1" />
            {/* Link 1 */}
            <line
              x1="0"
              y1="0"
              x2={joint1.x * 34}
              y2={-joint1.y * 34}
              stroke="#10B981"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Link 2 */}
            <line
              x1={joint1.x * 34}
              y1={-joint1.y * 34}
              x2={endEffector.x * 34}
              y2={-endEffector.y * 34}
              stroke="#06B6D4"
              strokeWidth="4"
              strokeLinecap="round"
            />
            <circle cx="0" cy="0" r="5" fill="#F59E0B" />
            <circle cx={joint1.x * 34} cy={-joint1.y * 34} r="4.5" fill="#10B981" />
            <circle cx={endEffector.x * 34} cy={-endEffector.y * 34} r="5" fill="#06B6D4" />
          </svg>
        </div>
      </section>

      {/* 4. Artificial Intelligence & 5. 3D Animation */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-4">
          <div className="flex items-center gap-2.5 text-amber-600 dark:text-amber-400">
            <Brain className="w-5 h-5" />
            <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
              4. Artificial Intelligence &amp; Neural Networks
            </h3>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Deep learning layers map high-dimensional feature vectors through learned weight matrices
            <span className="font-mono"> y = Wx + b</span> before applying nonlinear activations.
          </p>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Feature x₁</span>
                <span className="font-mono">{formatNumber(x1, 2)}</span>
              </div>
              <input
                type="range"
                min={-2}
                max={2}
                step={0.1}
                value={x1}
                onChange={(e) => setX1(Number(e.target.value))}
                className="w-full lab-slider"
              />
            </div>
            <div className="space-y-1">
              <div className="flex justify-between text-xs">
                <span>Feature x₂</span>
                <span className="font-mono">{formatNumber(x2, 2)}</span>
              </div>
              <input
                type="range"
                min={-2}
                max={2}
                step={0.1}
                value={x2}
                onChange={(e) => setX2(Number(e.target.value))}
                className="w-full lab-slider"
              />
            </div>
          </div>
          <div className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 text-xs overflow-x-auto">
            <MathFormula
              tex={`y = ${matrix2x2ToLatex(weights)} \\begin{bmatrix} ${formatNumber(x1, 1)} \\\\ ${formatNumber(x2, 1)} \\end{bmatrix} + \\begin{bmatrix} 0.2 \\\\ -0.1 \\end{bmatrix} = \\begin{bmatrix} ${formatNumber(aiOut.y1, 2)} \\\\ ${formatNumber(aiOut.y2, 2)} \\end{bmatrix}`}
            />
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 text-cyan-600 dark:text-cyan-400">
              <Film className="w-5 h-5" />
              <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
                5. 3D Animation &amp; Keyframing
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setAnimPlaying((p) => !p)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium cursor-pointer"
            >
              {animPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
              <span>{animPlaying ? 'Pause' : 'Animate'}</span>
            </button>
          </div>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            Animation interpolates rotation and translation matrices across frames and projects 3D coordinates onto the 2D screen.
          </p>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#060A14] p-2">
            <svg viewBox="0 0 240 190" className="w-full h-44">
              {projectedOctahedron.edges.map(([i, j], idx) => (
                <line
                  key={idx}
                  x1={projectedOctahedron.projected[i].sx}
                  y1={projectedOctahedron.projected[i].sy}
                  x2={projectedOctahedron.projected[j].sx}
                  y2={projectedOctahedron.projected[j].sy}
                  stroke="#06B6D4"
                  strokeWidth="2"
                />
              ))}
              {projectedOctahedron.projected.map((pt, idx) => (
                <circle key={idx} cx={pt.sx} cy={pt.sy} r="3.5" fill="#A855F7" />
              ))}
            </svg>
          </div>
        </section>
      </div>
    </div>
  );
}
