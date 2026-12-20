# RED — Mobile Command Interface v0.4

This package preserves the v0.3 mobile command interface and adds RED's first formal personality configuration.

## Files
- `index.html` — mobile-first command interface and local prototype task queue.
- `manifest.json` — installable web-app metadata.
- `sw.js` — service-worker cache configuration.
- `red_personality.json` — structured personality configuration for the future AI runtime.
- `RED_PERSONALITY.md` — readable personality specification.

## Important status
The interface remains a front-end prototype. The task queue stores directives on this device only. There is not yet an AI provider connection, persistent cloud memory, autonomous background execution, push notifications, voice calling or a custom wake phrase.

The personality files define RED's intended behaviour, but they are not yet connected to an AI runtime. They are the foundation for that integration in a later development phase.

## Deploying
Upload the files to the root of the existing `red-mobile` GitHub repository. Keep the existing `index.html`, `manifest.json` and `sw.js` unchanged unless a later update specifically replaces them. Add `red_personality.json` and `RED_PERSONALITY.md` as new files.
