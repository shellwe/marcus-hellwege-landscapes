/**
 * Reads a picked file's pixel dimensions without putting it in the DOM.
 * Returns nulls if the browser can't decode it.
 */
export async function readDimensions(file: File) {
  try {
    const bitmap = await createImageBitmap(file)
    const dimensions = { width: bitmap.width, height: bitmap.height }
    bitmap.close()
    return dimensions
  } catch {
    return { width: null, height: null }
  }
}
