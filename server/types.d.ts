export interface Check {
  category: 'Threat Intel' | 'URL Heuristics' | 'Hosting/PaaS' | 'Domain/TLS' | 'Page Content'
  signal: string
  status: 'pass' | 'warn' | 'fail' | 'info'
  scoreImpact: number
  explanation: string
}
export interface Report {
  normalizedUrl: string
  finalUrl: string | null
  score: number
  verdict: 'Low' | 'Medium' | 'High'
  confidence: 'limited' | 'medium' | 'high'
  redirectChain: { url: string; status: number }[]
  checks: Check[]
  telemetry: {
    domainAgeDays: number | null
    hostingPlatformFlag: boolean
    tlsIssuer: string | null
    [key: string]: unknown
  }
  disclaimer: string
}
