import type {
  CalcResult,
  EigenAnalysis2x2,
  GeneralMatrix,
  Matrix2x2,
  Matrix3x3,
  Matrix4x4,
  Point2D,
  Point3D,
  Shape2DType,
  VertexCalculationStep,
} from '../types/math';

export const EPSILON = 1e-10;

export function cleanFloat(value: number): number {
  if (!Number.isFinite(value)) return 0;
  if (Math.abs(value) < EPSILON) return 0;
  const rounded = Math.round(value);
  if (Math.abs(value - rounded) < 1e-9) return rounded === 0 ? 0 : rounded;
  return Number(value.toFixed(6));
}

export function formatNumber(value: number, maxDecimals = 3): string {
  const cleaned = cleanFloat(value);
  if (cleaned === 0) return '0';
  const fixed = Number(cleaned.toFixed(maxDecimals));
  return Object.is(fixed, -0) ? '0' : String(fixed);
}

export function parseNumericInput(raw: string): {
  valid: boolean;
  value: number;
  error?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { valid: false, value: 0, error: 'Value cannot be empty.' };
  }
  // Support simple rational fractions like -3/4 or 1/2
  if (/^[+-]?\d+(\.\d+)?\/[+-]?\d+(\.\d+)?$/.test(trimmed)) {
    const [numStr, denStr] = trimmed.split('/');
    const num = Number(numStr);
    const den = Number(denStr);
    if (Math.abs(den) < EPSILON) {
      return { valid: false, value: 0, error: 'Division by zero in fraction.' };
    }
    const res = num / den;
    if (!Number.isFinite(res)) {
      return { valid: false, value: 0, error: 'Invalid fraction value.' };
    }
    return { valid: true, value: res };
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return { valid: false, value: 0, error: `"${trimmed}" is not a valid real number.` };
  }
  return { valid: true, value: parsed };
}

export function getPresetShape2D(type: Shape2DType): Point2D[] {
  switch (type) {
    case 'point':
      return [{ x: 2, y: 1.5, label: 'P' }];
    case 'line':
      return [
        { x: 0, y: 0, label: 'A' },
        { x: 3, y: 2, label: 'B' },
      ];
    case 'triangle':
      return [
        { x: 0, y: 0, label: 'A' },
        { x: 3, y: 0, label: 'B' },
        { x: 1, y: 2.5, label: 'C' },
      ];
    case 'square':
      return [
        { x: 0, y: 0, label: 'A' },
        { x: 2, y: 0, label: 'B' },
        { x: 2, y: 2, label: 'C' },
        { x: 0, y: 2, label: 'D' },
      ];
    case 'rectangle':
      return [
        { x: 0, y: 0, label: 'A' },
        { x: 3, y: 0, label: 'B' },
        { x: 3, y: 1.5, label: 'C' },
        { x: 0, y: 1.5, label: 'D' },
      ];
    case 'pentagon': {
      const pts: Point2D[] = [];
      const cx = 1.5;
      const cy = 1.5;
      const r = 1.5;
      const labels = ['A', 'B', 'C', 'D', 'E'];
      for (let i = 0; i < 5; i++) {
        const angle = (Math.PI / 2) + (i * 2 * Math.PI) / 5;
        pts.push({
          x: cleanFloat(cx + r * Math.cos(angle)),
          y: cleanFloat(cy + r * Math.sin(angle)),
          label: labels[i],
        });
      }
      return pts;
    }
    case 'custom':
    default:
      return [
        { x: 0, y: 0, label: 'V1' },
        { x: 2.5, y: 0.5, label: 'V2' },
        { x: 2, y: 2.5, label: 'V3' },
        { x: 0.5, y: 2, label: 'V4' },
      ];
  }
}

export function multiply2x2Point(m: Matrix2x2, p: Point2D): Point2D {
  const x = cleanFloat(m[0][0] * p.x + m[0][1] * p.y);
  const y = cleanFloat(m[1][0] * p.x + m[1][1] * p.y);
  return { x, y, label: `${p.label}'` };
}

export function multiply2x2(A: Matrix2x2, B: Matrix2x2): Matrix2x2 {
  return [
    [
      cleanFloat(A[0][0] * B[0][0] + A[0][1] * B[1][0]),
      cleanFloat(A[0][0] * B[0][1] + A[0][1] * B[1][1]),
    ],
    [
      cleanFloat(A[1][0] * B[0][0] + A[1][1] * B[1][0]),
      cleanFloat(A[1][0] * B[0][1] + A[1][1] * B[1][1]),
    ],
  ];
}

