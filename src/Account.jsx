import { useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Eye, EyeOff, Languages, LockKeyhole, UserRound, ArrowRight } from 'lucide-react'
import { tr } from './i18n'

export function Language({ language, choose }) {
  return (
    <label className="language">
      <Languages size={17} />
      <select aria-label={tr('Language')} value={language} onChange={(e) => choose(e.target.value)}>
        <option value="en">English</option>
        <option lang="ne" value="ne">
          नेपाली
        </option>
      </select>
    </label>
  )
}

function Google() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.09-1.92 3.28-4.74 3.28-8.09Z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.04-3.72 1.04a6.6 6.6 0 0 1-6.16-4.55H2.16v2.84A11 11 0 0 0 12 23Z"
      />
      <path fill="#FBBC05" d="M5.84 14.07a6.6 6.6 0 0 1 0-4.14V7.09H2.16a11 11 0 0 0 0 9.82Z" />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.2 1.64l3.15-3.15A10.55 10.55 0 0 0 12 1 11 11 0 0 0 2.16 7.09l3.68 2.84A6.6 6.6 0 0 1 12 5.38Z"
      />
    </svg>
  )
}

export function AccountLink({ user, close }) {
  return (
    <Link to="/login" onClick={close} className="accountLink">
      <UserRound size={16} />
      {tr(user ? 'Profile' : 'Sign in')}
    </Link>
  )
}

const failures = {
  confirmEmail: 'Check your email to confirm your account, then sign in.',
  invalidEmail: 'Use a valid email and a password of 15 to 128 characters.',
  emailCredentials: 'Incorrect email or password.',
  invalidProfile: 'Enter a name and a short introduction without control characters.',
  signedOut: 'Your session ended. Sign in again.',
  invalid: 'Use a valid username and a password of 15 to 128 characters.',
  credentials: 'Incorrect username or password.',
  taken: 'That username is taken. Try another one.',
  busy: 'Too many attempts. Wait a minute and try again.',
  forbidden: 'Open the site at its configured address and try again.',
  unavailable: 'Sign-in server unavailable.',
}
function LocalForm({ submit, email }) {
  const [register, setRegister] = useState(false)
  const [visible, show] = useState(false)
  const [busy, setBusy] = useState(false)
  const [failure, fail] = useState('')
  async function send(event) {
    event.preventDefault()
    if (busy) return
    const form = event.currentTarget
    const fields = new FormData(form)
    setBusy(true)
    fail('')
    const problem = await submit(register ? 'register' : 'login', {
      username: fields.get('username').trim(),
      password: fields.get('password'),
    })
    setBusy(false)
    if (problem) fail(failures[problem] || failures.unavailable)
  }
  return (
    <>
      <form className="credentials" onSubmit={send} method="post">
        <label htmlFor="username">{tr(email ? 'Email' : 'Username')}</label>
        <input
          id="username"
          name="username"
          autoComplete="username"
          required
          type={email ? 'email' : 'text'}
          maxLength={email ? 254 : 32}
          minLength={3}
          pattern={email ? undefined : '[a-zA-Z0-9_]{3,32}'}
          title={email ? undefined : tr('3–32 letters, numbers or underscores')}
          autoCapitalize="none"
          spellCheck={false}
        />
        {register && !email && <small>{tr('3–32 letters, numbers or underscores')}</small>}
        <label htmlFor="password">{tr('Password')}</label>
        <div className="secretField">
          <input
            id="password"
            name="password"
            type={visible ? 'text' : 'password'}
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            minLength={15}
            maxLength={128}
          />
          <button
            type="button"
            className="icon-button"
            onClick={() => show(!visible)}
            aria-label={tr(visible ? 'Hide password' : 'Show password')}
          >
            {visible ? <EyeOff /> : <Eye />}
          </button>
        </div>
        {register && <small>{tr('Use 15–128 characters. Choose a unique passphrase.')}</small>}
        {failure && <p role="alert">{tr(failure)}</p>}
        <button type="submit" className="primary" disabled={busy}>
          {tr(busy ? 'Please wait…' : register ? 'Create account' : 'Sign in')}
        </button>
      </form>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          setRegister(!register)
          fail('')
          show(false)
        }}
      >
        {tr(register ? 'Already registered? Sign in' : 'New here? Create an account')}
      </button>
    </>
  )
}
function OfflineSignIn({ load }) {
  const [busy, setBusy] = useState(false)
  async function retry() {
    setBusy(true)
    try {
      await load()
    } finally {
      setBusy(false)
    }
  }
  return (
    <div className="setupHelp">
      <p role="status">{tr('Sign-in server unavailable.')}</p>
      <p>{tr('You can still scan links and explore the Academy as a guest.')}</p>
      <button className="secondary" onClick={retry} disabled={busy}>
        {tr(busy ? 'Please wait…' : 'Try again')}
      </button>
    </div>
  )
}

