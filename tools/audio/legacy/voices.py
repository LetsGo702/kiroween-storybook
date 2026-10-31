"""Design and save one ElevenLabs voice per character. python voices.py [id ...]  -> voices.json {id: voice_id}"""
import base64, json, os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import el

W = os.path.dirname(os.path.abspath(__file__))
VJ = os.path.join(W, 'voices.json')

D = {
    'announcer': ('Deep, booming, gravelly male arcade fighting game announcer in his 40s, American, hyped and theatrical, huge powerful projection like a 90s Street Fighter or Mortal Kombat announcer, studio quality',
                  'Round one! Fight! K.O.! Perfect! You win! Final round! Time! Bonus stage! Stage clear! Game over! Get ready for the next battle, warrior!'),
    'ren': ('Young Japanese man in his early twenties, a disciplined karate fighter, calm and focused voice that becomes explosive and fierce when he shouts, slight Japanese accent, studio quality',
            'Hah! Rising Dragon! Ki Blast! Cyclone Kick! Your stance is weak. Train harder and face me again. Dragon Fury!'),
    'bruno': ('Huge Croatian wrestler-strongman in his late thirties, very deep, booming, jovial and loud voice, thick Eastern European accent, laughs easily, studio quality',
              'Ha ha! Come here, little one! Bear Hug Piledriver! Bull Rush! Iron Lariat! Mountain Drop! Nobody escapes the Bear!'),
    'hollow': ('An empty haunted suit of samurai armour speaking, hollow, echoing, eerie and calm male voice with a metallic resonance, slow and menacing, studio quality',
               'Nobody inside. Nowhere to hide. Iaido. Ghost Flame. Phantom Blade. Last Cut. Your fear echoes in this empty shell.'),
    'lyra': ('Confident young woman in her twenties, sharp, cool and slightly cocky voice, crisp American accent, a lightning-wielding zoner who keeps enemies at a distance, studio quality',
             'Keep your distance! Arc Bolt! Sky Lance! Static Field! Thunderhead! You never even got close, did you?'),
    'jet': ('Energetic young Nigerian-British man in his early twenties, fast-talking, hyped and playful voice, London accent, a lightning-fast street fighter, studio quality',
            'Too slow, bruv! Rocket Knee! Slide Breaker! Rush Feint! Afterburner! Fastest dash in the city, believe it!'),
    'sable': ('A male assassin in his late thirties with a very deep bass-baritone voice, dark chest resonance, a dry gravelly edge and a subtle French accent. Cold, intimidating and quietly menacing, patient and dangerous. Controlled, clipped delivery with threatening confidence. His battle cries are low, guttural and forceful. Clear intelligible words, close-miked dry studio recording.',
              'Patience. Then a razor disc. Moon Flip. Hook Line. Eclipse. You moved first. That was your mistake.'),
    'meilin': ('Young Chinese woman in her twenties, a kung fu master, bright, sharp and spirited voice, quick and precise, light Chinese accent, studio quality',
               'Hyah! Tiger Claw! Crane Leap! Snake Coil! Hundred Petals! Three stances, and you guessed wrong every time!'),
    'otto': ('Eccentric older German mad scientist in his sixties, nasal, gleeful and cackling voice, theatrical villain energy, German accent, studio quality',
             'Ah ha ha! Grapple Claw! Drone Shot! Mine Drop! Overclock! My machines never miss, my dear test subject!'),
    'tama': ('Massive Samoan rugby player in his thirties, very deep, warm, calm and powerful voice, Pacific Islander accent, an armoured giant, studio quality',
             'Hit me with your best shot, bro. Ground Slam! Scrum Charge! Iron Wall! Tidal Wave! You can not move a mountain.'),
    'ines': ('Proud Spanish matadora in her late twenties, elegant, fiery and daring voice, Spanish accent, theatrical and confident, studio quality',
             'Ole! Come, charge me if you dare! Rebolera! Banderilla! Estocada! Faena Final! The bull always falls.'),
    'ama': ('Charismatic Ghanaian woman in her twenties, a DJ and rhythm fighter, energetic, groovy and confident voice, Ghanaian accent, studio quality',
            'Feel the beat! Stage Dive! Boom! Snap! Rimshot! Drop the beat! You fight to my rhythm or not at all!'),
    'vesper': ('An elegant clockwork automaton duelist, precise, cold, measured and slightly mechanical androgynous voice with a faint ticking cadence, refined British accent, studio quality',
               'Every strike lands on the tick. Pendulum. Quarter Past. Chime. Rewind. Deja vu. Your time has run out.'),
    'lumen': ('A small ethereal moth spirit, soft, airy, whispery and dreamy high voice, childlike curiosity with a mysterious edge, gender neutral, studio quality',
              'Drawn to the light... drawn to you. Dust Veil! Scatter! Updraft! Flit! Constellation! Shine with me forever.'),
    'bobo': ('A cute, chubby, friendly giant monster, goofy, deep but childish and happy voice, burbly and playful, loves food, studio quality',
             'Bobo hungry! Gulp! Big Mouth! Belly Bounce! Spit Bubble! Kaiju Time! Bobo happy, Bobo huge!'),
    'thug': ('Wiry street thug in his twenties, rough, cocky and mean voice, American street accent, sneering, studio quality',
             'Hey! You lost or somethin? This is our street. Get him, boys! Argh! You got lucky, punk. I will be back for you.'),
    'brute': ('Huge bald bruiser in his forties, extremely deep, slow, rough and menacing voice, growling, American accent, studio quality',
              'You. Me. Right now. Hrraagh! I will crush you into the pavement. Nobody walks down this street without paying.'),
}


def design(vid):
    desc, text = D[vid]
    if len(text) < 110:
        text += ' Step into the ring and show me what you have got.'
    r = el.call('/v1/text-to-voice/design', {'voice_description': desc, 'text': text, 'model_id': 'eleven_ttv_v3'}, raw=False)
    prev = r['previews']
    os.makedirs(os.path.join(W, 'previews'), exist_ok=True)
    for i, p in enumerate(prev):
        open(os.path.join(W, 'previews', f'{vid}_{i}.mp3'), 'wb').write(base64.b64decode(p['audio_base_64']))
    return prev


def save(vid, generated_voice_id):
    desc, _ = D[vid]
    r = el.call('/v1/text-to-voice', {'voice_name': f'HF {vid}', 'voice_description': desc,
                                      'generated_voice_id': generated_voice_id}, raw=False)
    return r['voice_id']


if __name__ == '__main__':
    ids = sys.argv[1:] or list(D)
    voices = json.load(open(VJ)) if os.path.exists(VJ) else {}
    for vid in ids:
        if vid in voices:
            print(vid, 'already', voices[vid]); continue
        prev = design(vid)
        # pick the preview with the most energy-like duration (longest = most complete read)
        best = max(range(len(prev)), key=lambda i: prev[i].get('duration_secs', 0))
        voices[vid] = save(vid, prev[best]['generated_voice_id'])
        json.dump(voices, open(VJ, 'w'), indent=1)
        print(vid, 'saved', voices[vid], 'from preview', best, 'of', len(prev))
