# Everride

**The road goes on.**

Everride is an endless third-person 3D motorcycle riding experience built with Three.js. Explore a continuously generated mountain road with changing skies, moving traffic and procedural engine and wind audio. There is no finish line.

[Play Everride](https://maneeshnandan.github.io/everride/) (requires GitHub Pages deployment)

## Features

- Procedural red sport motorcycle and rider, wheel rotation and steering lean.
- Endless winding road, hills, cliffs, animated grass and distant castles.
- A repeating 60-second morning, sunset, storm and night cycle.
- Follow camera, speed effects, live speed and distance HUD.
- Keyboard, touch and optional device-tilt controls.
- Synthesized audio, mute, pause and graphics quality controls.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Steer | Left/right arrows or A/D | Left/right buttons or tilt |
| Accelerate | Up arrow or Space | Hold throttle |
| Brake | Down arrow or S | Hold brake |
| Pause | P | Pause button |

Tilt requires a compatible device and permission. Sound starts after interaction.

## Run locally

Open `index.html` in a modern WebGL-capable browser or serve the repository with:

```sh
python -m http.server 8000
```

Open http://localhost:8000. Internet access is required to load Three.js from its CDN. No backend, build step, image files or model downloads are required.

## Deploy

Enable GitHub Pages under Settings → Pages. Use GitHub Actions with the included deployment workflow, or select Deploy from a branch → main → /(root). For sharing and device orientation permissions, use the HTTPS-hosted version.

## Release status

v1.0 is the initial playable implementation. Browser and mobile performance have not yet been independently benchmarked.
