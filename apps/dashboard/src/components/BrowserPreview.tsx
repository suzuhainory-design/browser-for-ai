import { useState, useEffect } from 'react';

interface BrowserPreviewProps {
  taskId?: string;
  url?: string;
}

export default function BrowserPreview({ taskId, url }: BrowserPreviewProps) {
  const [screenshot, setScreenshot] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!taskId) return;

    // In a real implementation, this would connect to the browser shell
    // For V0.1, we show a placeholder
    setLoading(true);
    setTimeout(() => setLoading(false), 500);
  }, [taskId]);

  return (
    <div className="card">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-sm font-semibold text-gray-700">Browser Preview</h3>
        {url && (
          <span className="text-xs text-gray-400 truncate max-w-xs">{url}</span>
        )}
      </div>
      <div className="bg-gray-100 rounded-lg aspect-video flex items-center justify-center border border-gray-200">
        {loading ? (
          <div className="text-gray-400 text-sm">Loading preview...</div>
        ) : screenshot ? (
          <img src={screenshot} alt="Browser preview" className="w-full h-full object-contain rounded-lg" />
        ) : (
          <div className="text-center">
            <div className="text-gray-300 text-4xl mb-2">
              <svg className="w-16 h-16 mx-auto" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
              </svg>
            </div>
            <p className="text-gray-400 text-sm">No preview available</p>
            <p className="text-gray-300 text-xs mt-1">Start a task to see live preview</p>
          </div>
        )}
      </div>
    </div>
  );
}
