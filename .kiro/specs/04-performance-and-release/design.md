# Design: performance and release

- Only the current and turning scenes are displayed; the next spread hydrates in the background.
- Phone tier: half-size art, no shade copies, fewer particles, 1.5x canvas DPR cap.
- Camera and MediaPipe (about 17 MB) load only after the camera is invited and accepted.
- GitHub Pages workflow uploads `site/` as the artifact; the claude.ai Artifact preview publishes the same files.
