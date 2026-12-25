/* global importScripts, jsQR */
importScripts('/vendor/jsQR.js')
self.onmessage = async ({ data: file }) => {
  let image
  try {
    if (!['image/png', 'image/jpeg'].includes(file.type) || file.size > 5242880) throw Error()
    image = await createImageBitmap(file)
    if (image.width * image.height > 16000000) throw Error()
    const scale = Math.min(1, 1600 / Math.max(image.width, image.height))
    const width = Math.round(image.width * scale),
      height = Math.round(image.height * scale)
    const context = new OffscreenCanvas(width, height).getContext('2d')
    context.fillStyle = 'white'
    context.fillRect(0, 0, width, height)
    context.drawImage(image, 0, 0, width, height)
    const code = jsQR(context.getImageData(0, 0, width, height).data, width, height)
    self.postMessage({ text: code?.data || '' })
  } catch {
    self.postMessage({ error: true })
  } finally {
    image?.close()
  }
}
