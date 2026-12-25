# Detection Center

The default export in index.js is mounted at / and /detection. The same component handles /email, /sms and /history. Batch checks run locally at /batch. Keep scoring rules in analysisEngine.js and lexical metrics, brand configuration and hosting suffixes in signals.js. The server reuses both modules.

For live inspection setup, API details, test commands and deployment guidance see the [project README](../../../README.md).
