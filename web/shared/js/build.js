// The version of both apps: the build, the date of the release and a letter per release that day (2026-11-24c, 2026-11-24d, …).
// Set it here and only here, once per release, then run tools/files.py: it writes the build into each app's service worker
// (sw.js), and that is how a phone sees that there is a new one. The settings show it, and it goes along in exports and
// debug notes.
const APP_BUILD = "2026-12-23a";
