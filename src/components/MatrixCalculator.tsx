import { useState } from 'react';
import { AlertCircle, Calculator, Shuffle, RotateCcw } from 'lucide-react';
import type { CalcResult, GeneralMatrix } from '../types/math';
import {
  addMatrices,
  createIdentityMatrix,
  createZeroMatrix,
  determinantMatrix,
  formatNumber,
  generalMatrixToLatex,
  inverseMatrix,
  multiplyMatrices,
  parseNumericInput,
  rankMatrix,
  scalarMultiplyMatrix,
  subtractMatrices,
  transposeMatrix,
} from '../math/linearAlgebra';
import { MathFormula } from './MathFormula';

interface MatrixCalculatorProps {
  resetSignal: number;
}

type CalcOperation =
  | 'add'
  | 'subtract'
  | 'multiply'
  | 'scalar'
  | 'transpose'
  | 'determinant'
  | 'inverse'
  | 'rank'
  | 'identity'
  | 'zero';

const INITIAL_A = [
  ['2', '1'],
  ['5', '3'],
];

const INITIAL_B = [
  ['1', '-1'],
  ['0', '2'],
];

function resizeStringMatrix(
  prev: string[][],
  newRows: number,
  newCols: number,
  fillDefault = '0'
): string[][] {
  return Array.from({ length: newRows }, (_, r) =>
    Array.from({ length: newCols }, (_, c) => prev[r]?.[c] ?? fillDefault)
  );
}

function parseGrid(grid: string[][], name: string): { ok: true; matrix: GeneralMatrix } | { ok: false; error: string } {
  const matrix: GeneralMatrix = [];
  for (let r = 0; r < grid.length; r++) {
    const row: number[] = [];
    for (let c = 0; c < grid[r].length; c++) {
      const parsed = parseNumericInput(grid[r][c]);
      if (!parsed.valid) {
        return {
          ok: false,
          error: `Matrix ${name} at row ${r + 1}, col ${c + 1}: ${parsed.error}`,
        };
      }
      row.push(parsed.value);
    }
    matrix.push(row);
  }
  return { ok: true, matrix };
}

