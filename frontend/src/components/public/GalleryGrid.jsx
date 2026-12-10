import { useCallback, useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, X } from 'lucide-react';

export default function GalleryGrid({ images }) {
    const [selected, setSelected] = useState(null);
    const count = images.length;

    const close = useCallback(() => setSelected(null), []);
    const step = useCallback(
        (direction) => setSelected((current) => (current === null ? null : (current + direction + count) % count)),
        [count]
    );

    useEffect(() => {
        if (selected === null) return undefined;

        const onKeyDown = (event) => {
            if (event.key === 'Escape') close();
            if (event.key === 'ArrowLeft') step(-1);
            if (event.key === 'ArrowRight') step(1);
        };

        document.addEventListener('keydown', onKeyDown);
        document.body.style.overflow = 'hidden';
        return () => {
            document.removeEventListener('keydown', onKeyDown);
            document.body.style.overflow = '';
        };
    }, [selected, close, step]);

    const current = selected !== null ? images[selected] : null;

    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {images.map((image, i) => (
                    <button
                        key={image.id}
                        type="button"
                        onClick={() => setSelected(i)}
                        className="group relative aspect-[4/3] overflow-hidden rounded-2xl bg-hotel-beige shadow-xs"
                        aria-label={`View ${image.title || image.altText || 'photo'}`}
                    >
                        <img
                            src={image.imageUrl}
                            alt={image.altText || image.title || 'Hotel photo'}
                            loading="lazy"
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                        />
                        {image.title && (
                            <span className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/70 to-transparent px-3 pb-2 pt-8 text-left text-sm text-white opacity-0 transition group-hover:opacity-100">
                                {image.title}
                            </span>
                        )}
                    </button>
                ))}
            </div>

            {current && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/90 p-4"
                    role="dialog"
                    aria-modal="true"
                    aria-label="Image viewer"
                    onClick={close}
                >
                    <button
                        type="button"
                        onClick={close}
                        aria-label="Close"
                        className="absolute right-4 top-4 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                    >
                        <X className="h-6 w-6" />
                    </button>

                    {count > 1 && (
                        <>
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    step(-1);
                                }}
                                aria-label="Previous image"
                                className="absolute left-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                            >
                                <ChevronLeft className="h-7 w-7" />
                            </button>
                            <button
                                type="button"
                                onClick={(event) => {
                                    event.stopPropagation();
                                    step(1);
                                }}
                                aria-label="Next image"
                                className="absolute right-3 rounded-full bg-white/10 p-2 text-white hover:bg-white/20"
                            >
                                <ChevronRight className="h-7 w-7" />
                            </button>
                        </>
                    )}

                    <figure className="max-h-full max-w-5xl" onClick={(event) => event.stopPropagation()}>
                        <img
                            src={current.imageUrl}
                            alt={current.altText || current.title || 'Hotel photo'}
                            className="max-h-[80vh] w-auto rounded-md object-contain"
                        />
                        {current.title && (
                            <figcaption className="mt-3 text-center text-sm text-white/90">{current.title}</figcaption>
                        )}
                    </figure>
                </div>
            )}
        </>
    );
}