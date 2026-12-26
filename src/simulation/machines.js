// The participant can only send one of these actions. No form values cross the channel.
export const transitions = {
  waiting: { paste: 'address', stop: 'stopped' },
  address: { open: 'page', stop: 'stopped' },
  page: { fill: 'filled', report: 'reported', stop: 'stopped' },
  filled: { submit: 'submitted', report: 'reported', stop: 'stopped' },
}
export const eventLabels = {
  waiting: 'Training address created',
  address: 'VM 2 pasted the address',
  page: 'VM 2 opened the training page',
  customized: 'Practice account selected',
  filled: 'Demo account selected',
  submitted: 'Demo sign-in submitted',
  reported: 'Page reported',
  stopped: 'Simulation stopped',
}
export function advance(run, action, time) {
  if (!run || typeof action !== 'string') return run
  if(run.step==='page'&&action==='practice')return {...run,step:'submitted',events:[...run.events,{step:'customized',time},{step:'submitted',time}]}
  const options = transitions[run.step]
  if (!options || !Object.hasOwn(options, action)) return run
  const step = options[action]
  return { ...run, step, events: [...run.events, { step, time }] }
}
export const trainingAddress = (run) => 'training.test/' + run.platform + '/' + run.id.slice(0, 6)
export const demoUser = 'learner@example.invalid'
export const demoMask = '••••••••••'
