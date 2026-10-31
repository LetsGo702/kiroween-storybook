"""Credits used per day (the key lacks user_read, so the remaining balance is not readable). python tools/audio/usage.py [days]"""
import sys, os, time, datetime
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el

days = int(sys.argv[1]) if len(sys.argv) > 1 else 3
now = int(time.time() * 1000)
r = el.call('/v1/usage/character-stats', query={'start_unix': now - days * 86400000, 'end_unix': now}, raw=False)
for t, v in zip(r['time'], r['usage']['All']):
    print(datetime.datetime.fromtimestamp(t / 1000, datetime.UTC).date(), int(v))
