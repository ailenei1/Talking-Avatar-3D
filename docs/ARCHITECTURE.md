# Arhitectura sistemului

## 1. Scop
TalkingAvatar3D demonstrează un pipeline local de conversație om–avatar: promptul este transmis către Ollama, textul este primit incremental, iar răspunsul este redat vocal și reprezentat prin animație facială procedurală.

## 2. Module
1. **Frontend Three.js** – construiește scena 3D, avatarul procedural, camera, luminile și animația.
2. **Backend FastAPI** – validează cererile și transmite fluxul Ollama către browser ca NDJSON.
3. **Ollama** – generează răspunsuri folosind un model local.
4. **Web Speech API** – sintetizează textul cu vocile disponibile în browser/Windows.
5. **Mapper de viseme** – clasifică segmentele de text în forme vizuale simplificate.

## 3. Flux de date
```text
Utilizator
   |
   v
Browser / UI
   | POST /api/chat
   v
FastAPI
   | POST /api/chat (stream=true)
   v
Ollama local
   | token-uri JSON
   v
FastAPI NDJSON stream
   |
   +--> text afișat incremental
   |
   +--> SpeechSynthesisUtterance
             |
             +--> onboundary
                     |
                     v
                Mapper viseme
                     |
                     v
             Morph target weights
                     |
                     v
                Avatar Three.js
```

## 4. Modelul de animație
Gura utilizează un set de forme-țintă: `open`, `wide`, `round`, `closed`. Valorile sunt interpolate exponențial spre ținta curentă:

`w(t+dt) = w(t) + (target - w(t)) * (1 - exp(-k * dt))`

Această formulă produce tranziții continue și independente de rata de cadre, pentru `k > 0`.

## 5. Maparea simplificată
- A, Ă, Â, E → deschidere.
- I și consoane dentale/alveolare → întindere.
- O, U, Â, Î → rotunjire (regulă simplificată).
- B, M, P → închidere.
- F, V → contact labiodental aproximat.

Maparea din prototip este euristică: evenimentele word-boundary declanșează o secvență estimată de forme pentru caracterele cuvântului. Aceasta reduce menținerea unei singure forme pe tot cuvântul, dar nu înlocuiește un sistem G2P/forced alignment și nu oferă timpi fonetici măsurați. Evenimentele `boundary` ale Web Speech API pot varia în funcție de browser și voce.

## 6. Optimizare
- Pixel ratio limitat la 2.
- Geometrie procedurală cu nivel moderat de detaliu.
- Interpolare exponențială folosind delta time.
- Streaming NDJSON pentru a evita așteptarea întregului răspuns.
- Istoric conversațional limitat la ultimele mesaje în backend.

## 7. Evaluare experimentală
Se recomandă măsurarea:
- latenței până la primul token;
- FPS mediu în scena 3D;
- latenței de la evenimentul vocal `boundary` la schimbarea vizemei;
- comportamentului în română și engleză;
- consumului CPU/RAM cu modelul ales.

## 8. Limitări
Vocea este generată de browser, nu de un motor TTS server-side dedicat. Nu toate vocile emit evenimente `boundary` la nivel de cuvânt. Pentru o versiune de cercetare mai avansată se poate integra Piper TTS cu aliniere temporală fonetică și un model GLB cu blendshapes faciale standardizate.
