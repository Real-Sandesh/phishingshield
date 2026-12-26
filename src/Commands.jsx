import { tr } from './i18n'
import { useRef, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Search,
  Settings,
  LayoutDashboard,
  House,
  MonitorPlay,
  History,
  GraduationCap,
  BookOpen,
  Sun,
  LockKeyhole,
  ArrowRight,
} from 'lucide-react'

export default function Commands({ tools, changePrivacy, theme, closeMenu }) {
  const dialog = useRef(null)
  const input = useRef(null)
  const [query, setQuery] = useState('')
  const [index, setIndex] = useState(0)
  const go = useNavigate()
  const choices = [
    ...tools.map(([path, title, Icon]) => ({ title: 'Scan ' + title, Icon, run: () => go(path) })),
    { title: 'Home', Icon: House, run: () => go('/') },
    { title: 'Academy lessons', Icon: GraduationCap, run: () => go('/academy') },
    { title: 'Academy quizzes', Icon: GraduationCap, run: () => go('/academy/quizzes') },
    { title: 'Academy scenarios', Icon: GraduationCap, run: () => go('/academy/scenarios') },
    { title: 'Simulation lab', Icon: MonitorPlay, run: () => go('/simulation') },
    { title: 'Dashboard', Icon: LayoutDashboard, run: () => go('/dashboard') },
    { title: 'Settings', Icon: Settings, run: () => go('/settings') },
    { title: 'Activity history', Icon: History, run: () => go('/history') },
    { title: 'Practice', Icon: GraduationCap, run: () => go('/practice') },
    { title: 'Field guide', Icon: BookOpen, run: () => go('/notes') },
    { title: 'Switch theme', Icon: Sun, run: theme },
    { title: 'Toggle private mode', Icon: LockKeyhole, run: changePrivacy },
  ].filter((item) => tr(item.title).toLowerCase().includes(query.trim().toLowerCase()))
  function show() {
    setIndex(0)
    setQuery('')
    dialog.current.showModal()
    input.current.focus()
  }
  useEffect(() => {
    const node = dialog.current
    function handle(e) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (node.open) node.close()
        else show()
      } else if (
        !node.open &&
        e.key === '/' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.target.matches('input,textarea,select,[contenteditable]')
      ) {
        e.preventDefault()
        ;(document.getElementById('address') || document.getElementById('urls'))?.focus()
      }
    }
    node.addEventListener('open-menu', show)
    window.addEventListener('keydown', handle)
    return () => {
      window.removeEventListener('keydown', handle)
      node.removeEventListener('open-menu', show)
    }
  }, [])
  function select(item) {
    dialog.current.close()
    closeMenu()
    item.run()
  }
  function move(e) {
    if (!choices.length) return
    if (e.key === 'Enter') {
      e.preventDefault()
      select(choices[index])
      return
    }
    if (!['ArrowDown', 'ArrowUp'].includes(e.key)) return
    e.preventDefault()
    const next = (index + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length
    setIndex(next)
    document.getElementById('command-' + next)?.scrollIntoView({ block: 'nearest' })
  }
  return (
    <>
      <button
        className="command"
        aria-keyshortcuts="Control+k Meta+k"
        title={tr('Open commands (Ctrl or Command + K)')}
        onClick={show}
      >
        <Search size={16} />
        <span className="sr-only">{tr('Open commands')} </span>
        <kbd>{tr('Ctrl K')}</kbd>
      </button>
      <dialog
        id="commands"
        ref={dialog}
        aria-label={tr('Commands')}
        onClick={(e) => {
          if (e.target === e.currentTarget) e.currentTarget.close()
        }}
      >
        <div className="palette">
          <div>
            <Search size={18} />
            <input
              ref={input}
              value={query}
              onKeyDown={move}
              type="search"
              placeholder={tr('Find a tool or action…')}
              aria-label={tr('Search commands')}
              onChange={(e) => {
                setQuery(e.target.value)
                setIndex(0)
              }}
            />
            <button onClick={() => dialog.current.close()}>{tr('Esc')}</button>
          </div>
          <section>
            {choices.map(({ title, Icon }, i) => (
              <button
                id={'command-' + i}
                key={title}
                className={i === index ? 'highlight' : ''}
                onClick={() => select(choices[i])}
              >
                <Icon size={17} />
                {tr(title)}
                <ArrowRight size={15} />
              </button>
            ))}
            {!choices.length && <p>{tr('No matching action.')}</p>}
          </section>
          <p>{tr('Ctrl or ⌘ + K to open · / to focus the scanner')}</p>
        </div>
      </dialog>
    </>
  )
}
