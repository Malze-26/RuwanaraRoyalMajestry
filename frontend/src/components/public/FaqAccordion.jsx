import { useState } from 'react';
import { ChevronDown } from 'lucide-react';

export default function FaqAccordion({ items }) {
    const [openId, setOpenId] = useState(null);

    return (
        <div className="divide-y divide-hotel-beige overflow-hidden rounded-2xl border border-hotel-beige bg-white shadow-xs">
            {items.map((item) => {
                const isOpen = openId === item.id;
                return (
                    <div key={item.id}>
                        <h3>
                            <button
                                type="button"
                                onClick={() => setOpenId(isOpen ? null : item.id)}
                                aria-expanded={isOpen}
                                aria-controls={`faq-panel-${item.id}`}
                                className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left font-medium text-hotel-emerald transition hover:bg-hotel-ivory/60"
                            >
                                {item.question}
                                <ChevronDown
                                    className={`h-5 w-5 shrink-0 text-hotel-gold transition-transform ${isOpen ? 'rotate-180' : ''}`}
                                    aria-hidden="true"
                                />
                            </button>
                        </h3>
                        {isOpen && (
                            <div id={`faq-panel-${item.id}`} className="px-6 pb-5 text-sm leading-relaxed text-hotel-charcoal/80">
                                <p className="whitespace-pre-line">{item.answer}</p>
                            </div>
                        )}
                    </div>
                );
            })}
        </div>
    );
}