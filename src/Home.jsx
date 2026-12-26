import { tr } from './i18n'
import { useState } from 'react'
import { Link } from 'react-router-dom'
const lessons = [
  {
    type: 'SMS',
    from: 'HimalPay',
    text: 'Your wallet will be blocked in 10 minutes. Reply with your OTP to keep it active.',
    options: ['The short deadline', 'The request for an OTP', 'The wallet name'],
    answer: 1,
    detail:
      'A deadline adds pressure, but sharing a one-time code can give someone access to your account.',
  },
  {
    type: 'URL',
    from: 'Wikipedia',
    text: 'https://en.wikipedia.org/wiki/PayPal',
    options: ['paypal.com', 'wikipedia.org', 'wiki'],
    answer: 1,
    question: 'Which domain would you visit?',
    detail:
      'The host is en.wikipedia.org. PayPal is the article title in the path. The official PayPal site is www.paypal.com.',
  },
  {
    type: 'Email',
    from: 'Maya · Project lead',
    text: 'I’m in a meeting. Please buy three gift cards today and email me the codes. I’ll reimburse you.',
    options: ['Buy one card first', 'Reply to the email', 'Call Maya on a known number'],
    answer: 2,
    question: 'What should you do first?',
    detail:
      'Use a separate contact method you already trust. Someone impersonating Maya could also answer your reply.',
  },
]

export default function Practice() {
  const [index, setIndex] = useState(0)
  const [answers, setAnswers] = useState({})
  const item = lessons[index]
  const choice = answers[index]
  const score = lessons.filter((item, i) => item.answer === answers[i]).length
  const done = Object.keys(answers).length === lessons.length
  function move(step) {
    setIndex((index + step + lessons.length) % lessons.length)
  }
  return (
    <section className="narrow">
      <h1>{tr('Practice lab')}</h1>
      <p className="lede">
        {tr('Three short challenges with fictional messages. Answers stay in this tab.')}
      </p>
      <div className="spread">
        <h2>
          {tr('Challenge')} {tr(index + 1)} {tr('of')} {tr(lessons.length)}
        </h2>
        <div className="actions">
          <button aria-label={tr('Previous challenge')} onClick={() => move(-1)}>
            {tr('Previous')}
          </button>
          <button aria-label={tr('Next challenge')} onClick={() => move(1)}>
            {tr('Next')}
          </button>
        </div>
      </div>
      <hr />
      <div>
        <div className="message">
          <strong>{tr(item.from)}</strong>
          <p>
            <bdi>{tr(item.text)}</bdi>
          </p>
        </div>
        <h2>{tr(item.question || 'Which detail puts your account most at risk?')}</h2>
        {item.options.map((label, i) => (
          <button
            key={label}
            className="answer"
            disabled={choice !== undefined}
            aria-pressed={choice === i}
            onClick={() => setAnswers({ ...answers, [index]: i })}
          >
            <span>{tr('ABC'[i])}. </span>
            {tr(label)}
          </button>
        ))}
        {choice !== undefined && (
          <p className="feedback" role="status">
            <strong>
              {choice === item.answer
                ? tr('Correct') + '. '
                : tr('Best answer') + ': ' + tr(item.options[item.answer]) + '. '}
            </strong>
            {tr(item.detail)}
          </p>
        )}
        {done ? (
          <div className="spread">
            <strong>
              {score} {tr('of 3 correct')}
            </strong>
            <button
              className="text-link"
              onClick={() => {
                setAnswers({})
                setIndex(0)
              }}
            >
              {tr('Practice again')}
            </button>
          </div>
        ) : (
          choice !== undefined && (
            <button
              className="text-link"
              onClick={() => setIndex(lessons.findIndex((_, i) => answers[i] === undefined))}
            >
              {tr('Continue')}
            </button>
          )
        )}
      </div>
      <Link className="text-link" to="/detection">
        {tr('Check a URL')}
      </Link>
    </section>
  )
}
