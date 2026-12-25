import { useEffect, useRef, useState } from 'react'
import { QrCode, UploadCloud } from 'lucide-react'
import { analyze } from './analysisEngine'
export default function QrInput({ load, disabled }) {
  const file = useRef(null)
  const task = useRef(null)
  const [status, setStatus] = useState('')
  useEffect(() => () => task.current?.(), [])
  function decode(image) {
    if (disabled || !image) return
    task.current?.()
    load('')
    if (!['image/png', 'image/jpeg'].includes(image.type) || image.size > 5242880) {
      setStatus('Choose a PNG or JPEG up to 5 MB.')
      return
    }
    setStatus('Reading on this device…')
    let worker
    try {
      worker = new Worker('/qr-worker.js')
    } catch {
      setStatus('This browser cannot read QR images.')
      return
    }
    const timeout = setTimeout(() => {
      stop()
      setStatus('Reading timed out. Try a smaller crop.')
    }, 6500)
    function stop() {
      clearTimeout(timeout)
      worker.terminate()
      task.current = null
    }
    task.current = stop
    worker.onerror = () => {
      stop()
      setStatus('Could not start the decoder. Try another browser.')
    }
    worker.onmessage = ({ data }) => {
      stop()
      if (data.error) {
        setStatus('Unsupported image. Use a smaller PNG or JPEG.')
        return
      }
      if (!data.text) {
        setStatus('No QR code found. Try a clear, tightly cropped image.')
        return
      }
      try {
        const raw = data.text.trim()
        if (!/^https?:\/\//i.test(raw)) throw Error()
        analyze('url', raw)
        load(raw)
        setStatus('Link decoded. Review it below before scanning.')
      } catch {
        setStatus('This QR code does not contain a valid HTTP or HTTPS link.')
      }
    }
    worker.postMessage(image)
  }
  return (
    <>
      <input
        type="file"
        hidden
        ref={file}
        accept="image/png,image/jpeg"
        onChange={(e) => {
          decode(e.target.files[0])
          e.target.value = ''
        }}
      />
      <button
        disabled={disabled}
        type="button"
        className="qr-target"
        onClick={() => file.current.click()}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault()
          decode(e.dataTransfer.files[0])
        }}
      >
        <QrCode size={32} />
        <strong>Drop a QR image or browse files</strong>
        <span>PNG or JPEG up to 5 MB · Decoded on this device</span>
        <UploadCloud size={18} />
      </button>
      <p className="qr-status" role="status">
        {status}
      </p>
    </>
  )
}
