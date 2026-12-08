import { Loader2 } from 'lucide-react';

export function Loader({ fullPage = false }) {
    return (
        <div
            className={`flex items-center justify-center ${fullPage ? 'min-h-[60vh]' : 'py-16'}`}
            role="status"
            aria-label="Loading"
        >
            <Loader2 className="h-8 w-8 animate-spin text-hotel-gold" />
        </div>
    );
}

export function ErrorMessage({ message }) {
    return (
        <div className="mx-auto max-w-xl px-4 py-16 text-center">
            <p className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                {message || 'Something went wrong.'}
            </p>
        </div>
    );
}

export function EmptyState({ message }) {
    return (
        <p className="py-16 text-center text-hotel-charcoal/60">{message || 'Nothing to show yet.'}</p>
    );
}