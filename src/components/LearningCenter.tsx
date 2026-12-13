import { useState } from 'react';
import { BookOpen, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { MathFormula } from './MathFormula';

interface TopicItem {
  id: string;
  title: string;
  summary: string;
  formulaTex: string;
  exampleTitle: string;
  exampleTex: string;
  visualCaption: string;
  commonMistake: string;
}

const TOPICS: TopicItem[] = [
  {
    id: 'intro',
    title: '01. Introduction to Matrices',
    summary:
      'A matrix is a rectangular array of numbers arranged in m rows and n columns. Each entry aᵢⱼ sits at row i and column j, representing coefficients of linear equations, pixel intensities, or geometric basis vectors.',
    formulaTex: 'A_{m\\times n} = \\begin{bmatrix} a_{11} & a_{12} & \\cdots & a_{1n} \\\\ a_{21} & a_{22} & \\cdots & a_{2n} \\\\ \\vdots & \\vdots & \\ddots & \\vdots \\\\ a_{m1} & a_{m2} & \\cdots & a_{mn} \\end{bmatrix}',
    exampleTitle: '2×3 Matrix Indexing',
    exampleTex: 'A = \\begin{bmatrix} 4 & -1 & 7 \\\\ 0 & 5 & 2 \\end{bmatrix}, \\quad a_{1,3} = 7,\\; a_{2,2} = 5',
    visualCaption: 'Rows run horizontally (i = 1..m) and columns run vertically (j = 1..n). Always state dimensions as Rows × Columns.',
    commonMistake: 'Reversing row and column order: a₂₁ refers to Row 2, Column 1 — not Row 1, Column 2.',
  },
  {
    id: 'types',
    title: '02. Types of Matrices',
    summary:
      'Special matrix structures simplify engineering computations: Square matrices (n×n), Identity matrix I (1s on main diagonal, acts like the number 1), Diagonal matrices, Zero matrices, and Symmetric matrices (Aᵀ = A).',
    formulaTex: 'I_3 = \\begin{bmatrix} 1 & 0 & 0 \\\\ 0 & 1 & 0 \\\\ 0 & 0 & 1 \\end{bmatrix}, \\quad D = \\begin{bmatrix} d_1 & 0 \\\\ 0 & d_2 \\end{bmatrix}, \\quad A^T = A',
    exampleTitle: 'Identity Property',
    exampleTex: 'I_2 \\begin{bmatrix} x \\\\ y \\end{bmatrix} = \\begin{bmatrix} 1 & 0 \\\\ 0 & 1 \\end{bmatrix} \\begin{bmatrix} x \\\\ y \\end{bmatrix} = \\begin{bmatrix} x \\\\ y \\end{bmatrix}',
    visualCaption: 'An Identity matrix leaves every vector and polygon completely unchanged in space.',
    commonMistake: 'Assuming an Identity matrix exists for non-square dimensions. Identity matrices are strictly square n×n.',
  },
  {
    id: 'multiplication',
    title: '03. Matrix Multiplication',
    summary:
      'To multiply A (m×p) by B (p×n), take the dot product of each row of A with each column of B. Multiplication represents composition of linear transformations and is generally NOT commutative (AB ≠ BA).',
    formulaTex: '(AB)_{i,j} = \\sum_{k=1}^{p} A_{i,k} B_{k,j}',
    exampleTitle: '2×2 Product Example',
    exampleTex: '\\begin{bmatrix} 1 & 2 \\\\ 0 & 3 \\end{bmatrix} \\begin{bmatrix} 4 & 1 \\\\ 2 & -1 \\end{bmatrix} = \\begin{bmatrix} 1(4)+2(2) & 1(1)+2(-1) \\\\ 0(4)+3(2) & 0(1)+3(-1) \\end{bmatrix} = \\begin{bmatrix} 8 & -1 \\\\ 6 & -3 \\end{bmatrix}',
    visualCaption: 'Inner dimensions must match: (m × p) · (p × n) yields an (m × n) matrix.',
    commonMistake: 'Multiplying entries element-by-element like addition, or assuming A × B equals B × A.',
  },
  {
    id: 'determinant',
    title: '04. Determinants',
    summary:
      'The determinant det(A) is a single scalar measuring how a square matrix scales area (2D) or volume (3D). A negative determinant indicates orientation reversal (like a mirror reflection).',
    formulaTex: '\\det\\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix} = ad - bc',
    exampleTitle: 'Area Scaling Factor',
    exampleTex: '\\det\\begin{bmatrix} 3 & 1 \\\\ 0 & 2 \\end{bmatrix} = (3)(2) - (1)(0) = 6',
    visualCaption: 'A unit square of area 1 transforms into a parallelogram of area |det(A)| = 6.',
    commonMistake: 'Forgetting the minus sign in ad − bc or attempting to take the determinant of a non-square matrix.',
  },
  {
    id: 'inverse',
    title: '05. Inverse Matrices',
    summary:
      'The inverse A⁻¹ undoes the transformation of A such that A A⁻¹ = A⁻¹ A = I. A square matrix is invertible if and only if det(A) ≠ 0.',
    formulaTex: 'A^{-1} = \\frac{1}{ad - bc} \\begin{bmatrix} d & -b \\\\ -c & a \\end{bmatrix} \\quad (\\text{when } ad - bc \\ne 0)',
    exampleTitle: 'Inverting a 2×2 Matrix',
    exampleTex: 'A = \\begin{bmatrix} 2 & 1 \\\\ 5 & 3 \\end{bmatrix}, \\; \\det(A)=1 \\implies A^{-1} = \\begin{bmatrix} 3 & -1 \\\\ -5 & 2 \\end{bmatrix}',
    visualCaption: 'If det(A) = 0, space is flattened onto a line or point and cannot be uniquely reversed.',
    commonMistake: 'Trying to invert a singular matrix (det = 0), or forgetting to negate b and c while swapping a and d.',
  },
  {
    id: 'linear-transforms',
    title: '06. Linear Transformations',
    summary:
      'A mapping T(v) = Av preserves vector addition and scalar multiplication, keeping the origin fixed and grid lines parallel and evenly spaced. The columns of A tell you directly where the basis vectors î and ĵ land!',
    formulaTex: 'T\\begin{bmatrix} x \\\\ y \\end{bmatrix} = x \\begin{bmatrix} a \\\\ c \\end{bmatrix} + y \\begin{bmatrix} b \\\\ d \\end{bmatrix} = \\begin{bmatrix} a & b \\\\ c & d \\end{bmatrix} \\begin{bmatrix} x \\\\ y \\end{bmatrix}',
    exampleTitle: '90° Anticlockwise Rotation',
    exampleTex: 'R(90^\\circ) = \\begin{bmatrix} 0 & -1 \\\\ 1 & 0 \\end{bmatrix} \\implies \\hat{\\imath} \\to \\begin{bmatrix} 0 \\\\ 1 \\end{bmatrix},\\; \\hat{\\jmath} \\to \\begin{bmatrix} -1 \\\\ 0 \\end{bmatrix}',
    visualCaption: 'Column 1 of A is the destination of î = (1,0); Column 2 is the destination of ĵ = (0,1).',
    commonMistake: 'Applying transformations in left-to-right order instead of right-to-left: T₂ after T₁ is T₂(T₁v) = (T₂T₁)v.',
  },
  {
    id: 'eigen',
    title: '07. Eigenvalues & Eigenvectors',
    summary:
      'An eigenvector v is a nonzero vector whose direction does not rotate under transformation A; it only scales by a scalar eigenvalue λ. They are found by solving det(A − λI) = 0.',
    formulaTex: 'A v = \\lambda v \\iff (A - \\lambda I)v = 0 \\implies \\det(A - \\lambda I) = 0',
    exampleTitle: 'Solving for λ',
    exampleTex: 'A = \\begin{bmatrix} 3 & 1 \\\\ 1 & 3 \\end{bmatrix} \\implies (3-\\lambda)^2 - 1 = 0 \\implies \\lambda_1 = 4,\\; \\lambda_2 = 2',
    visualCaption: 'Eigenvectors act as the principal axes along which a transformation purely stretches or compresses.',
    commonMistake: 'Thinking the zero vector v = 0 counts as an eigenvector, or forgetting that rotation matrices can have complex eigenvalues.',
  },
];

export function LearningCenter() {
  const [selectedId, setSelectedId] = useState(TOPICS[0].id);
  const active = TOPICS.find((t) => t.id === selectedId) ?? TOPICS[0];

  return (
    <div className="space-y-6 pb-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          Learning Center for Engineering Mathematics
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Structured study modules covering formulas, worked examples, geometric intuition, and common exam mistakes.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Topic Selector List */}
        <div className="lg:col-span-4 space-y-2">
          {TOPICS.map((topic) => (
            <button
              key={topic.id}
              type="button"
              onClick={() => setSelectedId(topic.id)}
              className={`w-full text-left px-4 py-3 rounded-xl border text-sm font-medium transition-colors cursor-pointer ${
                selectedId === topic.id
                  ? 'bg-cyan-600/15 border-cyan-500 text-cyan-700 dark:text-cyan-300'
                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-700'
              }`}
            >
              {topic.title}
            </button>
          ))}
        </div>

        {/* Active Topic Detail */}
        <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-cyan-600 dark:text-cyan-400" />
            <h3 className="text-xl font-bold text-slate-900 dark:text-white">
              {active.title}
            </h3>
          </div>

          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
            {active.summary}
          </p>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Mathematical Formula
            </div>
            <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 overflow-x-auto">
              <MathFormula tex={active.formulaTex} display />
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold uppercase tracking-wider text-cyan-600 dark:text-cyan-400">
              Worked Example: {active.exampleTitle}
            </div>
            <div className="p-4 rounded-xl bg-cyan-500/5 dark:bg-cyan-500/10 border border-cyan-500/25 overflow-x-auto">
              <MathFormula tex={active.exampleTex} display />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <CheckCircle2 className="w-4 h-4" />
                <span>Geometric Intuition</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {active.visualCaption}
              </p>
            </div>

            <div className="p-4 rounded-xl border border-amber-500/30 bg-amber-500/5 space-y-1.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-amber-700 dark:text-amber-400">
                <AlertTriangle className="w-4 h-4" />
                <span>Common Mistake to Avoid</span>
              </div>
              <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                {active.commonMistake}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
