export const formatPrice = (value) =>
  `Rs. ${Number(value).toLocaleString('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

export default function MenuItemCard({ item }) {
  return (
    <div className="flex items-start gap-4 rounded-xl border border-brand-line bg-white p-4 transition hover:border-brand-accent">
      {item.imageUrl && (
        <img
          src={item.imageUrl}
          alt={item.name}
          loading="lazy"
          className="h-20 w-24 shrink-0 rounded-lg object-cover ring-1 ring-brand-line"
        />
      )}
      <div className="min-w-0 flex-1">
        <h4 className="font-semibold text-brand-ink">{item.name}</h4>
        {item.description && <p className="mt-1 text-sm text-brand-ink/70">{item.description}</p>}
        {item.dietaryTags?.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1">
            {item.dietaryTags.map((tag) => (
              <span
                key={tag}
                className="rounded-full bg-brand-ivory px-2 py-0.5 text-xs text-brand-primary ring-1 ring-brand-line"
              >
                {tag}
              </span>
            ))}
          </div>
        )}
      </div>
      <span className="shrink-0 font-semibold text-brand-primary">{formatPrice(item.price)}</span>
    </div>
  );
}
