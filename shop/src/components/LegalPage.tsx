export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <article className="max-w-2xl px-4 py-6 space-y-3 text-body [&_h2]:font-bold [&_h2]:uppercase [&_h2]:pt-4 [&_ul]:list-disc [&_ul]:pl-5">
      <h1 className="text-title uppercase font-bold pb-2">{title}</h1>
      {children}
    </article>
  );
}