export function det2x2(m: Matrix2x2): number {
  return cleanFloat(m[0][0] * m[1][1] - m[0][1] * m[1][0]);
}

export function trace2x2(m: Matrix2x2): number {
  return cleanFloat(m[0][0] + m[1][1]);
}

export function rotationMatrix2D(angleDeg: number, direction: 'ccw' | 'cw'): Matrix2x2 {
  const signedRad = ((direction === 'ccw' ? angleDeg : -angleDeg) * Math.PI) / 180;
  const c = cleanFloat(Math.cos(signedRad));
  const s = cleanFloat(Math.sin(signedRad));
  return [
    [c, cleanFloat(-s)],
    [s, c],
  ];
}

export function scalingMatrix2D(sx: number, sy: number): Matrix2x2 {
  return [
    [cleanFloat(sx), 0],
    [0, cleanFloat(sy)],
  ];
}

export function reflectionMatrix2D(axis: 'x' | 'y' | 'origin' | 'y=x'): Matrix2x2 {
  switch (axis) {
    case 'x':
      return [
        [1, 0],
        [0, -1],
      ];
    case 'y':
      return [
        [-1, 0],
        [0, 1],
      ];
    case 'origin':
      return [
        [-1, 0],
        [0, -1],
      ];
    case 'y=x':
      return [
        [0, 1],
        [1, 0],
      ];
  }
}

export function shearingMatrix2D(kx: number, ky: number): Matrix2x2 {
  return [
    [1, cleanFloat(kx)],
    [cleanFloat(ky), 1],
  ];
}

export function buildTransformationSteps(
  m: Matrix2x2,
  points: Point2D[]
): VertexCalculationStep[] {
  const a = formatNumber(m[0][0]);
  const b = formatNumber(m[0][1]);
  const c = formatNumber(m[1][0]);
  const d = formatNumber(m[1][1]);

  return points.map((p) => {
    const transformed = multiply2x2Point(m, p);
    const px = formatNumber(p.x);
    const py = formatNumber(p.y);
    return {
      label: p.label,
      original: p,
      transformed,
      xFormula: `(${a})(${px}) + (${b})(${py}) = ${formatNumber(transformed.x)}`,
      yFormula: `(${c})(${px}) + (${d})(${py}) = ${formatNumber(transformed.y)}`,
    };
  });
}

export function matrix2x2ToLatex(m: Matrix2x2): string {
  return `\\begin{bmatrix} ${formatNumber(m[0][0])} & ${formatNumber(m[0][1])} \\\\ ${formatNumber(m[1][0])} & ${formatNumber(m[1][1])} \\end{bmatrix}`;
}

export function generalMatrixToLatex(m: GeneralMatrix): string {
  const rows = m
    .map((row) => row.map((v) => formatNumber(v)).join(' & '))
    .join(' \\\\ ');
  return `\\begin{bmatrix} ${rows} \\end{bmatrix}`;
}

export function matricesEqual2x2(A: Matrix2x2, B: Matrix2x2, tol = 1e-4): boolean {
  return (
    Math.abs(A[0][0] - B[0][0]) <= tol &&
    Math.abs(A[0][1] - B[0][1]) <= tol &&
    Math.abs(A[1][0] - B[1][0]) <= tol &&
    Math.abs(A[1][1] - B[1][1]) <= tol
  );
}

// ---------- Eigenvalue & Eigenvector 2x2 Explorer ----------

