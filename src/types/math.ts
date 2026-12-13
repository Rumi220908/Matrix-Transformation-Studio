export type ModuleId =
  | 'home'
  | 'studio'
  | 'calculator'
  | 'transform3d'
  | 'eigen'
  | 'applications'
  | 'learn'
  | 'challenges'
  | 'about';

export type Shape2DType =
  | 'point'
  | 'line'
  | 'triangle'
  | 'square'
  | 'rectangle'
  | 'pentagon'
  | 'custom';

export interface Point2D {
  x: number;
  y: number;
  label: string;
}

export interface Point3D {
  x: number;
  y: number;
  z: number;
  label: string;
}

export type Matrix2x2 = [[number, number], [number, number]];
export type Matrix3x3 = [
  [number, number, number],
  [number, number, number],
  [number, number, number]
];
export type Matrix4x4 = [
  [number, number, number, number],
  [number, number, number, number],
  [number, number, number, number],
  [number, number, number, number]
];

export type GeneralMatrix = number[][];

export type TransformationCategory =
  | 'rotation'
  | 'scaling'
  | 'reflection'
  | 'shearing'
  | 'custom';

export interface VertexCalculationStep {
  label: string;
  original: Point2D;
  transformed: Point2D;
  xFormula: string;
  yFormula: string;
}

export interface EigenAnalysis2x2 {
  trace: number;
  determinant: number;
  discriminant: number;
  characteristicLatex: string;
  kind: 'real-distinct' | 'real-repeated-diagonalizable' | 'real-repeated-defective' | 'complex';
  eigenvalues: Array<{
    real: number;
    imag: number;
    latex: string;
  }>;
  eigenvectors: Array<{
    x: number;
    y: number;
    imagX?: number;
    imagY?: number;
    lambdaReal: number;
    lambdaImag: number;
    latex: string;
  }>;
  explanation: string;
}

export interface CalcResult {
  ok: boolean;
  error?: string;
  resultMatrix?: GeneralMatrix;
  resultScalar?: number;
  resultLatex: string;
  stepsLatex: string[];
  explanation: string;
}
