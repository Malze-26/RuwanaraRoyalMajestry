export default function PlaceholderPage({ title, owner, description }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="rounded-xl border border-dashed border-stone-300 bg-white p-8 shadow-sm">
        <span className="inline-block rounded-full bg-royal-100 px-3 py-1 text-xs font-semibold text-royal-800">
          {owner}
        </span>
        <h1 className="mt-3 text-2xl font-bold text-stone-900">{title}</h1>
        <p className="mt-2 text-sm text-stone-600">
          {description || 'Starter route shell ready. Replace this placeholder with your module implementation.'}
        </p>
      </div>
    </div>
  );
}
