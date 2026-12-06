import { useEffect, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';

// Half-hour options for event times. A page-styled list instead of the browser's own time
// picker, which stays tiny and hard to read when the page is zoomed.
const OPTIONS = [];
for (let h = 6; h <= 23; h += 1) {
  for (const m of [0, 30]) OPTIONS.push(`${String(h).padStart(2, '0')}:${m ? '30' : '00'}`);
}

export function toAmPm(value) {
  if (!value) return '--:--';
  const [h, m] = value.split(':').map(Number);
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${suffix}`;
}

export default function TimeSelect({ value, onChange, label, min }) {
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);
  const listRef = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    const close = (e) => boxRef.current && !boxRef.current.contains(e.target) && setOpen(false);
    document.addEventListener('mousedown', close);
    listRef.current?.querySelector('[data-selected="true"]')?.scrollIntoView({ block: 'center' });
    return () => document.removeEventListener('mousedown', close);
  }, [open]);

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={label}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
        className="mt-0.5 flex w-full items-center justify-between rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-sm text-stone-800 focus:border-royal-600 focus:outline-none"
      >
        {toAmPm(value)}
        <ChevronDown className="h-4 w-4 text-stone-500" />
      </button>
      {open && (
        <ul
          ref={listRef}
          role="listbox"
          className="absolute z-20 mt-1 max-h-56 w-full overflow-y-auto rounded-md border border-stone-200 bg-white py-1 text-sm shadow-lg"
        >
          {OPTIONS.map((opt) => {
            const disabled = Boolean(min && opt <= min);
            const selected = opt === value;
            return (
              <li key={opt}>
                <button
                  type="button"
                  role="option"
                  aria-selected={selected}
                  data-selected={selected}
                  disabled={disabled}
                  onClick={() => {
                    onChange(opt);
                    setOpen(false);
                  }}
                  className={`block w-full px-3 py-1.5 text-left ${
                    selected
                      ? 'bg-royal-700 font-semibold text-white'
                      : disabled
                      ? 'cursor-not-allowed text-stone-300'
                      : 'text-stone-700 hover:bg-royal-50'
                  }`}
                >
                  {toAmPm(opt)}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
