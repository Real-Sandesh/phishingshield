/* global importScripts, jsQR */
importScripts('/vendor/jsQR.js')
self.onmessage = ({ data: frame }) => {
  try {
    const { width, height, data } = frame
    let code = jsQR(data, width, height)
    // A second scale helps with large screenshots and noisy camera images.
    if (!code && Math.max(width, height) > 600) {
      const w = Math.floor(width / 2),
        h = Math.floor(height / 2)
      const small = new Uint8ClampedArray(w * h * 4)
      for (let y = 0; y < h; y++)
        for (let x = 0; x < w; x++) {
          const i = (y * 2 * width + x * 2) * 4,
            j = (y * w + x) * 4
          for (let c = 0; c < 3; c++) {
            const top = i + c,
              bottom = top + width * 4
            small[j + c] = (data[top] + data[top + 4] + data[bottom] + data[bottom + 4]) / 4
          }
          small[j + 3] = 255
        }
      code = jsQR(small, w, h)
    }
    self.postMessage({ found: Boolean(code), text: code?.data || '' })
  } catch {
    self.postMessage({ error: true })
  }
}
