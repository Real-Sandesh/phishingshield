import MachineLab, { ParticipantWindow } from './MachineLab'
import { useLocation } from 'react-router-dom'
import { useState, useRef, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { Activity, ArrowRight, ShieldCheck } from 'lucide-react'
import { tr, getLanguage } from '../i18n'
import ControlPanel from './ControlPanel'
import VictimBrowser from './VictimBrowser'
import { chooseScenario, assess } from './scenarios'
import './simulation.css'

const initial = { phase: 'idle', scenario: null, decision: null, inspected: false, events: [] }
export default function SimulationPage({ owner, stats, setStats }) {
  const { hash } = useLocation()
  const participant = hash.match(/^#participant-([a-f0-9-]{36})$/)
  const [quiz, setQuiz] = useState(false)
  if (participant) return <ParticipantWindow owner={owner} key={participant[1]} id={participant[1]} />
  return (
    <div className="sim">
      <div className="sim-heading">
        <div>
          <h1>{tr('Simulation lab')}</h1>
          <p>
            {tr(
              quiz
                ? 'Read the message, check the address and decide whether to report it.'
                : 'Run both sides of a simulated sign-in and see what reaches VM 1.',
            )}
          </p>
        </div>
        <div className="vm-modes">
          <button aria-pressed={!quiz} onClick={() => setQuiz(false)}>
            {tr('Two VMs')}
          </button>
          <button aria-pressed={quiz} onClick={() => setQuiz(true)}>
            {tr('Spot the signs')}
          </button>
        </div>
      </div>
      {quiz ? <Quiz {...{ stats, setStats }} /> : <MachineLab owner={owner} />}
    </div>
  )
}
function Quiz({ stats, setStats }) {
  const [config, setConfig] = useState({ platform: 'instagram', scenario: 'mixed' })
  const [run, setRun] = useState(initial)
  const screen = useRef(null)
  const startButton = useRef(null)
  const event = (text) => ({ time: Date.now(), text })
  function start() {
    setRun({
      ...initial,
      phase: 'running',
      scenario: chooseScenario(config.scenario, run.scenario),
      events: [event('Training page opened')],
    })
  }
  function next() {
    const choice = chooseScenario('mixed', run.scenario)
    setConfig({ ...config, scenario: 'mixed' })
    setRun({ ...initial, phase: 'running', scenario: choice, events: [event('Training page opened')] })
  }
  function inspect() {
    if (run.inspected) return
    setRun({ ...run, inspected: true, events: [...run.events, event('Address compared')] })
  }
  function finish(decision) {
    if (run.phase !== 'running') return
    const correct = assess(run.scenario, decision)
    if (correct !== null)
      setStats((old) => ({ attempts: old.attempts + 1, correct: old.correct + Number(correct) }))
    const outcome = {
      reported: 'Reported as phishing',
      routine: 'Marked as routine',
      stopped: 'Simulation stopped',
    }
    setRun({ ...run, phase: 'ended', decision, events: [...run.events, event(outcome[decision])] })
  }
  function reset() {
    setRun(initial)
    startButton.current?.focus()
  }
  useEffect(() => {
    if (run.phase !== 'idle') {
      const node = screen.current
      node.focus({ preventScroll: true })
      if (node.getBoundingClientRect().bottom > window.innerHeight)
        node.scrollIntoView({ block: 'nearest' })
    }
  }, [run.phase])
  return (
    <>
      <div className="sim-heading">
        <h2>{tr('Spot the signs')}</h2>
        <Link to="/dashboard" className="sim-score">
          <span>{tr('Session score')}</span>
          <strong>{stats.attempts ? stats.correct + ' / ' + stats.attempts : '—'}</strong>
          <ArrowRight size={16} />
        </Link>
      </div>
      <div className="sim-grid">
        <ControlPanel
          {...{ config, setConfig, startButton, start, reset }}
          phase={run.phase}
          stop={() => finish('stopped')}
        />
        <VictimBrowser
          key={run.phase}
          {...{ run, finish, inspect, screen, start: next, reset }}
          platform={config.platform}
        />
      </div>
      <div className="sim-log">
        <h2>
          <Activity size={17} />
          {tr('Activity log')}
        </h2>
        <ol aria-live="polite">
          {run.events.length === 0 ? (
            <li>{tr('Waiting for your first action.')}</li>
          ) : (
            run.events.map(({ time, text }, i) => (
              <li key={i}>
                <time dateTime={new Date(time).toISOString()}>
                  {new Date(time).toLocaleTimeString(getLanguage(), { hour12: false })}
                </time>
                {tr(text)}
              </li>
            ))
          )}
        </ol>
      </div>
      <p className="sim-safe">
        <ShieldCheck size={16} />
        {tr('Official addresses are shown as text. Addresses ending in .test are fictional.')}
      </p>
    </>
  )
}
