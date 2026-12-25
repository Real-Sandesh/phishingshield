import LegacyAnalysis from './detection/LegacyAnalysis'
export default function UrlAnalysis({ onResult }) {
  return <LegacyAnalysis type="url" onResult={onResult} />
}
