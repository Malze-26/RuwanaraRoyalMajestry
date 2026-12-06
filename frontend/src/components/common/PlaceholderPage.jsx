export default function PlaceholderPage({ title, owner, description }) {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <div className="rounded-2xl border border-dashed border-[#C5A46D]/70 bg-white p-8 shadow-sm">
        <span className="inline-block rounded-full border border-[#C5A46D]/40 bg-[#F7F4ED] px-3 py-1 text-xs font-semibold text-[#123D35]">
          {owner}
        </span>
        <h1 className="mt-3 text-2xl font-bold text-[#123D35]">{title}</h1>
        <p className="mt-2 text-sm text-[#26332F]/75">
          {description || 'Starter route shell ready. Replace this placeholder with your module implementation.'}
        </p>
      </div>
    </div>
  );
}
