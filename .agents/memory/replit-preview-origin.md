---
name: Replit preview origin behind a port
description: Why same-origin checks can reject requests from the Replit preview
---
When the preview is opened with `:5000` in the URL, the browser's Origin includes the port, but the local server sees a request URL without it. A strict origin/host comparison then rejects every POST. Allow that one exact preview origin through a dev-only variable.

**Why:** signup failed with "Request blocked." even though port-less and localhost curl tests did not reproduce the real browser case.

**How to apply:** test POSTs against the public preview URL with the matching Origin header, not only 127.0.0.1.
