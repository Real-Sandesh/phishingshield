import { useState, useEffect } from 'react'

// Use only the module's own finding descriptions. No pasted content, URLs or scores.
export default function LocalSummary({ findings }) {
  const [summary, setSummary] = useState('')
  useEffect(() => {
    const model = globalThis.LanguageModel
    if (!model || !findings.length) return
    const controller = new AbortController()
    let session
    const timer = setTimeout(() => controller.abort(), 9000)
    async function explain() {
      const options = { expectedOutputs: [{ type: 'text', languages: ['en'] }] }
      if ((await model.availability(options)) !== 'available' || controller.signal.aborted) return
      session = await model.create({ ...options, signal: controller.signal })
      if (controller.signal.aborted) return
      const prompt =
        'In two short plain English sentences, explain how these phishing warning signs might work together. Use tentative language. No conclusions, verdicts, instructions, links, or formatting. Only use these facts. ' +
        findings.map((f) => f.detail).join(' ')
      const text = (await session.prompt(prompt, { signal: controller.signal })).trim()
      if (
        !controller.signal.aborted &&
        text.length < 500 &&
        !/https?:|www\.|\b(safe|malicious|definitely|certainly|guaranteed)\b/i.test(text)
      )
        setSummary(text)
    }
    explain()
      .catch(() => {})
      .finally(() => {
        clearTimeout(timer)
        session?.destroy()
      })
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [findings])
  return summary ? (
    <div aria-live="polite">
      <p className="text-accent text-sm mb-1">On-device AI summary</p>
      {summary}
    </div>
  ) : null
}