export function analyzeEigen2x2(m: Matrix2x2): EigenAnalysis2x2 {
  const a = m[0][0];
  const b = m[0][1];
  const c = m[1][0];
  const d = m[1][1];

  const tr = a + d;
  const det = a * d - b * c;
  const disc = tr * tr - 4 * det;

  const trSign = tr >= 0 ? `- ${formatNumber(Math.abs(tr))}\\lambda` : `+ ${formatNumber(Math.abs(tr))}\\lambda`;
  const detSign = det >= 0 ? `+ ${formatNumber(Math.abs(det))}` : `- ${formatNumber(Math.abs(det))}`;
  const characteristicLatex = `\\lambda^2 ${tr === 0 ? '' : trSign} ${det === 0 ? '' : detSign} = 0`;

  const normalizeVec = (vx: number, vy: number): [number, number] => {
    const norm = Math.hypot(vx, vy);
    if (norm < EPSILON) return [1, 0];
    let nx = vx / norm;
    let ny = vy / norm;
    // Canonical sign convention for consistent display
    if (nx < -EPSILON || (Math.abs(nx) <= EPSILON && ny < -EPSILON)) {
      nx = -nx;
      ny = -ny;
    }
    return [cleanFloat(nx), cleanFloat(ny)];
  };

  const findRealEigenvector = (lambda: number): [number, number] => {
    // Solve (A - lambda*I) v = 0: [a-lambda, b; c, d-lambda]
    const r1x = a - lambda;
    const r1y = b;
    const r2x = c;
    const r2y = d - lambda;

    if (Math.hypot(r1x, r1y) >= Math.hypot(r2x, r2y)) {
      if (Math.hypot(r1x, r1y) < EPSILON) return [1, 0];
      return normalizeVec(-r1y, r1x);
    } else {
      if (Math.hypot(r2x, r2y) < EPSILON) return [0, 1];
      return normalizeVec(-r2y, r2x);
    }
  };

  if (disc > 1e-8) {
    const sqrtDisc = Math.sqrt(disc);
    const l1 = cleanFloat((tr + sqrtDisc) / 2);
    const l2 = cleanFloat((tr - sqrtDisc) / 2);
    const [v1x, v1y] = findRealEigenvector(l1);
    const [v2x, v2y] = findRealEigenvector(l2);

    return {
      trace: cleanFloat(tr),
      determinant: cleanFloat(det),
      discriminant: cleanFloat(disc),
      characteristicLatex,
      kind: 'real-distinct',
      eigenvalues: [
        { real: l1, imag: 0, latex: `\\lambda_1 = ${formatNumber(l1)}` },
        { real: l2, imag: 0, latex: `\\lambda_2 = ${formatNumber(l2)}` },
      ],
      eigenvectors: [
        {
          x: v1x,
          y: v1y,
          lambdaReal: l1,
          lambdaImag: 0,
          latex: `v_1 = \\begin{bmatrix} ${formatNumber(v1x)} \\\\ ${formatNumber(v1y)} \\end{bmatrix}`,
        },
        {
          x: v2x,
          y: v2y,
          lambdaReal: l2,
          lambdaImag: 0,
          latex: `v_2 = \\begin{bmatrix} ${formatNumber(v2x)} \\\\ ${formatNumber(v2y)} \\end{bmatrix}`,
        },
      ],
      explanation:
        'Two distinct real eigenvalues exist. Vectors lying along either eigenvector span keep their exact line of direction under transformation A, scaled by λ₁ and λ₂ respectively.',
    };
  }

  if (Math.abs(disc) <= 1e-8) {
    const lambda = cleanFloat(tr / 2);
    // Check if A - lambda*I is zero matrix (scalar multiple of identity)
    const isScalarIdentity =
      Math.abs(a - lambda) < 1e-7 &&
      Math.abs(b) < 1e-7 &&
      Math.abs(c) < 1e-7 &&
      Math.abs(d - lambda) < 1e-7;

    if (isScalarIdentity) {
      return {
        trace: cleanFloat(tr),
        determinant: cleanFloat(det),
        discriminant: 0,
        characteristicLatex,
        kind: 'real-repeated-diagonalizable',
        eigenvalues: [
          { real: lambda, imag: 0, latex: `\\lambda_1 = \\lambda_2 = ${formatNumber(lambda)}` },
        ],
        eigenvectors: [
          {
            x: 1,
            y: 0,
            lambdaReal: lambda,
            lambdaImag: 0,
            latex: `v_1 = \\begin{bmatrix} 1 \\\\ 0 \\end{bmatrix}`,
          },
          {
            x: 0,
            y: 1,
            lambdaReal: lambda,
            lambdaImag: 0,
            latex: `v_2 = \\begin{bmatrix} 0 \\\\ 1 \\end{bmatrix}`,
          },
        ],
        explanation:
          'Repeated eigenvalue with full 2D eigenspace (uniform scaling matrix). Every nonzero vector in ℝ² is an eigenvector scaled by λ.',
      };
    }

    const [vx, vy] = findRealEigenvector(lambda);
    return {
      trace: cleanFloat(tr),
      determinant: cleanFloat(det),
      discriminant: 0,
      characteristicLatex,
      kind: 'real-repeated-defective',
      eigenvalues: [
        { real: lambda, imag: 0, latex: `\\lambda_1 = \\lambda_2 = ${formatNumber(lambda)}` },
      ],
      eigenvectors: [
        {
          x: vx,
          y: vy,
          lambdaReal: lambda,
          lambdaImag: 0,
          latex: `v_1 = \\begin{bmatrix} ${formatNumber(vx)} \\\\ ${formatNumber(vy)} \\end{bmatrix}`,
        },
      ],
      explanation:
        'Repeated eigenvalue with only one independent eigenvector direction (defective / shear-type matrix). Only vectors along this single invariant line preserve their direction.',
    };
  }

  // Complex conjugate eigenvalues
  const realPart = cleanFloat(tr / 2);
  const imagPart = cleanFloat(Math.sqrt(-disc) / 2);
  const imagStr = formatNumber(imagPart);
  const realStr = formatNumber(realPart);

  // Complex eigenvector from (b, lambda - a) or (lambda - d, c)
  let exR = 0;
  let exI = 0;
  let eyR = 0;
  let eyI = 0;
  if (Math.abs(b) > EPSILON) {
    exR = b;
    exI = 0;
    eyR = realPart - a;
    eyI = imagPart;
  } else {
    exR = realPart - d;
    exI = imagPart;
    eyR = c;
    eyI = 0;
  }

  const fmtComplex = (re: number, im: number) => {
    const r = cleanFloat(re);
    const i = cleanFloat(im);
    if (i === 0) return formatNumber(r);
    if (r === 0) return `${formatNumber(i)}i`;
    return `${formatNumber(r)} ${i >= 0 ? '+' : '-'} ${formatNumber(Math.abs(i))}i`;
  };

  return {
    trace: cleanFloat(tr),
    determinant: cleanFloat(det),
    discriminant: cleanFloat(disc),
    characteristicLatex,
    kind: 'complex',
    eigenvalues: [
      {
        real: realPart,
        imag: imagPart,
        latex: `\\lambda_1 = ${realStr} + ${imagStr}i`,
      },
      {
        real: realPart,
        imag: -imagPart,
        latex: `\\lambda_2 = ${realStr} - ${imagStr}i`,
      },
    ],
    eigenvectors: [
      {
        x: cleanFloat(exR),
        y: cleanFloat(eyR),
        imagX: cleanFloat(exI),
        imagY: cleanFloat(eyI),
        lambdaReal: realPart,
        lambdaImag: imagPart,
        latex: `v_{1,2} = \\begin{bmatrix} ${fmtComplex(exR, exI)} \\\\ ${fmtComplex(eyR, -eyI === 0 ? 0 : eyI)} \\end{bmatrix}`,
      },
    ],
    explanation:
      'Discriminant Δ < 0 produces complex conjugate eigenvalues. Because the matrix induces rotation (or spiral scaling) in ℝ², no real nonzero vector remains on its original line of action.',
  };
}

