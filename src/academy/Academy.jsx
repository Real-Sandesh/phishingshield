import versions from './lessonTranslations.json'
import { getLanguage, tr } from '../i18n'
import { useState } from 'react'
import { Link, NavLink, useParams, Navigate } from 'react-router-dom'
import {
  BookOpen,
  CheckCircle2,
  ScanLine,
  ArrowRight,
  GraduationCap,
  MessagesSquare,
  ArrowLeft,
  Clock3,
  Globe,
  Users,
  KeyRound,
  Smartphone,
  AppWindow,
  Link2,
  MailWarning,
  Fish,
  FlaskConical,
} from 'lucide-react'
import { catalog, findItem, summarize, total } from './progress'

const icons = {
  Fish,
  MailWarning,
  Globe,
  Users,
  Lock: KeyRound,
  Smartphone,
  Browser: AppWindow,
  Link: Link2,
}
const tabs = [
  ['lessons', 'Lessons', BookOpen],
  ['quizzes', 'Quizzes', GraduationCap],
  ['scenarios', 'Scenarios', MessagesSquare],
]
export default function Academy({ rows, record }) {
  const { kind, id } = useParams()
  const { complete, done, percent, target } = summarize(rows)
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('')
  const group = tabs.find(([key]) => key === kind)
  if (!group) return <Navigate to="/academy" replace />
  const [, name, Symbol] = group
  const item = findItem(kind, id)
  if (id && !item) return <Navigate to={'/academy/' + kind} replace />
  if (item)
    return (
      <div className="reader">
        <Link className="inline" to={'/academy/' + kind}>
          <ArrowLeft size={16} />
          {tr('All')} {tr(name.toLowerCase())}
        </Link>
        {kind === 'lessons' ? (
          <Lesson item={item} record={record} finished={complete(kind, id)} />
        ) : (
          <Challenge {...{ item, kind, record }} />
        )}
      </div>
    )
  const list = catalog[kind].filter(
    (x) =>
      (!filter || complete(kind, x.id) === (filter === 'done')) &&
      [x.title, x.description, x.level, tr(x.title), tr(x.description), tr(x.level)]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  )
  return (
    <>
      <section className="academyTop panel">
        <div>
          <h1>{tr('Academy')}</h1>
          <p>{tr(target ? target.title : 'All activities complete')}</p>
          <Link
            className="primary"
            to={target ? '/academy/' + target.kind + '/' + target.id : '/practice'}
          >
            {tr(target ? 'Continue learning' : 'Practice again')}
            <ArrowRight size={16} />
          </Link>
        </div>
        <Link to="/dashboard">
          <strong>
            {percent}
            {tr('% complete')}
          </strong>
          <progress aria-label={tr('Academy progress')} max={total} value={done} />
          {done} {tr('of')} {total} {tr('activities')}
        </Link>
      </section>
      <nav className="subnav" aria-label={tr('Academy')}>
        {tabs.map(([key, text, Icon]) => (
          <NavLink key={key} to={'/academy/' + key}>
            <Icon size={18} />
            {tr(text)}
          </NavLink>
        ))}
        <Link to="/practice">
          <FlaskConical size={18} />
          {tr('Practice lab')}
        </Link>
      </nav>
      <div className="toolbar">
        <input
          type="search"
          placeholder={tr('Search ' + name.toLowerCase())}
          aria-label={tr('Search ' + name.toLowerCase())}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select aria-label={tr('Completion')} value={filter} onChange={(e) => setFilter(e.target.value)}>
          <option value="">{tr('All activities')}</option>
          <option value="todo">{tr('To do')}</option>
          <option value="done">{tr('Completed')}</option>
        </select>
      </div>
      <div className="tiles curriculum">
        {list.map((x) => {
          const Icon = icons[x.icon] || Symbol
          const finished = complete(kind, x.id)
          const tried = rows.some((r) => r.kind === kind && r.id === x.id)
          return (
            <Link key={x.id} className="tile" to={'/academy/' + kind + '/' + x.id}>
              <div className="row">
                <Icon size={17} />
                {finished ? (
                  <span className="success">
                    <CheckCircle2 size={16} /> {tr('Completed')}
                  </span>
                ) : (
                  <small>
                    {tr(x.level || (x.questions ? x.questions.length + ' questions' : 'Scenario'))}
                  </small>
                )}
              </div>
              <h2>
                <small>{tr(String(catalog[kind].indexOf(x) + 1).padStart(2, '0'))}</small>
                {tr(x.title)}
              </h2>
              <p>{tr(x.description || x.context.split('. ')[0] + '.')}</p>
              <div className="row bottom">
                {tr(finished ? 'Review' : tried ? 'Try again' : x.duration || 'Start')}
                <ArrowRight size={17} />
              </div>
            </Link>
          )
        })}
      </div>
      {!list.length && <p role="status">{tr('No matches. Try another search or filter.')}</p>}
    </>
  )
}
function Lesson({ item, record, finished }) {
  const [completedHere, setCompletedHere] = useState(false)
  const lesson = getLanguage() === 'ne' ? (versions[item.id] ?? item) : item
  const quiz = catalog.quizzes.find((q) => q.lessonId === item.id)
  const next = catalog.lessons[catalog.lessons.indexOf(item) + 1]
  return (
    <article>
      <h1>{tr(item.title)}</h1>
      <span className="inline">
        <Clock3 size={15} />
        {tr(item.duration)} · {tr(item.level)}
      </span>
      <div className="prose">
        {lesson.content.map((block, i) =>
          block.heading ? (
            <h2 key={i}>{tr(block.heading)}</h2>
          ) : block.items ? (
            <ul key={i}>
              {block.items.map((point, j) => (
                <li key={j}>
                  {point.label && <strong>{tr(point.label)}</strong>}
                  {tr(point.text)}
                </li>
              ))}
            </ul>
          ) : (
            <p key={i}>{tr(block.text)}</p>
          ),
        )}
      </div>
      <section className="panel">
        <h2>{tr('Key takeaways')}</h2>
        {lesson.takeaways.map((text) => (
          <p key={text}>
            <CheckCircle2 size={17} /> {tr(text)}
          </p>
        ))}
      </section>
      <div className="lessonActions">
        {finished || completedHere ? (
          <strong className="lessonDone" role="status">
            <CheckCircle2 size={18} aria-hidden="true" />
            {tr('Lesson completed')}
          </strong>
        ) : (
          <button
            className="primary"
            onClick={() => {
              setCompletedHere(true)
              record('lessons', item.id)
            }}
          >
            <CheckCircle2 size={18} aria-hidden="true" />
            {tr('Mark complete')}
          </button>
        )}
        {quiz && (
          <Link className="secondary" to={'/academy/quizzes/' + quiz.id}>
            <GraduationCap size={19} aria-hidden="true" />
            {tr('Take quiz')}
          </Link>
        )}
        <Link className="secondary" to="/scanner">
          <ScanLine size={18} aria-hidden="true" />
          {tr('Open scanner')}
        </Link>
        <Link className="secondary lessonNext" to={next ? '/academy/lessons/' + next.id : '/academy/scenarios'}>
          {tr(next ? 'Next lesson' : 'Try a scenario')}
          <ArrowRight size={18} aria-hidden="true" />
        </Link>
      </div>
    </article>
  )
}
function shuffle(questions) {
  return questions.map((q) => {
    const order = q.options.map((_, i) => i)
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1))
      ;[order[i], order[j]] = [order[j], order[i]]
    }
    return order
  })
}
function Challenge({ item, kind, record }) {
  const [answers, setAnswers] = useState([])
  const [index, setIndex] = useState(0)
  const quiz = kind === 'quizzes'
  const questions = quiz
    ? item.questions
    : [
        {
          question: item.context,
          options: item.options.map((o) => o.text),
          correctAnswer: item.options.findIndex((o) => o.correct),
        },
      ]
  const [order, setOrder] = useState(() => shuffle(questions))
  const q = questions[index]
  const choice = answers[index]
  const answered = choice !== undefined
  const last = index === questions.length - 1
  const score = answers.filter((answer, i) => answer === questions[i].correctAnswer).length
  function choose(i) {
    if (answered) return
    setAnswers([...answers, i])
    if (last) record(kind, item.id, score + Number(i === q.correctAnswer), questions.length)
  }
  const next = catalog[kind][catalog[kind].indexOf(item) + 1]
  return (
    <article>
      <h1>{tr(item.title)}</h1>
      <div className="row">
        <span>
          {tr(quiz ? 'Question ' + (index + 1) + ' of ' + questions.length : 'What would you do?')}
        </span>
        <span>
          {score} {tr('correct')}
        </span>
      </div>
      <progress aria-label={tr('Questions answered')} value={answers.length} max={questions.length} />
      <h2 className="question">{tr(q.question)}</h2>
      {order[index].map((i, position) => (
        <button
          className={
            'option ' + (answered && q.correctAnswer === i ? 'right' : choice === i ? 'wrong' : '')
          }
          key={index + '-' + i}
          disabled={answered}
          onClick={() => choose(i)}
        >
          <b>{tr('ABCD'[position])}</b>
          {tr(q.options[i])}
          {answered && q.correctAnswer === i && <CheckCircle2 size={18} />}
        </button>
      ))}
      {answered && (
        <section className="panel feedback" role="status">
          <h3>{tr(choice === q.correctAnswer ? 'Correct' : 'Review this answer')}</h3>
          <p>{tr(quiz ? q.explanation : item.options[choice].feedback)}</p>
          {choice !== q.correctAnswer && (
            <p>
              <strong>{tr('Best answer')}</strong> · {tr(q.options[q.correctAnswer])}
            </p>
          )}
          {last && (
            <p>
              <strong>
                {tr('Final score ·')} {score}/{questions.length}
              </strong>{' '}
              {tr(score === questions.length ? ' · Completed' : ' · Retry for full marks')}
            </p>
          )}
        </section>
      )}
      {last && answered && quiz && score < questions.length && (
        <details className="review">
          <summary>{tr('Review missed questions')}</summary>
          {questions.map(
            (question, i) =>
              answers[i] !== question.correctAnswer && (
                <section key={question.id}>
                  <h3>{tr(question.question)}</h3>
                  <p>
                    {tr('Your choice ·')} {tr(question.options[answers[i]])}
                  </p>
                  <p>
                    {tr('Best answer ·')} {tr(question.options[question.correctAnswer])}
                  </p>
                  <p>{tr(question.explanation)}</p>
                </section>
              ),
          )}
        </details>
      )}
      {answered && (
        <div className="actions">
          {last ? (
            <>
              <button
                className="secondary"
                onClick={() => {
                  setIndex(0)
                  setAnswers([])
                  setOrder(shuffle(questions))
                }}
              >
                {tr('Try again')}
              </button>
              {next ? (
                <Link className="primary" to={'/academy/' + kind + '/' + next.id}>
                  {tr('Next')} {tr(quiz ? 'quiz' : 'scenario')}
                </Link>
              ) : (
                <Link to="/dashboard" className="primary">
                  {tr('View progress')}
                </Link>
              )}
              {quiz && <Link to={'/academy/lessons/' + item.lessonId}>{tr('Review lesson')}</Link>}
            </>
          ) : (
            <button className="primary" onClick={() => setIndex(index + 1)}>
              {tr('Next question')}
            </button>
          )}
        </div>
      )}
    </article>
  )
}
