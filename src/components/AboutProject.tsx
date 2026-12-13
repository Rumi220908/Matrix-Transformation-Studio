import { GraduationCap, Layers, Target } from 'lucide-react';

export function AboutProject() {
  const details = [
    { label: 'Project Title', value: 'Matrix Transformation Studio' },
    { label: 'Academic Subject', value: 'Linear Algebra and Multivariable Calculus' },
    { label: 'Project Category', value: 'Interactive Mathematical Visualization' },
  ];

  const placeholders = [
    { label: 'Student Name', value: '[Enter Student Name]' },
    { label: 'College Name', value: '[Enter College / Institution Name]' },
    { label: 'Department', value: '[Enter Engineering / Mathematics Department]' },
    { label: 'Academic Year', value: '[Enter Academic Year, e.g. First Year B.Tech / B.E.]' },
    { label: 'Project Guide', value: '[Enter Faculty Guide Name]' },
  ];

  return (
    <div className="space-y-6 pb-8 max-w-4xl">
      <div>
        <h2 className="text-2xl font-bold text-slate-900 dark:text-white">
          About Project
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Academic exhibition profile and mathematical visualization architecture.
        </p>
      </div>

      {/* Core Academic Metadata */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-5">
        <div className="flex items-center gap-2.5 text-cyan-600 dark:text-cyan-400">
          <GraduationCap className="w-5 h-5" />
          <h3 className="text-lg font-semibold text-slate-900 dark:text-white">
            Matrix Transformation Studio
          </h3>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {details.map((item) => (
            <div
              key={item.label}
              className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 space-y-1"
            >
              <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
                {item.label}
              </div>
              <div className="text-sm font-semibold text-slate-900 dark:text-white">
                {item.value}
              </div>
            </div>
          ))}
        </div>

        <div className="p-4 rounded-xl border border-cyan-500/25 bg-cyan-500/5 space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-cyan-700 dark:text-cyan-400">
            <Target className="w-4 h-4" />
            <span>Project Objective</span>
          </div>
          <p className="text-sm sm:text-base text-slate-700 dark:text-slate-200 leading-relaxed">
            To demonstrate how matrices perform geometric transformations and how linear algebra is
            applied in modern engineering and technology.
          </p>
        </div>
      </div>

      {/* Student & Institution Placeholders */}
      <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#0D1424] p-6 space-y-4">
        <div className="flex items-center gap-2.5 text-purple-600 dark:text-purple-400">
          <Layers className="w-5 h-5" />
          <h3 className="text-base font-semibold text-slate-900 dark:text-white">
            Exhibition Team &amp; Institution Details
          </h3>
        </div>
        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {placeholders.map((p) => (
            <div
              key={p.label}
              className="py-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-sm"
            >
              <span className="font-medium text-slate-600 dark:text-slate-400">
                {p.label}
              </span>
              <span className="font-mono text-slate-900 dark:text-slate-200">
                {p.value}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