// ---------- 3D Matrix & Homogeneous 4x4 Transformations ----------

export function getUnitCube3D(): {
  vertices: Point3D[];
  edges: Array<[number, number]>;
} {
  // Cube in [0, 1.5]^3 so reflections, rotations, and translations are visually unmistakable
  const s = 1.5;
  const vertices: Point3D[] = [
    { x: 0, y: 0, z: 0, label: 'V1' },
    { x: s, y: 0, z: 0, label: 'V2' },
    { x: s, y: s, z: 0, label: 'V3' },
    { x: 0, y: s, z: 0, label: 'V4' },
    { x: 0, y: 0, z: s, label: 'V5' },
    { x: s, y: 0, z: s, label: 'V6' },
    { x: s, y: s, z: s, label: 'V7' },
    { x: 0, y: s, z: s, label: 'V8' },
  ];
  const edges: Array<[number, number]> = [
    [0, 1], [1, 2], [2, 3], [3, 0], // bottom face
    [4, 5], [5, 6], [6, 7], [7, 4], // top face
    [0, 4], [1, 5], [2, 6], [3, 7], // verticals
  ];
  return { vertices, edges };
}

export function multiply4x4(A: Matrix4x4, B: Matrix4x4): Matrix4x4 {
  const out: Matrix4x4 = [
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ];
  for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      let sum = 0;
      for (let k = 0; k < 4; k++) {
        sum += A[i][k] * B[k][j];
      }
      out[i][j] = cleanFloat(sum);
    }
  }
  return out;
}

export function multiply3x3(A: Matrix3x3, B: Matrix3x3): Matrix3x3 {
  const out: Matrix3x3 = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 3; j++) {
      let sum = 0;
      for (let k = 0; k < 3; k++) {
        sum += A[i][k] * B[k][j];
      }
      out[i][j] = cleanFloat(sum);
    }
  }
  return out;
}

export function rotationX3D(deg: number): Matrix3x3 {
  const rad = (deg * Math.PI) / 180;
  const c = cleanFloat(Math.cos(rad));
  const s = cleanFloat(Math.sin(rad));
  return [
    [1, 0, 0],
    [0, c, cleanFloat(-s)],
    [0, s, c],
  ];
}

