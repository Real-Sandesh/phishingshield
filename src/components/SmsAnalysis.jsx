import LegacyAnalysis from './detection/LegacyAnalysis'
export default function SmsAnalysis({ onResult }) {
  return <LegacyAnalysis type="sms" onResult={onResult} />
}
