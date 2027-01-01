# Red Drift

One-screen asteroid shooter. `game.blood` holds all the rules; `shell.html` draws, plays sound and reads input.

**Play:** open `web/index.html` in a browser.

**Status:** the page here runs `web/sim.js`, a line-by-line JavaScript translation of `game.blood`. The rules were later compiled with Blood 0.0.26 for the online version; that build is not in this repository.

## Compile the Blood version

Needs Blood 0.0.26, Clang 16+ and `wasm-ld`.

    blood check
    blood test
    blood build red_drift.root --target wasm32-unknown-unknown --emit cdylib -o web/rocks.wasm
    cd web && python3 -m http.server 8000

Open http://localhost:8000. The page loads `rocks.wasm` if it is there and logs "Running compiled Blood" in the console. Otherwise it uses the JavaScript translation.

## After changing the rules

    node transpile.mjs && node build.mjs

`transpile.mjs` only understands the plain style used in `game.blood`.

## Credits

Created by Walter Kettenhofen Leon, Empress Kuma Studio (December 2026).
Concept, design, direction and play-testing by Walter. Most of the code was
written with Claude.
