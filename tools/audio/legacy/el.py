"""ElevenLabs API helpers (key read from HKCU\\Environment, never printed)."""
import json, os, sys, time, winreg, urllib.request, urllib.error, urllib.parse


def key():
    with winreg.OpenKey(winreg.HKEY_CURRENT_USER, 'Environment') as k:
        return winreg.QueryValueEx(k, 'ELEVENLABS_API_KEY')[0].strip()


KEY = key()
BASE = 'https://api.elevenlabs.io'


def call(path, body=None, method=None, query=None, raw=True, retries=4):
    url = BASE + path + ('?' + urllib.parse.urlencode(query) if query else '')
    data = json.dumps(body).encode() if body is not None else None
    for attempt in range(retries):
        req = urllib.request.Request(url, data=data, method=method or ('POST' if data else 'GET'),
                                     headers={'xi-api-key': KEY, 'Content-Type': 'application/json'})
        try:
            with urllib.request.urlopen(req, timeout=180) as r:
                out = r.read()
                return (out, dict(r.headers)) if raw else json.loads(out)
        except urllib.error.HTTPError as e:
            msg = e.read().decode(errors='replace')
            if e.code in (429, 500, 502, 503) and attempt < retries - 1:
                time.sleep(5 * (attempt + 1)); continue
            raise RuntimeError(f'{e.code} {msg[:400]}')
        except urllib.error.URLError:
            if attempt < retries - 1:
                time.sleep(5); continue
            raise


def sfx(text, out, duration=None, influence=0.45, fmt='pcm_48000'):
    body = {'text': text, 'prompt_influence': influence}
    if duration:
        body['duration_seconds'] = duration
    data, hdr = call('/v1/sound-generation', body, query={'output_format': fmt})
    open(out, 'wb').write(data)
    return hdr


def tts(voice_id, text, out, model='eleven_v3', settings=None, fmt='pcm_48000'):
    body = {'text': text, 'model_id': model}
    if settings:
        body['voice_settings'] = settings
    data, hdr = call(f'/v1/text-to-speech/{voice_id}', body, query={'output_format': fmt})
    open(out, 'wb').write(data)
    return hdr


if __name__ == '__main__':
    h = sfx(sys.argv[1], sys.argv[2], float(sys.argv[3]) if len(sys.argv) > 3 else None)
    print({k: v for k, v in h.items() if k.lower() in ('content-type', 'character-cost', 'x-character-count', 'request-id')})