export function rotationY3D(deg: number): Matrix3x3 {
  const rad = (deg * Math.PI) / 180;
  const c = cleanFloat(Math.cos(rad));
  const s = cleanFloat(Math.sin(rad));
  return [
    [c, 0, s],
    [0, 1, 0],
    [cleanFloat(-s), 0, c],
  ];
}

export function rotationZ3D(deg: number): Matrix3x3 {
  const rad = (deg * Math.PI) / 180;
  const c = cleanFloat(Math.cos(rad));
  const s = cleanFloat(Math.sin(rad));
  return [
    [c, cleanFloat(-s), 0],
    [s, c, 0],
    [0, 0, 1],
  ];
}

export function buildHomogeneous3DMatrix(params: {
  rx: number;
  ry: number;
  rz: number;
  sx: number;
  sy: number;
  sz: number;
  reflectXY: boolean;
  reflectYZ: boolean;
  reflectXZ: boolean;
  tx: number;
  ty: number;
  tz: number;
}): {
  rotation3x3: Matrix3x3;
  homogeneous4x4: Matrix4x4;
} {
  const Rx = rotationX3D(params.rx);
  const Ry = rotationY3D(params.ry);
  const Rz = rotationZ3D(params.rz);
  const R = multiply3x3(Rz, multiply3x3(Ry, Rx));

  const F: Matrix3x3 = [
    [params.reflectYZ ? -1 : 1, 0, 0],
    [0, params.reflectXZ ? -1 : 1, 0],
    [0, 0, params.reflectXY ? -1 : 1],
  ];

  const S: Matrix3x3 = [
    [cleanFloat(params.sx), 0, 0],
    [0, cleanFloat(params.sy), 0],
    [0, 0, cleanFloat(params.sz)],
  ];

  const linear3x3 = multiply3x3(R, multiply3x3(F, S));

  const homogeneous4x4: Matrix4x4 = [
    [linear3x3[0][0], linear3x3[0][1], linear3x3[0][2], cleanFloat(params.tx)],
    [linear3x3[1][0], linear3x3[1][1], linear3x3[1][2], cleanFloat(params.ty)],
    [linear3x3[2][0], linear3x3[2][1], linear3x3[2][2], cleanFloat(params.tz)],
    [0, 0, 0, 1],
  ];

  return { rotation3x3: R, homogeneous4x4 };
}

export function transformPoint3D(m: Matrix4x4, p: Point3D): Point3D {
  const x = cleanFloat(m[0][0] * p.x + m[0][1] * p.y + m[0][2] * p.z + m[0][3]);
  const y = cleanFloat(m[1][0] * p.x + m[1][1] * p.y + m[1][2] * p.z + m[1][3]);
  const z = cleanFloat(m[2][0] * p.x + m[2][1] * p.y + m[2][2] * p.z + m[2][3]);
  return { x, y, z, label: `${p.label}'` };
}

// ---------- General M x N Matrix Calculator ----------

export function createZeroMatrix(rows: number, cols: number): GeneralMatrix {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => 0));
}

export function createIdentityMatrix(size: number): GeneralMatrix {
  return Array.from({ length: size }, (_, i) =>
    Array.from({ length: size }, (_, j) => (i === j ? 1 : 0))
  );
}

export function addMatrices(A: GeneralMatrix, B: GeneralMatrix): CalcResult {
  const rA = A.length;
  const cA = A[0]?.length ?? 0;
  const rB = B.length;
  const cB = B[0]?.length ?? 0;

  if (rA !== rB || cA !== cB) {
    return {
      ok: false,
      error: `Dimension mismatch: Matrix A is ${rA}×${cA} while Matrix B is ${rB}×${cB}. Matrix addition requires identical dimensions.`,
      resultLatex: '',
      stepsLatex: [],
      explanation: 'Two matrices can only be added when they share the exact same number of rows and columns.',
    };
  }

  const res = createZeroMatrix(rA, cA);
  const steps: string[] = [];
  for (let i = 0; i < rA; i++) {
    for (let j = 0; j < cA; j++) {
      res[i][j] = cleanFloat(A[i][j] + B[i][j]);
      steps.push(
        `C_{${i + 1},${j + 1}} = ${formatNumber(A[i][j])} + (${formatNumber(B[i][j])}) = ${formatNumber(res[i][j])}`
      );
    }
  }

  return {
    ok: true,
    resultMatrix: res,
    resultLatex: `A + B = ${generalMatrixToLatex(res)}`,
    stepsLatex: steps,
    explanation: `Added corresponding entries entry-by-entry across two ${rA}×${cA} matrices.`,
  };
}

