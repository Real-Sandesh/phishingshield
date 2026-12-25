import { BrowserRouter, Link, NavLink, Routes, Route, useLocation } from 'react-router-dom'
import { useState, useEffect, lazy, Suspense } from 'react'
import {
  Sun,
  Moon,
  Menu,
  X,
  LockKeyhole,
  Link2,
  Mail,
  MessageSquare,
  Layers3,
  QrCode,
  Keyboard,
} from 'lucide-react'
import DetectionCenter from './components/DetectionCenter'
import { privateDefault } from './components/detection/history'
import Commands from './Commands'
const Practice = lazy(() => import('./Home'))
const Handbook = lazy(() => import('./Handbook'))
const Batch = lazy(() => import('./components/detection/Batch'))

/** @type {Array<[string,string,import('lucide-react').LucideIcon]>} */
const tools = [
  ['/', 'URL', Link2],
  ['/email', 'Email', Mail],
  ['/sms', 'SMS', MessageSquare],
  ['/qr', 'QR code', QrCode],
  ['/batch', 'Batch', Layers3],
]
const navigation = [
  ['/', 'Scanner'],
  ['/history', 'History'],
  ['/practice', 'Practice'],
  ['/notes', 'Guide'],
]
function Layout() {
  const { pathname } = useLocation()
  const [isPrivate, setPrivate] = useState(privateDefault)
  const [light, setLight] = useState(() => {
    try {
      return localStorage.getItem('phishingshield.theme') !== 'dark'
    } catch {
      return true
    }
  })
  const [warning, setWarning] = useState('')
  const [open, setOpen] = useState(false)
  const scanner = tools.some(([path]) => path === pathname) || pathname === '/detection'
  const type = pathname === '/email' ? 'email' : pathname === '/sms' ? 'sms' : 'url'
  const title = scanner
    ? 'Phishing scanner'
    : pathname === '/history'
      ? 'Scan history'
      : pathname === '/practice'
        ? 'Practice'
        : 'Field guide'
  function preference(key, value) {
    try {
      localStorage.setItem(key, value)
      setWarning('')
    } catch {
      setWarning('This preference lasts until reload.')
    }
  }
  function changePrivacy() {
    preference('phishingshield.private', String(!isPrivate))
    setPrivate(!isPrivate)
  }
  function theme() {
    preference('phishingshield.theme', light ? 'dark' : 'light')
    setLight(!light)
  }
  useEffect(() => {
    document.title = 'PhishingShield · ' + title
    window.scrollTo(0, 0)
  }, [pathname, title])
  const notes = <Handbook {...{ isPrivate, changePrivacy }} />
  return (
    <div className={'site ' + (light ? 'light' : 'dark')}>
      <header
        onKeyDown={(e) => {
          if (e.key === 'Escape') setOpen(false)
        }}
      >
        <div className="wide bar">
          <Link to="/" onClick={() => setOpen(false)} className="brand">
            <img src="/phishingshield.svg" alt="" width="33" />
            PhishingShield
          </Link>
          <nav className={open ? 'shown' : ''} aria-label="Main">
            {navigation.map(([to, text]) => (
              <NavLink
                key={to}
                to={to}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  isActive || (to === '/' && scanner) || (to === '/notes' && pathname === '/guide')
                    ? 'current'
                    : ''
                }
              >
                {text}
              </NavLink>
            ))}
          </nav>
          <div className="controls">
            <Commands
              tools={tools}
              changePrivacy={changePrivacy}
              theme={theme}
              closeMenu={() => setOpen(false)}
            />
            <button
              className="icon-button"
              aria-label={light ? 'Use dark theme' : 'Use light theme'}
              onClick={theme}
            >
              {light ? <Moon /> : <Sun />}
            </button>
            <button
              className="privacy"
              role="switch"
              aria-checked={isPrivate}
              aria-label="Private mode"
              onClick={changePrivacy}
              title="Private mode disables live checks and history"
            >
              <LockKeyhole />
              <span>Private mode</span>
              <i />
            </button>
            <button
              className="menu icon-button"
              aria-expanded={open}
              aria-label="Menu"
              onClick={() => setOpen(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main className={'wrap ' + (scanner ? 'workspace' : 'inner')}>
        {scanner && (
          <>
            <div className="intro">
              <div className="waves" aria-hidden="true">
                <Mail />
                <Link2 />
              </div>
              <h1>
                Phishing <span>scanner</span>
              </h1>
              <p>Check suspicious links, messages and QR codes before you trust them.</p>
            </div>
            <nav className="tabs" aria-label="Scan type">
              {tools.map(([to, label, Icon]) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) =>
                    isActive || (to === '/' && pathname === '/detection') ? 'active' : ''
                  }
                >
                  <Icon />
                  {label}
                </NavLink>
              ))}
            </nav>
          </>
        )}
        {warning && <p role="status">{warning}</p>}
        <Suspense fallback={<p role="status">Loading…</p>}>
          <Routes>
            {['/', '/detection', '/email', '/sms', '/qr', '/history'].map((path) => (
              <Route
                key={path}
                path={path}
                element={
                  <DetectionCenter
                    key={path}
                    type={type}
                    qr={path === '/qr'}
                    historyView={path === '/history'}
                    isPrivate={isPrivate}
                  />
                }
              />
            ))}
            <Route path="/notes" element={notes} />
            <Route path="/guide" element={notes} />
            <Route path="/batch" element={<Batch />} />
            <Route path="/practice" element={<Practice />} />
            <Route
              path="*"
              element={
                <article>
                  Page not found. <Link to="/">Open scanner</Link>
                </article>
              }
            />
          </Routes>
        </Suspense>
      </main>
      <footer className="wrap">
        <span>Checks can miss threats. Verify the source independently.</span>
        <button
          onClick={() => document.querySelector('#commands')?.dispatchEvent(new Event('open-menu'))}
        >
          <Keyboard size={17} />
          Shortcuts
        </button>
      </footer>
    </div>
  )
}
export default function App() {
  return (
    <BrowserRouter>
      <Layout />
    </BrowserRouter>
  )
}
