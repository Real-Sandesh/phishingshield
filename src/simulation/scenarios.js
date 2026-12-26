// All addresses in the lab are display-only examples.
export const platforms = {
  instagram: {
    service: 'Instagram',
    host: 'www.instagram.com',
    brand: 'InstaDemo',
    label: 'Photo sharing',
  },
  facebook: {
    service: 'Facebook',
    host: 'www.facebook.com',
    brand: 'FaceDemo',
    label: 'Social network',
  },
  tiktok: { service: 'TikTok', host: 'www.tiktok.com', brand: 'TikDemo', label: 'Short videos' },
  snapchat: { service: 'Snapchat', host: 'www.snapchat.com', brand: 'SnapDemo', label: 'Messaging' },
  microsoft: { service: 'Microsoft', host: 'www.microsoft.com', brand: 'MicroDemo', label: 'Workspace' },
}

export const scenarios = {
  verify: {
    label: 'Account will be locked',
    text: 'Unusual sign-in detected. Verify now or your account will be locked in 10 minutes.',
    flags: [
      'A short deadline pushes you to act fast',
      'A threat of losing your account',
      'The address bar does not show the real site',
    ],
  },
  prize: {
    label: 'You won a prize',
    text: 'You were selected for a reward. Sign in to claim it.',
    flags: [
      'A reward you never asked for',
      'Signing in is required to claim it',
      'The address bar does not show the real site',
    ],
  },
  copyright: {
    label: 'Copyright complaint',
    text: 'Your post broke copyright rules. Appeal today or it will be removed.',
    flags: [
      'Fear of punishment',
      'A support message asking you to log in',
      'The address bar does not show the real site',
    ],
  },

  settings: {
    label: 'Privacy settings',
    text: 'You changed your profile visibility in settings. Your changes are saved. No action is needed.',
    routine: true,
    flags: [
      'The hostname matches the official reference',
      'The notice confirms an action you just took',
      'No password, payment or urgent action is requested',
    ],
  },
  summary: {
    label: 'Weekly update',
    text: 'Your weekly activity summary is ready. You can review it in the app whenever you like.',
    routine: true,
    flags: [
      'The hostname matches the official reference',
      'There is no pressure to act immediately',
      'You can check the update by opening the app yourself',
    ],
  },
}

export const scenarioIds = Object.keys(scenarios)
export function chooseScenario(choice, previous) {
  if (choice !== 'mixed') return choice
  const choices = scenarioIds.filter((key) => key !== previous)
  return choices[Math.floor(Math.random() * choices.length)]
}
export function addresses(platform, scenario) {
  const { host } = platforms[platform]
  const known = 'https://' + host + '/'
  const shown = scenarios[scenario].routine
    ? known
    : scenario === 'verify'
      ? 'https://' + host + '.account-review.test/'
      : (scenario === 'prize' ? 'https://rewards.test/' : 'https://appeals.test/') + host
  return { known, shown }
}
export function assess(scenario, decision) {
  if (decision === 'stopped') return null
  return Boolean(scenarios[scenario].routine) === (decision === 'routine')
}