export function subtractMatrices(A: GeneralMatrix, B: GeneralMatrix): CalcResult {
  const rA = A.length;
  const cA = A[0]?.length ?? 0;
  const rB = B.length;
  const cB = B[0]?.length ?? 0;

  if (rA !== rB || cA !== cB) {
    return {
      ok: false,
      error: `Dimension mismatch: Matrix A is ${rA}×${cA} while Matrix B is ${rB}×${cB}. Matrix subtraction requires identical dimensions.`,
      resultLatex: '',
      stepsLatex: [],
      explanation: 'Two matrices can only be subtracted when they have identical rows and columns.',
    };
  }

  const res = createZeroMatrix(rA, cA);
  const steps: string[] = [];
  for (let i = 0; i < rA; i++) {
    for (let j = 0; j < cA; j++) {
      res[i][j] = cleanFloat(A[i][j] - B[i][j]);
      steps.push(
        `C_{${i + 1},${j + 1}} = ${formatNumber(A[i][j])} - (${formatNumber(B[i][j])}) = ${formatNumber(res[i][j])}`
      );
    }
  }

  return {
    ok: true,
    resultMatrix: res,
    resultLatex: `A - B = ${generalMatrixToLatex(res)}`,
    stepsLatex: steps,
    explanation: `Subtracted each entry of B from the corresponding entry of A.`,
  };
}

export function multiplyMatrices(A: GeneralMatrix, B: GeneralMatrix): CalcResult {
  const rA = A.length;
  const cA = A[0]?.length ?? 0;
  const rB = B.length;
  const cB = B[0]?.length ?? 0;

  if (cA !== rB) {
    return {
      ok: false,
      error: `Invalid dimensions for multiplication: A is ${rA}×${cA} and B is ${rB}×${cB}. Columns of A (${cA}) must equal rows of B (${rB}).`,
      resultLatex: '',
      stepsLatex: [],
      explanation: 'Matrix multiplication AB is defined only when the inner dimensions match.',
    };
  }

  const res = createZeroMatrix(rA, cB);
  const steps: string[] = [];
  for (let i = 0; i < rA; i++) {
    for (let j = 0; j < cB; j++) {
      let sum = 0;
      const terms: string[] = [];
      for (let k = 0; k < cA; k++) {
        sum += A[i][k] * B[k][j];
        terms.push(`(${formatNumber(A[i][k])})(${formatNumber(B[k][j])})`);
      }
      res[i][j] = cleanFloat(sum);
      steps.push(`(AB)_{${i + 1},${j + 1}} = ${terms.join(' + ')} = ${formatNumber(res[i][j])}`);
    }
  }

  return {
    ok: true,
    resultMatrix: res,
    resultLatex: `A \\times B = ${generalMatrixToLatex(res)}`,
    stepsLatex: steps,
    explanation: `Computed dot products of each row of A (${rA}×${cA}) with each column of B (${rB}×${cB}), yielding a ${rA}×${cB} matrix.`,
  };
}

export function scalarMultiplyMatrix(A: GeneralMatrix, k: number): CalcResult {
  const r = A.length;
  const c = A[0]?.length ?? 0;
  const res = createZeroMatrix(r, c);
  const steps: string[] = [];

  for (let i = 0; i < r; i++) {
    for (let j = 0; j < c; j++) {
      res[i][j] = cleanFloat(k * A[i][j]);
      steps.push(
        `(${formatNumber(k)}) \\cdot A_{${i + 1},${j + 1}} = ${formatNumber(k)} \\times ${formatNumber(A[i][j])} = ${formatNumber(res[i][j])}`
      );
    }
  }

  return {
    ok: true,
    resultMatrix: res,
    resultLatex: `${formatNumber(k)}A = ${generalMatrixToLatex(res)}`,
    stepsLatex: steps,
    explanation: `Multiplied every entry of the ${r}×${c} matrix by scalar k = ${formatNumber(k)}.`,
  };
}

export function transposeMatrix(A: GeneralMatrix): CalcResult {
  const r = A.length;
  const c = A[0]?.length ?? 0;
  const res = createZeroMatrix(c, r);
  const steps: string[] = [];

  for (let i = 0; i < r; i++) {
    for (let j = 0; j < c; j++) {
      res[j][i] = cleanFloat(A[i][j]);
    }
  }
  for (let j = 0; j < c; j++) {
    steps.push(
      `\\text{Row } ${j + 1} \\text{ of } A^T = \\text{Column } ${j + 1} \\text{ of } A = [${res[j].map((v) => formatNumber(v)).join(',\\; ')}]`
    );
  }

  return {
    ok: true,
    resultMatrix: res,
    resultLatex: `A^T = ${generalMatrixToLatex(res)}`,
    stepsLatex: steps,
    explanation: `Swapped rows and columns to transform a ${r}×${c} matrix into a ${c}×${r} matrix.`,
  };
}

