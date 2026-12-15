# The Geometry of the Primes (Riemann hypothesis, part II)

Sequel to `riemann/visual-journey/`. Why geometry proved the Riemann hypothesis for curves over finite fields
(Hasse, Weil, Deligne) and why the same idea for the integers needs a surface Spec ℤ × Spec ℤ that nobody can build yet.
The hypothesis itself is still open.

- `journey/primes_geometry.mp4` – video with burnt-in subtitles
- `journey/primes_geometry_nosub.mp4` – clean version with a switchable subtitle track, `journey/primes_geometry.en.srt`
- `journey/primes_geometry.js` – storyboard for the video-baukasten (scenes + narration), `tikz/`, `*.musik.json`
- `interaktiv/primes_geometry_en.html` – interactive learning page (8 chapters, sliders, quiz)

Build (from the repo root, with `hellsy/video-baukasten` next to it):

    python3 ../video-baukasten/audio.py voice primes-geometry/journey/primes_geometry.js
    node ../video-baukasten/baukasten.js primes-geometry/journey/primes_geometry.js
    python3 ../video-baukasten/audio.py mix primes-geometry/journey/primes_geometry.js
    NOSUB=1 node ../video-baukasten/baukasten.js primes-geometry/journey/primes_geometry.js
    NOSUB=1 python3 ../video-baukasten/audio.py mix primes-geometry/journey/primes_geometry.js
