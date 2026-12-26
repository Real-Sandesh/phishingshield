# Detection Center

The default export in index.js is mounted at /, /scanner and /detection. The same component handles /email, /sms and /qr. Redacted reports are shown in /history by Activity.jsx. Batch checks run locally at /batch.

Keep rule weights, explanations and redacted report reconstruction in riskSummary.js. The scanner uses analysisEngine.js for input parsing and the bundled tldts suffix list to identify domains without a network request. Keep lexical metrics, brand configuration and hosting providers in signals.js. History can render from rule identifiers without loading the domain list.

For live inspection setup, API details, test commands and deployment guidance see the [project README](../../../README.md).