function detRecursive(M: GeneralMatrix): number {
  const n = M.length;
  if (n === 1) return M[0][0];
  if (n === 2) return M[0][0] * M[1][1] - M[0][1] * M[1][0];
  let total = 0;
  for (let col = 0; col < n; col++) {
    const minor = M.slice(1).map((row) => row.filter((_, j) => j !== col));
    const sign = col % 2 === 0 ? 1 : -1;
    total += sign * M[0][col] * detRecursive(minor);
  }
  return total;
}

export function determinantMatrix(A: GeneralMatrix): CalcResult {
  const r = A.length;
  const c = A[0]?.length ?? 0;
  if (r !== c) {
    return {
      ok: false,
      error: `Determinant is only defined for square matrices. Matrix A has dimensions ${r}×${c}.`,
      resultLatex: '',
      stepsLatex: [],
      explanation: 'Adjust rows and columns so that n × n is square.',
    };
  }

  const det = cleanFloat(detRecursive(A));
  const steps: string[] = [];

  if (r === 1) {
    steps.push(`\\det(A) = ${formatNumber(A[0][0])}`);
  } else if (r === 2) {
    steps.push(
      `\\det(A) = (${formatNumber(A[0][0])})(${formatNumber(A[1][1])}) - (${formatNumber(A[0][1])})(${formatNumber(A[1][0])}) = ${formatNumber(det)}`
    );
  } else {
    const terms: string[] = [];
    for (let col = 0; col < r; col++) {
      const minor = A.slice(1).map((row) => row.filter((_, j) => j !== col));
      const minorDet = cleanFloat(detRecursive(minor));
      const sign = col % 2 === 0 ? '+' : '-';
      terms.push(`${col === 0 ? '' : sign + ' '}(${formatNumber(A[0][col])}) \\cdot ${formatNumber(minorDet)}`);
      steps.push(
        `\\text{Cofactor } C_{1,${col + 1}} = ${col % 2 === 0 ? '+' : '-'} ${formatNumber(A[0][col])} \\det${generalMatrixToLatex(minor)} = ${formatNumber((col % 2 === 0 ? 1 : -1) * A[0][col] * minorDet)}`
      );
    }
    steps.push(`\\det(A) = ${terms.join(' ')} = ${formatNumber(det)}`);
  }

  return {
    ok: true,
    resultScalar: det,
    resultLatex: `\\det(A) = ${formatNumber(det)}`,
    stepsLatex: steps,
    explanation:
      Math.abs(det) < EPSILON
        ? 'Determinant is 0: the matrix is singular (non-invertible) and collapses space onto a lower dimension.'
        : `Determinant is ${formatNumber(det)}: the linear transformation scales oriented area/volume by a factor of ${formatNumber(Math.abs(det))}.`,
  };
}

