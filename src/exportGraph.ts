// Serialize the live plot with its HTML labels and resolved SVG theme colors.
export async function renderGraph(scale: number) {
  await document.fonts.ready;
  const source = document.querySelector<HTMLElement>(".canvas")!;
  const { width, height } = source.getBoundingClientRect();
  const canvas = document.createElement("canvas");
  if (
    width * height * scale ** 2 > 32_000_000 ||
    Math.max(width, height) * scale > 16384
  )
    throw Error("Graph too large. Choose a lower resolution.");
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  const clone = source.cloneNode(true) as HTMLElement;
  const nodes = [
    clone,
    ...clone.querySelectorAll<HTMLElement | SVGElement>("*"),
  ];
  [source, ...source.querySelectorAll("*")].forEach((el, index) => {
    const style = getComputedStyle(el);
    const target = nodes[index];
    for (const property of style) {
      if (!property.startsWith("--"))
        target.style.setProperty(property, style.getPropertyValue(property));
    }
    // Keep local pattern references local in the standalone SVG.
    if (el.getAttribute("fill") === "url(#subsidy)")
      target.style.fill = "url(#subsidy)";
  });
  clone
    .querySelectorAll(".tools,.recenter,.hoverValue,[data-hover]")
    .forEach((el) => el.remove());
  clone.style.background = getComputedStyle(source).getPropertyValue("--paper");
  const html = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${width} ${height}"><foreignObject width="100%" height="100%">${html}</foreignObject></svg>`;
  const image = new Image();
  image.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
  await image.decode();
  canvas.getContext("2d")!.drawImage(image, 0, 0);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) =>
      blob ? resolve(blob) : reject(Error("Choose a lower resolution.")),
    ),
  );
}
