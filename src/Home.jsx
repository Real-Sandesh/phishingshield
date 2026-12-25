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
    from: 'Account verification',
    text: 'https://paypal.com.verify.example/login',
    options: ['paypal.com', 'verify.example', 'login'],
    answer: 1,
    question: 'Which domain would you visit?',
    detail:
      'The host ends in verify.example. The familiar name on the left is a subdomain controlled by that site.',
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
      <h1>Practice lab</h1>
      <p className="lede">Three short challenges with fictional messages. Answers stay in this tab.</p>
      <div className="spread">
        <h2>
          Challenge {index + 1} of {lessons.length}
        </h2>
        <div className="actions">
          <button aria-label="Previous challenge" onClick={() => move(-1)}>
            Previous
          </button>
          <button aria-label="Next challenge" onClick={() => move(1)}>
            Next
          </button>
        </div>
      </div>
      <hr />
      <div>
        <div className="message">
          <strong>{item.from}</strong>
          <p>
            {item.type === 'URL' ? (
              <>
                https://
                <wbr />
                paypal.com.verify.example
                <wbr />
                /login
              </>
            ) : (
              item.text
            )}
          </p>
        </div>
        <h2>{item.question || 'Which detail puts your account most at risk?'}</h2>
        {item.options.map((label, i) => (
          <button
            key={label}
            className="answer"
            disabled={choice !== undefined}
            aria-pressed={choice === i}
            onClick={() => setAnswers({ ...answers, [index]: i })}
          >
            <span>{'ABC'[i]}. </span>
            {label}
          </button>
        ))}
        {choice !== undefined && (
          <p className="feedback" role="status">
            <strong>
              {choice === item.answer ? 'Correct. ' : 'Best answer: ' + item.options[item.answer] + '. '}
            </strong>
            {item.detail}
          </p>
        )}
        {done ? (
          <div className="spread">
            <strong>{score} of 3 correct</strong>
            <button
              className="text-link"
              onClick={() => {
                setAnswers({})
                setIndex(0)
              }}
            >
              Practice again
            </button>
          </div>
        ) : (
          choice !== undefined && (
            <button
              className="text-link"
              onClick={() => setIndex(lessons.findIndex((_, i) => answers[i] === undefined))}
            >
              Continue
            </button>
          )
        )}
      </div>
      <Link className="text-link" to="/detection">
        Check a URL
      </Link>
    </section>
  )
}
