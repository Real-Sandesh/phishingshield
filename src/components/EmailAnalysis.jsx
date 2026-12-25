import LegacyAnalysis from './detection/LegacyAnalysis'
export default function EmailAnalysis({ onResult }) {
  return <LegacyAnalysis type="email" onResult={onResult} />
}
