# Design: performance and release

Only the current and turning scenes are displayed at any time. The next spread hydrates in the
background.

Phone tier: half-size art, no shade copies, fewer particles, 1.5× canvas DPR cap.

Camera and MediaPipe (~17 MB) load only after the reader invites and accepts the camera.

The GitHub Pages workflow uploads `site/` as the artifact. The Cloudflare deployment and the
claude.ai Artifact preview publish the same files.
