# Crediti

## Modelli 3D delle auto importate
Alcune carrozzerie vengono da modelli 3D liberi, poi caricaturati nel banco delle proporzioni (`tests/proporzioni/`).
La licenza (Creative Commons Attribuzione) chiede di citare autore, modello, licenza e di dire che il modello è stato modificato.
I crediti si vedono anche nel gioco: scheda dell'auto nel Garage e «Crediti dei modelli 3D» nel pannello Auto. Ogni auto importata li porta in `auto-importate/<chiave>/modello.json` (campo `credito`).

| Auto nel gioco | Modello originale | Autore | Licenza | Modifiche |
|---|---|---|---|---|
| Mazzancolla Rotante | [Mazda RX7 Stylised](https://sketchfab.com/3d-models/mazda-rx7-stylised-898e9be8c8964f6298188a2901216e80) | [SheldonJ99](https://sketchfab.com/sheldonj99) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | proporzioni cambiate, passaruota aggiunti, ruote e freni tolti, colore e sotto del gioco |
| Delizia Integrale | [Lancia Delta Integrale HF - low poly & stylized](https://sketchfab.com/3d-models/lancia-delta-integrale-hf-low-poly-stylized-53c209053aed4ec0b7e6eaab598b3351) | [madizon](https://sketchfab.com/madizon) | [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) | misure vere (Adattatore), proporzioni cambiate e passaruota aggiunti (banco), ruote e scarico tolti; l'immagine dell'autore resta, svuotata dove c'è la vernice per cambiarne il colore |

Testo della licenza, come richiesto:
- This work is based on "Mazda RX7 Stylised" (https://sketchfab.com/3d-models/mazda-rx7-stylised-898e9be8c8964f6298188a2901216e80) by SheldonJ99 (https://sketchfab.com/sheldonj99) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)
- This work is based on "Lancia Delta Integrale HF - low poly & stylized" (https://sketchfab.com/3d-models/lancia-delta-integrale-hf-low-poly-stylized-53c209053aed4ec0b7e6eaab598b3351) by madizon (https://sketchfab.com/madizon) licensed under CC-BY-4.0 (http://creativecommons.org/licenses/by/4.0/)

## Dati delle piste
| Pista | Percorso | Quote e misure | Da citare |
|---|---|---|---|
| Bacino Arido | © OpenStreetMap contributors, [ODbL](https://www.openstreetmap.org/copyright) | USGS 3DEP, pubblico dominio | OpenStreetMap: è nella nota della pista |
| Onda Costruita | © OpenStreetMap contributors, ODbL | GSI, ente cartografico giapponese | OpenStreetMap nella nota; **GSI manca** |
| Il Muggito | © OpenStreetMap contributors, ODbL | Regione Toscana, Geoscopio | OpenStreetMap nella nota; **licenza toscana da controllare** |
| Le Dune | © OpenStreetMap contributors, ODbL | ortofoto PDOK (CC BY 4.0), rilievo AHN4 (CC0) | tutto nella nota |
| Acqua Rossa | © OpenStreetMap contributors, ODbL | rilievo SPW 2021-22 (CC BY 4.0); ortofoto usata solo per misurare | tutto nella nota |

## Codice e metodi di altri
- **Three.js r187**, licenza MIT: testo in `vendor/three.LICENSE.txt`.
- **engine-sound-generator** di Antonio-R1, licenza MIT: il motore fisico del suono (`js/sintesi.js`) ne è un adattamento. Testo della licenza in fondo.
- **K1999** di Rémi Coulom: l'idea della traiettoria ideale, codice nostro.
- Caratteri del banco di prova: **Barlow Condensed** e **Inter**, chiesti a Google Fonts da `index.html` quando c'è internet. Licenza SIL Open Font (a memoria, da ricontrollare).

## Registro
Tutto il materiale che finisce nel gioco pubblicato. Lo controlla `tests/provenienza.py`: **un file nuovo entra insieme alla sua riga.** La colonna «Come è nato» serve anche a un eventuale negozio come Steam, che chiede di dichiarare i contenuti fatti con l'IA (regole da rileggere al momento: cambiano).

| File | Cos'è | Come è nato | Licenza |
|---|---|---|---|
| `auto-importate/mazzancolla_rotante/carrozzeria.glb` | carrozzeria | modello di SheldonJ99, modificato | CC BY 4.0, vedi sopra |
| `auto-importate/delizia_integrale/carrozzeria.glb` `auto-importate/delizia_integrale/livrea.png` | carrozzeria e sua immagine | modello di madizon, modificato; scritte rifatte col nostro carattere | CC BY 4.0, vedi sopra |
| `css/hud/*.ttf` | caratteri dei cruscotti e della vernice | nostri: scritti da Claude in codice (`css/hud/genera_font.py`) | nostri |
| `abbozzi/trattoria-viva/bacheca/*.ttf` `abbozzi/trattoria-viva/macchina/*.ttf` `abbozzi/trattoria-viva/stampante/*.ttf` | caratteri dei menu e dello scontrino | nostri: ognuno ha il suo `genera_font.py` | nostri |
| `abbozzi/trattoria-viva/insegna/*.png` | insegna, logo, icona | nostri: disegnati in codice (`dipingi.py`) | nostri |
| `abbozzi/trattoria-viva/piloti/*.png` `abbozzi/trattoria-viva/piloti/*.webp` | piloti, facce, pieghe delle polaroid | nostri: modelli 3D scritti in codice e fotografati, pieghe calcolate | nostri |
| `snd/engine_*.wav` | sei giri di motore registrati | domasx2, OpenGameArt | CC0 (citarlo non è obbligatorio) |
| `snd/serie_*.wav` `snd/rivali_*.wav` | motori a campioni | nostri: registrati dall'officina del suono | nostri; il motore dell'officina deriva da engine-sound-generator (MIT) |
| `vendor/*` | Three.js | file ufficiali, non modificati | MIT |

Le auto e le piste non sono file: sono numeri dentro `js/`, scritti da Claude con Lorenzo. Le auto sono ispirate a modelli veri, senza marchi né nomi.

## Licenza di engine-sound-generator
```
MIT License

Copyright (c) 2021-2022 Antonio-R1

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```