export function inverseMatrix(A: GeneralMatrix): CalcResult {
  const r = A.length;
  const c = A[0]?.length ?? 0;
  if (r !== c) {
    return {
      ok: false,
      error: `Inverse is only defined for square matrices. Matrix A is ${r}×${c}.`,
      resultLatex: '',
      stepsLatex: [],
      explanation: 'Only square n×n matrices with non-zero determinant have an inverse.',
    };
  }

  const det = cleanFloat(detRecursive(A));
  if (Math.abs(det) < EPSILON) {
    return {
      ok: false,
      error: 'Matrix is singular (det(A) = 0). Therefore, the inverse matrix A⁻¹ does not exist.',
      resultLatex: '\\det(A) = 0 \\implies A^{-1} \\text{ does not exist}',
      stepsLatex: [
        `\\det(A) = 0`,
        `\\text{Because } \\det(A) = 0, \\text{ division by } \\det(A) \\text{ is undefined and columns are linearly dependent.}`,
      ],
      explanation:
        'A matrix has an inverse if and only if its determinant is non-zero. When det(A) = 0, the transformation collapses space and cannot be reversed.',
    };
  }

  const n = r;
  // Gauss-Jordan elimination on [A | I]
  const aug: number[][] = A.map((row, i) => [
    ...row.map((v) => v),
    ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)),
  ]);
  const steps: string[] = [];

  if (n === 2) {
    steps.push(`\\det(A) = (${formatNumber(A[0][0])})(${formatNumber(A[1][1])}) - (${formatNumber(A[0][1])})(${formatNumber(A[1][0])}) = ${formatNumber(det)}`);
    steps.push(
      `A^{-1} = \\frac{1}{${formatNumber(det)}} \\begin{bmatrix} ${formatNumber(A[1][1])} & ${formatNumber(-A[0][1])} \\\\ ${formatNumber(-A[1][0])} & ${formatNumber(A[0][0])} \\end{bmatrix}`
    );
  }

  for (let col = 0; col < n; col++) {
    // Partial pivoting
    let pivotRow = col;
    let maxVal = Math.abs(aug[col][col]);
    for (let row = col + 1; row < n; row++) {
      if (Math.abs(aug[row][col]) > maxVal) {
        maxVal = Math.abs(aug[row][col]);
        pivotRow = row;
      }
    }
    if (maxVal < EPSILON) {
      return {
        ok: false,
        error: 'Matrix is numerically singular. The inverse does not exist.',
        resultLatex: '',
        stepsLatex: [],
        explanation: 'Pivot encountered zero within numerical tolerance.',
      };
    }
    if (pivotRow !== col) {
      [aug[col], aug[pivotRow]] = [aug[pivotRow], aug[col]];
      if (n > 2) steps.push(`R_${col + 1} \\leftrightarrow R_${pivotRow + 1}`);
    }

    const pivot = aug[col][col];
    if (Math.abs(pivot - 1) > EPSILON) {
      for (let j = 0; j < 2 * n; j++) {
        aug[col][j] /= pivot;
      }
      if (n > 2) steps.push(`R_${col + 1} \\leftarrow \\frac{1}{${formatNumber(pivot)}} R_${col + 1}`);
    }

    for (let row = 0; row < n; row++) {
      if (row !== col && Math.abs(aug[row][col]) > EPSILON) {
        const factor = aug[row][col];
        for (let j = 0; j < 2 * n; j++) {
          aug[row][j] -= factor * aug[col][j];
        }
        if (n > 2) {
          steps.push(`R_${row + 1} \\leftarrow R_${row + 1} - (${formatNumber(factor)}) R_${col + 1}`);
        }
      }
    }
  }

  const inv = aug.map((row) => row.slice(n).map((v) => cleanFloat(v)));
  if (n === 2) {
    steps.push(`A^{-1} = ${generalMatrixToLatex(inv)}`);
  } else {
    steps.push(`\\text{Reduced } [A \\mid I] \\to [I \\mid A^{-1}] = ${generalMatrixToLatex(inv)}`);
  }

  return {
    ok: true,
    resultMatrix: inv,
    resultLatex: `A^{-1} = ${generalMatrixToLatex(inv)}`,
    stepsLatex: steps,
    explanation: `Computed A⁻¹ for ${n}×${n} matrix with det(A) = ${formatNumber(det)}, satisfying A × A⁻¹ = I.`,
  };
}

export function rankMatrix(A: GeneralMatrix): CalcResult {
  const rows = A.length;
  const cols = A[0]?.length ?? 0;
  const M = A.map((row) => [...row]);
  const steps: string[] = [];

  let rank = 0;
  let pivotCol = 0;
  for (let r = 0; r < rows && pivotCol < cols; pivotCol++) {
    let maxRow = r;
    for (let i = r + 1; i < rows; i++) {
      if (Math.abs(M[i][pivotCol]) > Math.abs(M[maxRow][pivotCol])) {
        maxRow = i;
      }
    }
    if (Math.abs(M[maxRow][pivotCol]) < EPSILON) {
      continue;
    }
    if (maxRow !== r) {
      [M[r], M[maxRow]] = [M[maxRow], M[r]];
      steps.push(`\\text{Swap } R_${r + 1} \\leftrightarrow R_${maxRow + 1}`);
    }
    const piv = M[r][pivotCol];
    for (let j = pivotCol; j < cols; j++) {
      M[r][j] /= piv;
    }
    for (let i = 0; i < rows; i++) {
      if (i !== r && Math.abs(M[i][pivotCol]) > EPSILON) {
        const factor = M[i][pivotCol];
        for (let j = pivotCol; j < cols; j++) {
          M[i][j] -= factor * M[r][j];
        }
      }
    }
    rank++;
    r++;
  }

  const rref = M.map((row) => row.map((v) => cleanFloat(v)));
  steps.push(`\\text{Row-Reduced Echelon Form (RREF)} = ${generalMatrixToLatex(rref)}`);
  steps.push(`\\text{Number of non-zero pivot rows} = ${rank}`);

  return {
    ok: true,
    resultScalar: rank,
    resultMatrix: rref,
    resultLatex: `\\operatorname{rank}(A) = ${rank}`,
    stepsLatex: steps,
    explanation: `Matrix rank is ${rank} (out of maximum possible ${Math.min(rows, cols)}), representing the dimension of the column space.`,
  };
}
