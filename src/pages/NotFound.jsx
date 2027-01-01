import { Link } from 'react-router-dom';
import { Home } from 'lucide-react';
import Button from '../components/common/Button';

export default function NotFound() {
  return (
    <div className="min-h-screen bg-canvas flex items-center justify-center p-6">
      <div className="card max-w-md w-full p-10 text-center space-y-4">
        <p className="text-6xl font-extrabold text-brand">404</p>
        <h1 className="text-xl font-bold text-ink">Page not found</h1>
        <p className="text-sm text-ink-secondary">
          The page you are looking for does not exist or has been moved.
        </p>
        <div className="pt-2">
          <Link to="/">
            <Button icon={Home}>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
