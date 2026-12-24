export const photos = [
  { file: "wedding.webp", title: "On the garden steps", category: "Wedding", alt: "A bride and groom exchanging a smile on a stone staircase", story: "The stone steps draw the eye through the garden, but the heart of the photograph is the glance the couple share. Their white outfits catch the light beneath the trees." },
  { file: "graduate.webp", title: "A touch of gold", category: "Graduation", alt: "A smiling graduate holding her cap against a dark stone backdrop", story: "The dark entrance lets the black gown blend into the background. A gold hood, a smile, and the cap in her hands bring the celebration forward." },
  { file: "embroidery.webp", title: "Carved and stitched", category: "Portrait", alt: "A woman in an embroidered white dress beside a carved wooden column", story: "The carving in the wood echoes the embroidered patterns in the dress. The brightest detail is her smile as she leans into the frame." },
  { file: "studio.webp", title: "In the mirror", category: "Studio portrait", alt: "A seated woman in a pale mint hijab beside her reflection", story: "The mirror catches a second view of the seated figure. Pale mint fabric and warm light give the two halves of the portrait a different mood." },
  { file: "coffee-portrait.webp", title: "A moment for coffee", category: "Studio portrait", alt: "A woman in a brown hijab holding a small coffee cup", story: "A small cup lifts out of the dark fabric. The quiet gesture and soft brown tones give this studio portrait its pace." },
  { file: "review-portrait.jpg", title: "Threads of color", category: "Portrait", alt: "An outdoor portrait with colorful embroidery and a hand resting near the neckline", story: "This closer portrait gives the embroidery room to speak. Her hand draws the eye toward the colors before it returns to her expression." },
] as const;

export type PhotoExif = { camera?: string; lens?: string; exposure?: string };
export type SourceRect = { left: number; top: number; width: number; height: number };
export const imageUrl = (index: number) => "/portfolio/" + photos[index].file;
export const wrapIndex = (value: number) => ((value % photos.length) + photos.length) % photos.length;
