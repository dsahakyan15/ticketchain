const maxBytes = 5 * 1024 * 1024;
const maxInputSide = 8192;
const maxInputPixels = 24_000_000;
const maxOutputSide = 1600;
const formatError = "Ընտրեք վավեր JPG, PNG կամ WebP նկար։";

type ImageHeader = { type: string; width: number; height: number };

function jpegDimensions(view: DataView): ImageHeader | undefined {
  for (let offset = 2; offset + 3 < view.byteLength; ) {
    if (view.getUint8(offset++) !== 0xff) return;
    while (offset < view.byteLength && view.getUint8(offset) === 0xff) offset++;
    if (offset + 2 >= view.byteLength) return;

    const marker = view.getUint8(offset++);
    if (marker === 0xda || marker === 0xd9) return;
    const length = view.getUint16(offset);
    if (length < 2 || offset + length > view.byteLength) return;
    if (
      marker >= 0xc0 &&
      marker <= 0xcf &&
      ![0xc4, 0xc8, 0xcc].includes(marker)
    ) {
      if (length < 8) return;
      return {
        type: "image/jpeg",
        height: view.getUint16(offset + 3),
        width: view.getUint16(offset + 5),
      };
    }
    offset += length;
  }
}

function imageHeader(buffer: ArrayBuffer): ImageHeader | undefined {
  const view = new DataView(buffer);
  if (view.byteLength < 24) return;
  if (
    view.getUint32(0) === 0x89504e47 &&
    view.getUint32(4) === 0x0d0a1a0a &&
    view.getUint32(12) === 0x49484452
  ) {
    return {
      type: "image/png",
      width: view.getUint32(16),
      height: view.getUint32(20),
    };
  }
  if (view.getUint16(0) === 0xffd8) return jpegDimensions(view);
  if (view.getUint32(0) !== 0x52494646 || view.getUint32(8) !== 0x57454250)
    return;

  const tag = view.getUint32(12);
  if (
    tag === 0x5650384c &&
    view.byteLength >= 25 &&
    view.getUint8(20) === 0x2f
  ) {
    const size = view.getUint32(21, true);
    return {
      type: "image/webp",
      width: (size & 0x3fff) + 1,
      height: ((size >>> 14) & 0x3fff) + 1,
    };
  }
  if (view.byteLength < 30) return;
  if (tag === 0x56503858) {
    if (view.getUint8(20) & 2) return;
    return {
      type: "image/webp",
      width: (view.getUint32(24, true) & 0xffffff) + 1,
      height: ((view.getUint32(26, true) >>> 8) & 0xffffff) + 1,
    };
  }
  if (
    tag === 0x56503820 &&
    view.getUint8(23) === 0x9d &&
    view.getUint16(24) === 0x012a
  ) {
    return {
      type: "image/webp",
      width: view.getUint16(26, true) & 0x3fff,
      height: view.getUint16(28, true) & 0x3fff,
    };
  }
}

export async function prepareEventCover(file: File): Promise<Blob> {
  if (file.size > maxBytes)
    throw new Error("Նկարի առավելագույն ծավալը 5 ՄԲ է։");

  const contents = await file.arrayBuffer();
  const header = imageHeader(contents);
  if (!header || !header.width || !header.height) throw new Error(formatError);
  if (
    Math.max(header.width, header.height) > maxInputSide ||
    header.width * header.height > maxInputPixels
  ) {
    throw new Error("Ընտրեք ավելի փոքր չափերով նկար։");
  }

  const bitmap = await createImageBitmap(
    new Blob([contents], { type: header.type }),
  ).catch(() => {
    throw new Error(formatError);
  });
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(
      1,
      maxOutputSide / Math.max(bitmap.width, bitmap.height),
    );
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error(formatError);
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);

    return await new Promise((resolve, reject) => {
      canvas.toBlob(
        (image) => {
          if (image && image.size <= maxBytes) resolve(image);
          else reject(new Error("Չհաջողվեց պատրաստել շապիկի նկարը։"));
        },
        "image/webp",
        0.86,
      );
    });
  } finally {
    bitmap.close();
  }
}
