const CAMPUS_PHOTOS = [
  { src: "/assets/school/building.jpeg", alt: "SRL Building" },
  { src: "/assets/school/campus1.jpg", alt: "SRL Campus" },
  { src: "/assets/school/campus2.jpg", alt: "SRL Campus" },
  { src: "/assets/school/campus3.jpg", alt: "SRL Campus" },
  { src: "/assets/school/about.jpeg", alt: "SRL School" },
];

export default function CampusPhotoStrip() {
  return (
    <div className="w-full bg-card border-b border-border py-2 px-4">
      <div
        className="flex gap-2 overflow-x-auto scrollbar-none md:overflow-visible md:grid md:grid-cols-5"
        style={{ scrollbarWidth: "none", msOverflowStyle: "none" }}
      >
        {CAMPUS_PHOTOS.map((photo) => (
          <div
            key={photo.src}
            className="relative flex-shrink-0 rounded-lg overflow-hidden md:flex-shrink"
            style={{ width: "120px", height: "80px", minWidth: "120px" }}
          >
            <img
              src={photo.src}
              alt={photo.alt}
              className="w-full h-full object-cover"
            />
            <div
              className="absolute inset-0 rounded-lg"
              style={{
                background:
                  "linear-gradient(to top, oklch(0.13 0.05 265 / 0.55) 0%, transparent 60%)",
              }}
            />
          </div>
        ))}
      </div>
    </div>
  );
}
