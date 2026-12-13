import React from 'react';
import { getHighlightSegments } from '../utils/search';

interface HighlightTextProps {
  text: string;
  terms: string[];
}

export const HighlightText: React.FC<HighlightTextProps> = ({ text, terms }) => {
  if (!terms || terms.length === 0) {
    return <>{text}</>;
  }

  const segments = getHighlightSegments(text, terms);
  return (
    <>
      {segments.map((seg, idx) =>
        seg.isMatch ? (
          <mark
            key={idx}
            className="bg-emerald-500/25 dark:bg-emerald-400/25 text-emerald-900 dark:text-emerald-200 rounded px-0.5 font-semibold"
          >
            {seg.text}
          </mark>
        ) : (
          <React.Fragment key={idx}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
};