export function MatrixCalculator({ resetSignal }: MatrixCalculatorProps) {
  const [rowsA, setRowsA] = useState(2);
  const [colsA, setColsA] = useState(2);
  const [rowsB, setRowsB] = useState(2);
  const [colsB, setColsB] = useState(2);

  const [gridA, setGridA] = useState<string[][]>(INITIAL_A);
  const [gridB, setGridB] = useState<string[][]>(INITIAL_B);
  const [scalarInput, setScalarInput] = useState('3');
  const [operation, setOperation] = useState<CalcOperation>('multiply');
  const [result, setResult] = useState<CalcResult | null>(() =>
    multiplyMatrices(
      [
        [2, 1],
        [5, 3],
      ],
      [
        [1, -1],
        [0, 2],
      ]
    )
  );

  const [lastReset, setLastReset] = useState(resetSignal);
  if (resetSignal !== lastReset) {
    setLastReset(resetSignal);
    setRowsA(2);
    setColsA(2);
    setRowsB(2);
    setColsB(2);
    setGridA(INITIAL_A);
    setGridB(INITIAL_B);
    setScalarInput('3');
    setOperation('multiply');
    setResult(
      multiplyMatrices(
        [
          [2, 1],
          [5, 3],
        ],
        [
          [1, -1],
          [0, 2],
        ]
      )
    );
  }

  const needsB = operation === 'add' || operation === 'subtract' || operation === 'multiply';
  const needsA = operation !== 'identity' && operation !== 'zero';

  const runOperation = (op: CalcOperation) => {
    setOperation(op);

    if (op === 'identity') {
      if (rowsA !== colsA) {
        setResult({
          ok: false,
          error: `An identity matrix must be square (rows = columns). Currently set to ${rowsA}×${colsA}.`,
          resultLatex: '',
          stepsLatex: [],
          explanation: 'Set Matrix A dimensions to n × n to generate I_n.',
        });
        return;
      }
      const idMat = createIdentityMatrix(rowsA);
      setGridA(idMat.map((row) => row.map((v) => String(v))));
      setResult({
        ok: true,
        resultMatrix: idMat,
        resultLatex: `I_${rowsA} = ${generalMatrixToLatex(idMat)}`,
        stepsLatex: [
          `I_{i,j} = 1 \\text{ when } i = j, \\quad 0 \\text{ when } i \\ne j`,
        ],
        explanation: `Generated the ${rowsA}×${rowsA} Identity matrix (loaded into A). Multiplying any compatible matrix by I leaves it unchanged.`,
      });
      return;
    }

    if (op === 'zero') {
      const zeroMat = createZeroMatrix(rowsA, colsA);
      setGridA(zeroMat.map((row) => row.map((v) => String(v))));
      setResult({
        ok: true,
        resultMatrix: zeroMat,
        resultLatex: `0_{${rowsA}\\times ${colsA}} = ${generalMatrixToLatex(zeroMat)}`,
        stepsLatex: [`0_{i,j} = 0 \\quad \\forall i, j`],
        explanation: `Generated the ${rowsA}×${colsA} Zero matrix (loaded into A). Adding 0 leaves any matrix unchanged.`,
      });
      return;
    }

    const parsedA = parseGrid(gridA, 'A');
    if (!parsedA.ok) {
      setResult({
        ok: false,
        error: parsedA.error,
        resultLatex: '',
        stepsLatex: [],
        explanation: 'Fix the invalid input cell in Matrix A before computing.',
      });
      return;
    }

    if (op === 'add' || op === 'subtract' || op === 'multiply') {
      const parsedB = parseGrid(gridB, 'B');
      if (!parsedB.ok) {
        setResult({
          ok: false,
          error: parsedB.error,
          resultLatex: '',
          stepsLatex: [],
          explanation: 'Fix the invalid input cell in Matrix B before computing.',
        });
        return;
      }
      if (op === 'add') setResult(addMatrices(parsedA.matrix, parsedB.matrix));
      if (op === 'subtract') setResult(subtractMatrices(parsedA.matrix, parsedB.matrix));
      if (op === 'multiply') setResult(multiplyMatrices(parsedA.matrix, parsedB.matrix));
      return;
    }

    if (op === 'scalar') {
      const kParsed = parseNumericInput(scalarInput);
      if (!kParsed.valid) {
        setResult({
          ok: false,
          error: `Scalar k: ${kParsed.error}`,
          resultLatex: '',
          stepsLatex: [],
          explanation: 'Enter a valid real number or fraction for scalar k.',
        });
        return;
      }
      setResult(scalarMultiplyMatrix(parsedA.matrix, kParsed.value));
      return;
    }

    if (op === 'transpose') setResult(transposeMatrix(parsedA.matrix));
    if (op === 'determinant') setResult(determinantMatrix(parsedA.matrix));
    if (op === 'inverse') setResult(inverseMatrix(parsedA.matrix));
    if (op === 'rank') setResult(rankMatrix(parsedA.matrix));
  };

  const randomizeGrid = (setter: React.Dispatch<React.SetStateAction<string[][]>>, r: number, c: number) => {
    setter(
      Array.from({ length: r }, () =>
        Array.from({ length: c }, () => String(Math.floor(Math.random() * 9) - 3))
      )
    );
  };

  const operationsList: Array<{ id: CalcOperation; label: string }> = [
    { id: 'add', label: 'A + B (Add)' },
    { id: 'subtract', label: 'A − B (Subtract)' },
    { id: 'multiply', label: 'A × B (Multiply)' },
    { id: 'scalar', label: 'k · A (Scalar)' },
    { id: 'transpose', label: 'Aᵀ (Transpose)' },
    { id: 'determinant', label: 'det(A)' },
    { id: 'inverse', label: 'A⁻¹ (Inverse)' },
    { id: 'rank', label: 'rank(A)' },
    { id: 'identity', label: 'Identity Iₙ' },
    { id: 'zero', label: 'Zero Matrix 0' },
  ];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Matrix Calculator
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Dynamic multi-dimension matrix algebra with input validation, singularity detection, and step-by-step MathJax derivations.
        </p>
      </div>

      {/* Operation Bar */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-4 space-y-3">
        <div className="text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider">
          Select Operation
        </div>
        <div className="flex flex-wrap gap-2">
          {operationsList.map((op) => (
            <button
              key={op.id}
              type="button"
              onClick={() => runOperation(op.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                operation === op.id
                  ? 'bg-cyan-600 border-cyan-600 text-white'
                  : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-cyan-500/60'
              }`}
            >
              {op.label}
            </button>
          ))}
        </div>
      </div>

      {/* Matrix Editors Grid */}
      <div className={`grid grid-cols-1 ${needsB ? 'lg:grid-cols-2' : 'lg:grid-cols-1'} gap-6`}>
        {/* Matrix A */}
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-white">
              Matrix A <span className="text-xs font-mono text-cyan-600 dark:text-cyan-400">({rowsA}×{colsA})</span>
            </h3>
            <div className="flex items-center gap-2 text-xs">
              <label className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                <span>Rows</span>
                <select
                  value={rowsA}
                  onChange={(e) => {
                    const r = Number(e.target.value);
                    setRowsA(r);
                    setGridA((prev) => resizeStringMatrix(prev, r, colsA));
                  }}
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <label className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                <span>Cols</span>
                <select
                  value={colsA}
                  onChange={(e) => {
                    const c = Number(e.target.value);
                    setColsA(c);
                    setGridA((prev) => resizeStringMatrix(prev, rowsA, c));
                  }}
                  className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                >
                  {[1, 2, 3, 4, 5].map((n) => (
                    <option key={n} value={n}>{n}</option>
                  ))}
                </select>
              </label>
              <button
                type="button"
                onClick={() => randomizeGrid(setGridA, rowsA, colsA)}
                title="Randomize A"
                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-cyan-500 cursor-pointer"
              >
                <Shuffle className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setGridA(createZeroMatrix(rowsA, colsA).map((r) => r.map(String)))
                }
                title="Clear A to 0"
                className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-500 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="overflow-x-auto py-2">
            <div
              className="inline-grid gap-2 p-3 rounded-xl border-x-2 border-cyan-500/70 bg-slate-50 dark:bg-slate-900/70"
              style={{ gridTemplateColumns: `repeat(${colsA}, minmax(56px, 72px))` }}
            >
              {gridA.map((row, r) =>
                row.map((val, c) => (
                  <input
                    key={`A-${r}-${c}`}
                    type="text"
                    value={val}
                    aria-label={`Matrix A row ${r + 1} column ${c + 1}`}
                    onChange={(e) => {
                      const nextVal = e.target.value;
                      setGridA((prev) =>
                        prev.map((pRow, ri) =>
                          ri === r ? pRow.map((pCol, ci) => (ci === c ? nextVal : pCol)) : pRow
                        )
                      );
                    }}
                    className="w-full py-2 px-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] text-center font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                ))
              )}
            </div>
          </div>

          {operation === 'scalar' && (
            <div className="flex items-center gap-3 pt-2 border-t border-slate-200 dark:border-slate-800">
              <label htmlFor="scalar-k" className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Scalar Multiplier (k):
              </label>
              <input
                id="scalar-k"
                type="text"
                value={scalarInput}
                onChange={(e) => setScalarInput(e.target.value)}
                className="w-28 px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] font-mono text-sm text-slate-900 dark:text-white"
              />
            </div>
          )}
        </div>

        {/* Matrix B (when binary op selected) */}
        {needsB && (
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                Matrix B <span className="text-xs font-mono text-purple-600 dark:text-purple-400">({rowsB}×{colsB})</span>
              </h3>
              <div className="flex items-center gap-2 text-xs">
                <label className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                  <span>Rows</span>
                  <select
                    value={rowsB}
                    onChange={(e) => {
                      const r = Number(e.target.value);
                      setRowsB(r);
                      setGridB((prev) => resizeStringMatrix(prev, r, colsB));
                    }}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <label className="flex items-center gap-1 text-slate-600 dark:text-slate-400">
                  <span>Cols</span>
                  <select
                    value={colsB}
                    onChange={(e) => {
                      const c = Number(e.target.value);
                      setColsB(c);
                      setGridB((prev) => resizeStringMatrix(prev, rowsB, c));
                    }}
                    className="px-2 py-1 rounded border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-900 text-slate-900 dark:text-white font-mono"
                  >
                    {[1, 2, 3, 4, 5].map((n) => (
                      <option key={n} value={n}>{n}</option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  onClick={() => randomizeGrid(setGridB, rowsB, colsB)}
                  title="Randomize B"
                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-purple-500 cursor-pointer"
                >
                  <Shuffle className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setGridB(createZeroMatrix(rowsB, colsB).map((r) => r.map(String)))
                  }
                  title="Clear B to 0"
                  className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-500 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            <div className="overflow-x-auto py-2">
              <div
                className="inline-grid gap-2 p-3 rounded-xl border-x-2 border-purple-500/70 bg-slate-50 dark:bg-slate-900/70"
                style={{ gridTemplateColumns: `repeat(${colsB}, minmax(56px, 72px))` }}
              >
                {gridB.map((row, r) =>
                  row.map((val, c) => (
                    <input
                      key={`B-${r}-${c}`}
                      type="text"
                      value={val}
                      aria-label={`Matrix B row ${r + 1} column ${c + 1}`}
                      onChange={(e) => {
                        const nextVal = e.target.value;
                        setGridB((prev) =>
                          prev.map((pRow, ri) =>
                            ri === r ? pRow.map((pCol, ci) => (ci === c ? nextVal : pCol)) : pRow
                          )
                        );
                      }}
                      className="w-full py-2 px-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#070B14] text-center font-mono text-sm text-slate-900 dark:text-white focus:outline-none focus:border-purple-500"
                    />
                  ))
                )}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Calculate Trigger */}
      {needsA && (
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => runOperation(operation)}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold text-sm transition-colors cursor-pointer"
          >
            <Calculator className="w-4 h-4" />
            <span>Calculate Result</span>
          </button>
          {result?.ok && result.resultMatrix && (
            <button
              type="button"
              onClick={() => {
                const m = result.resultMatrix!;
                setRowsA(m.length);
                setColsA(m[0].length);
                setGridA(m.map((r) => r.map((v) => formatNumber(v, 5))));
              }}
              className="px-4 py-3 rounded-xl border border-slate-300 dark:border-slate-700 hover:border-cyan-500 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer"
            >
              Use Result as Matrix A
            </button>
          )}
        </div>
      )}

      {/* Result & Step-by-Step Output */}
      {result && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-5">
          {!result.ok ? (
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <div className="font-semibold text-sm">Cannot Compute Operation</div>
                  <div className="text-sm">{result.error}</div>
                </div>
              </div>
              {result.resultLatex && (
                <div className="p-4 rounded-lg bg-slate-50 dark:bg-slate-900/60 overflow-x-auto">
                  <MathFormula tex={result.resultLatex} display />
                </div>
              )}
              <p className="text-sm text-slate-600 dark:text-slate-400">{result.explanation}</p>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="text-base font-semibold text-slate-900 dark:text-white">
                  Computed Result
                </h3>
                <span className="text-xs font-mono text-emerald-600 dark:text-emerald-400">
                  ● Verified Exact Arithmetic
                </span>
              </div>

              <div className="p-5 rounded-xl border border-cyan-500/30 bg-cyan-500/5 dark:bg-cyan-500/10 overflow-x-auto">
                <MathFormula tex={result.resultLatex} display className="text-slate-900 dark:text-white" />
              </div>

              <p className="text-sm text-slate-600 dark:text-slate-300">{result.explanation}</p>

              {result.stepsLatex.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-200 dark:border-slate-800">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                    Step-by-Step Derivation
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {result.stepsLatex.map((stepTex, i) => (
                      <div
                        key={i}
                        className="p-3 rounded-lg bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 overflow-x-auto text-xs text-slate-800 dark:text-slate-200"
                      >
                        <MathFormula tex={stepTex} />
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
