import { useMemo } from 'react';
// Ensure MathJax global config is set before importing the self-contained TeX-to-SVG bundle
if (typeof window !== 'undefined') {
  const win = window as unknown as Record<string, unknown>;
  if (!win.MathJax) {
    win.MathJax = {
      tex: {
        inlineMath: [
          ['$', '$'],
          ['\\(', '\\)'],
        ],
      },
      svg: {
        fontCache: 'none',
      },
      startup: {
        typeset: false,
      },
    };
  }
}

import 'mathjax-full/es5/tex-svg.js';

interface MathFormulaProps {
  tex: string;
  display?: boolean;
  className?: string;
}

interface MathJaxApi {
  tex2svg?: (tex: string, options?: { display?: boolean }) => HTMLElement;
}

export function MathFormula({ tex, display = false, className = '' }: MathFormulaProps) {
  const svgMarkup = useMemo(() => {
    try {
      const mj = (window as unknown as { MathJax?: MathJaxApi }).MathJax;
      if (mj && typeof mj.tex2svg === 'function') {
        const node = mj.tex2svg(tex, { display });
        return node.innerHTML;
      }
    } catch {
      // Fallback to readable monospace string if TeX fails
    }
    return '';
  }, [tex, display]);

  if (!svgMarkup) {
    return (
      <span className={`font-mono text-sm ${className}`}>
        {tex}
      </span>
    );
  }

  return (
    <span
      className={`${display ? 'mathjax-block block' : 'mathjax-inline inline-block'} ${className}`}
      // Safe: svgMarkup is strictly generated internally by MathJax tex2svg from sanitized math strings
      dangerouslySetInnerHTML={{ __html: svgMarkup }}
    />
  );
}
