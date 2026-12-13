import Image from "next/image";

// Без JS: scroll-snap на мобильном, сетка 2 колонки на десктопе.
export function Gallery({ images, name }: { images: string[]; name: string }) {
  if (!images.length) return <div className="aspect-[3/4] bg-grey" />;
  return (
    <div className="flex lg:grid lg:grid-cols-2 gap-px bg-black overflow-x-auto lg:overflow-visible snap-x snap-mandatory no-scrollbar">
      {images.map((src, i) => (
        <div key={src} className="relative shrink-0 w-full lg:w-auto aspect-[3/4] snap-start bg-grey">
          <Image src={src} alt={`${name} — ${i + 1}`} fill priority={i === 0}
            sizes="(min-width:1024px) 33vw, 100vw" className="object-cover" />
          <span className="absolute right-2 bottom-2 label bg-white px-1.5 py-1 lg:hidden">{i + 1}/{images.length}</span>
        </div>
      ))}
    </div>
  );
}
