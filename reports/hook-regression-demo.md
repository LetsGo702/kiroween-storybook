# validate-timeline hook: regression caught and recovered (2026-10-31)

Command run by the hook: `python tools/check_timeline.py` (on save of site/js/scenes.js).

## 1. Injected regression
In spread 02, the door leaf's swing was divided by a zero-width progress segment
(`ry: -fold(...) / seg(s.p, 0.9, 0.9)`), which yields NaN/Infinity for most scroll positions.

exit code 1
```
{
 "pieces": 94,
 "samples": 2100,
 "errors": [
  "02 non-finite ry at p=0.4109772034526137",
  "02 non-finite ry at p=0.6285769586028745",
  "02 non-finite ry at p=0.06405240514439747",
  "02 non-finite ry at p=0.2348535221385336",
  "02 non-finite ry at p=0.43091405592337995",
  "02 non-finite ry at p=0.38280355518331644",
  "02 non-finite ry at p=0.36894935565744147",
  "02 non-finite ry at p=0.02079150755949255",
  "02 non-finite ry at p=0.17013619752261477",
  "02 non-finite ry at p=0.8309806893287939",
  "02 non-finite ry at p=0.5432029213057417",
  "02 non-finite ry at p=0.06330494806741149",
  "02 non-finite ry at p=0.7345243074113282",
  "02 non-finite ry at p=0.30866703598026146",
  "02 non-finite ry at p=0.08525556523481959",
  "02 non-finite ry at p=0.05562825003235494",
  "02 non-finite ry at p=0.557376779402304",
  "02 non-finite ry at p=0.15139621827631977",
  "02 non-finite ry at p=0.28324521363099286",
  "02 non-finite ry at p=0.6665437478570313"
 ]
}
```

## 2. Reverted
exit code 0
```
{
 "pieces": 94,
 "samples": 2100,
 "errors": []
}
```
