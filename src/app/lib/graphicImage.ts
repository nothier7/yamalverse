// Browsers won't fetch external images when an SVG is decoded as a standalone image.
async function embedPortrait(image: SVGImageElement) {
  const url = new URL(image.href.baseVal, window.location.href);
  if (url.origin !== window.location.origin) throw Error('Expected a local portrait');
  const response = await fetch(url, { mode: 'same-origin' });
  if (!response.ok) throw Error('Portrait unavailable');
  const blob = await response.blob();
  if (blob.type !== 'image/png' && blob.type !== 'image/jpeg') throw Error('Invalid portrait');
  const source = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(Error('Invalid image'));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
  image.setAttribute('href', source);
}

export async function graphicImage(svg: SVGSVGElement) {
  const copy = svg.cloneNode(true);
  if (!(copy instanceof SVGSVGElement)) throw Error('Expected SVG artwork');
  await Promise.all(Array.from(copy.querySelectorAll<SVGImageElement>('image[data-portrait]'), embedPortrait));
  const markup = new XMLSerializer().serializeToString(copy);
  const src = URL.createObjectURL(new Blob([markup], { type: 'image/svg+xml;charset=utf-8' }));
  try {
    const image = new Image();
    image.src = src;
    await image.decode();
    return image;
  } finally {
    URL.revokeObjectURL(src);
  }
}