function GoogleAccess({ account, load }) {
  const [details, setDetails] = useState(false)
  const content = (
    <>
      <Google />
      {tr('Continue with Google')}
    </>
  )
  if (account?.configured)
    return (
      <a className="google" href="/api/auth/google">
        {content}
      </a>
    )
  const local = ['localhost', '127.0.0.1'].includes(window.location.hostname)
  return (
    <>
      <button
        className="google"
        type="button"
        aria-expanded={details}
        onClick={() => {
          setDetails(!details)
          if (!details) void load()
        }}
      >
        {content}
      </button>
      {details && (
        <div className="setupHelp" role="status">
          <p>{tr('Google sign-in has not been configured yet.')}</p>
          {local && (
            <>
              <p>{tr('Create a Google web client with this redirect URI.')}</p>
              <code>{window.location.origin}/api/auth/google/callback</code>
              <p>{tr('Set GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in .env and restart the API.')}</p>
              <a href="https://console.cloud.google.com/auth/clients" target="_blank" rel="noreferrer">
                {tr('Open Google Cloud')} ↗
              </a>
            </>
          )}
        </div>
      )}
    </>
  )
}

function Profile({ user, submit, language, logout }) {
  const [editing, edit] = useState(false)
  const [saving, setSaving] = useState(false)
  const [problem, fail] = useState('')
  const [saved, confirmSaved] = useState(false)
  async function save(e) {
    e.preventDefault()
    const fields = new FormData(e.currentTarget)
    setSaving(true)
    const error = await submit('profile', {
      displayName: fields.get('displayName'),
      bio: fields.get('bio'),
    })
    setSaving(false)
    fail(error || '')
    if (!error) {
      edit(false)
      confirmSaved(true)
    }
  }
  return (
    <>
      <div className="avatar" aria-hidden="true">
        {Array.from(user.name.trim())[0]?.toUpperCase()}
      </div>
      {editing ? (
        <form className="credentials" method="post" onSubmit={save}>
          <label htmlFor="displayName">{tr('Display name')}</label>
          <input
            id="displayName"
            name="displayName"
            defaultValue={user.name}
            maxLength={60}
            required
            autoComplete="name"
          />
          <label htmlFor="bio">{tr('About me')}</label>
          <input
            id="bio"
            name="bio"
            maxLength={160}
            defaultValue={user.bio}
            placeholder={tr('A short introduction (optional)')}
          />
          <small>{tr('Your sign-in details will stay the same.')}</small>
          {problem && <p role="alert">{tr(failures[problem] || failures.unavailable)}</p>}
          <button className="primary" disabled={saving}>
            {tr('Save profile')}
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => {
              edit(false)
              fail('')
            }}
          >
            {tr('Cancel')}
          </button>
        </form>
      ) : (
        <>
          <h2>{user.name}</h2>
          {user.email && <p>{user.email}</p>}
          {user.bio && <p>{user.bio}</p>}
          {saved && <p role="status">{tr('Profile saved.')}</p>}
          <button
            className="secondary"
            onClick={() => {
              edit(true)
              confirmSaved(false)
            }}
          >
            {tr('Edit profile')}
          </button>
          <dl className="accountFacts">
            {[
              [
                tr('Sign-in method'),
                user.provider === 'google' ? 'Google' : tr(user.provider === 'email' ? 'Email and password' : 'Username and password'),
              ],
              [tr('Account created'), new Date(user.createdAt).toLocaleDateString(language)],
              [
                tr('Last sign-in'),
                new Date(user.lastLogin).toLocaleString(language, {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                }),
              ],
              ...(user.loginCount == null ? [] : [[tr('Total sign-ins'), user.loginCount]]),
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <button onClick={logout}>{tr('Sign out')}</button>
        </>
      )}
    </>
  )
}

export default function Account({ account, error, logout, language, choose, submit, load }) {
  const failed = new URLSearchParams(useLocation().search).get('error')
  const user = account?.user
  return (
    <section className="authCard">
      {!user && <img src="/phishingshield.svg" alt="" width="46" />}
      <h1>{tr(user ? 'My profile' : 'Sign in')}</h1>
      {user ? (
        <Profile {...{ user, submit, language, logout }} />
      ) : account.offline ? (
        <OfflineSignIn load={load} />
      ) : (
        <>
          {(!account.emailAuth || account.configured) && <GoogleAccess {...{ account, load }} />}
          {failed && (
            <p role="alert">{tr(failures[failed] || 'Sign-in failed or was cancelled. Try again.')}</p>
          )}
          {(!account.emailAuth || account.configured) && <div className="divider">{tr('or')}</div>}
          <LocalForm submit={submit} email={account.emailAuth} />
        </>
      )}
      {error && <p role="alert">{tr('Sign-out failed. Try again.')}</p>}
      <Link className="inline" to={user ? '/dashboard' : '/'}>
        {tr(user ? 'Dashboard' : 'Continue as guest')} <ArrowRight size={16} />
      </Link>
      <div className="accountNote">
        <LockKeyhole size={17} />
        {tr('Scan history and Academy progress are saved in this browser only while signed in.')}
      </div>
      <Language {...{ language, choose }} />
    </section>
  )
}
