export default function GalleryPage() {
  const images = [
    { src: "./gallery/1.jpg", alt: "School campus exterior" },
    { src: "/gallery/2.jpg", alt: "Classroom learning activity" },
    { src: "/gallery/3.jpg", alt: "Science lab session" },
    { src: "/gallery/4.jpg", alt: "Library reading area" },
    { src: "/gallery/5.jpg", alt: "Sports field during practice" },
    { src: "/gallery/6.jpg", alt: "Assembly or event gathering" },
    { src: "/gallery/7.jpg", alt: "Art or music class" },
    { src: "/gallery/8.jpg", alt: "Computer lab" },
    { src: "/gallery/9.jpg", alt: "School garden or outdoor activity" },
  ];

  return (
    <div className="grid gap-6">
      <section className="rounded-3xl border bg-white p-8 shadow-sm">
        <h2 className="text-2xl font-semibold">Gallery</h2>
        <p className="mt-3 text-gray-600">
          Photos of school facilities, events, and learner activities.
        </p>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 md:grid-cols-3">
          {images.map((image) => (
            <figure
              key={image.src}
              className="overflow-hidden rounded-2xl border bg-gray-100"
            >
              <img
                src={image.src}
                alt={image.alt}
                className="aspect-[4/3] h-full w-full object-cover"
                loading="lazy"
              />
            </figure>
          ))}
        </div>
      </section>
    </div>
  );
}
