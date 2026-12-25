import { useState } from 'react';

export default function AiExplanationPanel({ findings, saferStep }) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="bg-surface p-6 rounded-[12px] shadow border border-base">
      <div className="flex items-center justify-between mb-3">
        <h3 className="text-accent font-medium">AI Phishing Analyzer</h3>
        <button
          onClick={() => setExpanded((e) => !e)}
          className="text-primary text-sm hover:underline"
        >
          {expanded ? 'Show less' : 'Show details'}
        </button>
      </div>

      <ul className="list-disc list-inside text-text-h space-y-1 mb-3">
        {findings.map((f, i) => (
          <li key={i}>{f}</li>
        ))}
      </ul>

      {expanded && (
        <div className="bg-card p-4 rounded-[12px] border border-base text-sm mb-3">
          <p className="mb-2">{saferStep}</p>
          <p className="text-xs text-gray-400">
            AI can make mistakes. Treat this as guidance — verify suspicious content using trusted sources.
          </p>
        </div>
      )}
    </div>
  );
}