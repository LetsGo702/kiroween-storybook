# Tasks: performance and release

- [x] 1. Frame monitor and low tier
- [x] 2. Headless QA at 1440×900 and 390×844 (`tools/qa.py`)
- [x] 3. Pages workflow (`.github/workflows/pages.yml`, not enabled; live site deploys to Cloudflare by the owner)
- [ ] 4. Cold-load measurement on a real phone over 4G
- [x] 5. Memory diagnostics: `window.__mem()` estimate, error log, and "previous visit was killed" note in `?debug=1` (`site/js/memory.js`)
- [x] 6. One camera stream + one landmarker per visit; DPR caps; off-screen spreads release art and narration; tear texture released after the tear
- [x] 7. WebKit soak (`tools/memory_qa.py --only webkit`, 844×390 @3×, iPhone UA): 3 passes forward and back, no growth, no errors
- [x] 8. WebKit replay of the owner's crash path ("show me how again" → hands → practice, 5 rounds, second camera tab open): flat memory, no errors
- [ ] 9. Confirm on a physical iPhone (Safari): read the whole book with hands on, rotate, revisit; `?debug=1` shows no killed visit
