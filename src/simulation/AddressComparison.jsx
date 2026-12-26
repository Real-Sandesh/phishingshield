import { tr } from '../i18n'
export default function AddressComparison({ address }) {
  const { hostname, pathname } = new URL(address.shown)
  const matches = address.shown === address.known
  const explanation = matches
    ? 'The hostname matches. Check what the message asks you to do.'
    : pathname === '/'
      ? 'The extra ending changes the destination.'
      : 'A name after the slash is part of the path, not the hostname.'
  return (
    <div className="sim-compare sim-hosts">
      <div>
        {tr('Official address')}
        <bdi dir="ltr">
          https://<strong>{new URL(address.known).hostname}</strong>/
        </bdi>
      </div>
      <div>
        {tr('Shown address')}
        <bdi dir="ltr">
          https://<strong className={matches ? 'success' : 'warn'}>{hostname}</strong>
          {pathname}
        </bdi>
      </div>
      <span>{tr(explanation)}</span>
    </div>
  )
}
