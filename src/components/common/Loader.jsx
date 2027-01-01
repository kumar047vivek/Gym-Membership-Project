import { Loader2 } from 'lucide-react';

export default function Loader({ label = 'Loading...', fullScreen = false, className = '' }) {
  const content = (
    <div className={`flex flex-col items-center justify-center gap-3 text-ink-secondary ${className}`}>
      <Loader2 className="w-7 h-7 text-brand animate-spin" />
      {label && <p className="text-sm font-medium">{label}</p>}
    </div>
  );

  if (fullScreen) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center bg-canvas">
        {content}
      </div>
    );
  }

  return <div className="py-12">{content}</div>;
}
