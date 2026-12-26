import {safeImage} from './imageSize'
import { tr } from '../../i18n'
import { useEffect, useEffectEvent, useRef, useState } from 'react'
import { QrCode, Upload, LoaderCircle, CircleAlert, CircleCheck, X } from 'lucide-react'
import { analyze } from './analysisEngine'

const formats = ['image/png', 'image/jpeg', 'image/webp']
const limit = 5 * 1024 * 1024
const verdict = { Low: 'Low risk', Medium: 'Suspicious', High: 'High risk' }

// A regular canvas keeps decoding available in browsers without OffscreenCanvas.
function pixels(image, max, border = 0) {
  const scale = Math.min(1, max / Math.max(image.width, image.height))
  const w = Math.max(1, Math.round(image.width * scale))
  const h = Math.max(1, Math.round(image.height * scale))
  const canvas = document.createElement('canvas')
  canvas.width = w + border * 2
  canvas.height = h + border * 2
  const ctx = canvas.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(image, border, border, w, h)
  return ctx.getImageData(0, 0, canvas.width, canvas.height)
}

export default function QrInput({ load, disabled, setReading }) {
  const file = useRef(null)
  const task = useRef(null)
  const [upload, setUpload] = useState(null)
  const [dragging, setDragging] = useState(false)
  useEffect(() => () => task.current?.(), [])

  const paste = useEffectEvent((event) => {
    const image = event.clipboardData?.files[0]
    if (!disabled && image) {
      event.preventDefault()
      decode(image)
    }
  })
  useEffect(() => {
    const handle = (event) => paste(event)
    document.addEventListener('paste', handle)
    return () => document.removeEventListener('paste', handle)
  }, [])

  function remove() {
    task.current?.()
    setReading(false)
    setUpload(null)
    load('')
  }

  async function decode(image) {
    if (disabled || !image) return
    task.current?.()
    load('')
    const name = image.name
    if (!formats.includes(image.type) || image.size > limit) {
      setReading(false)
      setUpload({ name, error: 'Choose a PNG, JPEG or WebP up to 5 MB.' })
      return
    }
    setReading(true)
    setUpload({ name, reading: true })
    let worker, preview, bitmap
    const timer = setTimeout(() => finish({ error: 'Reading timed out. Try a smaller crop.' }), 10000)
    function stop() {
      clearTimeout(timer)
      worker?.terminate()
      task.current = null
    }
    function finish(result) {
      if (task.current !== stop) return
      stop()
      setReading(false)
      setUpload({ name, preview, ...result })
      if (result.url) load(result.url)
    }
    task.current = stop
    try {
      const bytes=await image.arrayBuffer()
      if(task.current!==stop)return
      if(!safeImage(bytes,image.type))return finish({error:'Unsupported image. Use a smaller PNG or JPEG.'})
      bitmap = await createImageBitmap(image)
      if (task.current !== stop) return
      if (bitmap.width * bitmap.height > 16000000) {
        finish({ error: 'Image too large. Crop around the QR code and try again.' })
        return
      }
      preview = pixels(bitmap, 180)
      setUpload({ name, preview, reading: true })
      const frame = pixels(bitmap, 1800, 20)
      worker = new Worker('/qr-worker.js')
      worker.onerror = () => finish({ error: 'Could not start the decoder. Try another browser.' })
      worker.onmessageerror = worker.onerror
      worker.onmessage = ({ data }) => {
        if (task.current !== stop) return
        if (data.error) return finish({ error: 'Unsupported image. Use a smaller PNG or JPEG.' })
        if (!data.found)
          return finish({ error: 'No QR code found. Try a clear, tightly cropped image.' })
        try {
          const url = data.text.trim()
          const { level, score, parsed } = analyze('url', url)
          finish({ url, level, score, host: parsed.host })
        } catch {
          finish({ error: 'QR code read, but it is not a web link. Try a website QR code.' })
        }
      }
      worker.postMessage(frame, [frame.data.buffer])
    } catch {
      finish({
        error:
          typeof createImageBitmap === 'undefined' || typeof Worker === 'undefined'
            ? 'This browser cannot read QR images.'
            : 'Unsupported image. Use a smaller PNG or JPEG.',
      })
    } finally {
      bitmap?.close()
    }
  }

  const browse = () => file.current.click()
  return (
    <div
      className={'qr-upload' + (dragging ? ' dragging' : '')}
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setDragging(false)
      }}
      onDrop={(e) => {
        e.preventDefault()
        setDragging(false)
        decode(e.dataTransfer.files[0])
      }}
    >
      <input
        type="file"
        hidden
        ref={file}
        accept={formats.join(',')}
        onChange={(e) => {
          const image = e.target.files[0]
          e.target.value = ''
          decode(image)
        }}
      />
      {!upload ? (
        <button disabled={disabled} type="button" className="qr-target" onClick={browse}>
          <QrCode size={28} />
          <strong>{tr('Drop or paste a QR image')}</strong>
          <span>{tr('PNG, JPEG or WebP up to 5 MB')}</span>
          <span className="qr-browse">
            <Upload size={15} />
            {tr('Browse files')}
          </span>
        </button>
      ) : (
        <div className="qr-result">
          <div className="qr-preview">
            {upload.preview ? (
              <canvas
                width={upload.preview.width}
                height={upload.preview.height}
                ref={(node) => {
                  if (node) node.getContext('2d').putImageData(upload.preview, 0, 0)
                }}
              />
            ) : (
              <QrCode size={30} />
            )}
          </div>
          <div className="qr-info">
            <bdi className="qr-name">{upload.name}</bdi>
            <div role="status" className="qr-status">
              {upload.reading ? (
                <>
                  <LoaderCircle className="spin" size={17} />
                  {tr('Reading on this device…')}
                </>
              ) : upload.error ? (
                <>
                  <CircleAlert className="warn" size={17} />
                  {tr(upload.error)}
                </>
              ) : (
                <>
                  <CircleCheck size={17} />
                  {tr('Link decoded')} · <bdi dir="ltr">{upload.host}</bdi>
                </>
              )}
            </div>
            {upload.url && (
              <div className="qr-score">
                <strong className={upload.level}>
                  {tr(verdict[upload.level])} · {upload.score}/100
                </strong>{' '}
                · {tr('Local scan')}
              </div>
            )}
            <button disabled={disabled} type="button" className="qr-replace" onClick={browse}>
              {tr('Choose another image')}
            </button>
          </div>
          <button className="icon-button" type="button" aria-label={tr('Remove image')} onClick={remove}>
            <X />
          </button>
        </div>
      )}
    </div>
  )
}
