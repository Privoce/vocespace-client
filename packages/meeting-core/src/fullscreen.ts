/** Rotate the viewing surface without requiring an OS/browser orientation lock. */
export function fullscreenLayout(width: number, height: number, landscape?: boolean) {
  const rotated = landscape !== undefined && (width > height) !== landscape;
  return { width: rotated ? height : width, height: rotated ? width : height, rotated };
}

export function landscapeShare(dimensions?: { width: number; height: number }) {
  return !dimensions?.width || !dimensions.height || dimensions.width > dimensions.height;
}
