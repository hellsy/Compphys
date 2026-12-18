"""Records the narrator for riemann_lernvideo_en.html with the Piper voice en_US-ryan-high
and embeds it into the page (one MP3 per beat, as data URIs between the VOICE markers).

    python3 make_voice.py

Needs: piper-tts, ffmpeg, Node.js + Playwright (to read the beat texts from the page).
The voice model is downloaded from huggingface.co on first use.
"""
import base64, json, os, re, subprocess, sys, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
PAGE = os.path.join(HERE, "riemann_lernvideo_en.html")
VOICE = "en_US-ryan-high"
VDIR = os.path.join(HERE, "..", "visual-journey", "voices")
CACHE = os.path.join(HERE, "voice_cache")


def speakable(t):
    for a, b in [("π(x)", "pi of x"), ("π²", "pi squared"), ("li(x)", "L I of x"), ("ψ(x)", "psi of x"),
                 ("Z(t)", "Z of t"), ("ζ", "zeta"), ("π", "pi"), ("σ", "sigma"), ("½", "one half"),
                 ("–", ", "), ("’", "'"), ("“", '"'), ("”", '"')]:
        t = t.replace(a, b)
    return re.sub(r"\s+", " ", t).strip()


def model():
    os.makedirs(VDIR, exist_ok=True)
    onnx = os.path.join(VDIR, VOICE + ".onnx")
    base = "https://huggingface.co/rhasspy/piper-voices/resolve/main/en/en_US/ryan/high/" + VOICE
    for ext, dst in ((".onnx", onnx), (".onnx.json", onnx + ".json")):
        if not os.path.exists(dst):
            print("download", base + ext); urllib.request.urlretrieve(base + ext, dst)
    return onnx


def beat_texts():
    js = """const { chromium } = require('playwright');
(async () => { const b = await chromium.launch(); const p = await b.newPage();
  await p.goto('file://' + process.argv[1]); await p.waitForTimeout(300);
  console.log(JSON.stringify(await p.evaluate(() => BEATS.map(x => x.text)))); await b.close(); })();"""
    out = subprocess.run(["node", "-e", js, PAGE], capture_output=True, text=True, check=True).stdout
    return json.loads(out.strip().splitlines()[-1])


def main():
    os.makedirs(CACHE, exist_ok=True)
    onnx, texts, uris = model(), beat_texts(), []
    for i, t in enumerate(texts):
        wav, mp3 = os.path.join(CACHE, f"b{i:02d}.wav"), os.path.join(CACHE, f"b{i:02d}.mp3")
        subprocess.run([sys.executable, "-m", "piper", "-m", onnx, "-f", wav, "--length-scale", "1.05",
                        "--sentence-silence", "0.35"], input=speakable(t).encode(), check=True, capture_output=True)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-ac", "1", "-ar", "22050",
                        "-b:a", "40k", mp3], check=True)
        uris.append("data:audio/mpeg;base64," + base64.b64encode(open(mp3, "rb").read()).decode())
        print(f"{i:2d} {os.path.getsize(mp3) // 1024:4d} KB  {t[:60]}")
    s = open(PAGE, encoding="utf8").read()
    block = "/*VOICE*/const VOICE = " + json.dumps(uris) + ";/*/VOICE*/"
    s, n = re.subn(r"/\*VOICE\*/.*?/\*/VOICE\*/", lambda m: block, s, flags=re.S)
    assert n == 1, "VOICE marker missing"
    open(PAGE, "w", encoding="utf8").write(s)
    print("embedded", len(uris), "clips")


if __name__ == "__main__":
    main()
