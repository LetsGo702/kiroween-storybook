"""Search the ElevenLabs Voice Library (free, voices_read). python tools/audio/find_voice.py "query" ["query" ...]"""
import sys, os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el

seen = set()
for q in sys.argv[1:]:
    r = el.call('/v1/shared-voices', query={'search': q, 'page_size': 15, 'sort': 'cloned_by_count'}, raw=False)
    for v in r.get('voices', []):
        if v['voice_id'] in seen:
            continue
        seen.add(v['voice_id'])
        desc = (v.get('description') or '').replace('\n', ' ')[:160]
        print(f"{v['voice_id']} | {v['name'][:38]} | {v.get('age')} {v.get('gender')} {v.get('accent')} | "
              f"{v.get('use_case')} | clones {v.get('cloned_by_count')} | {desc}")
