# Everride

**The road goes on.**

Everride is an endless third-person 3D motorcycle riding experience built with Three.js. Explore a continuously generated mountain road with changing skies, moving traffic and procedural engine and wind audio. There is no finish line; Survival mode ends on a collision, while Free Ride allows recovery.

[Play Everride](https://maneeshnandan.github.io/everride/) · [Releases](https://github.com/ManeeshNandan/everride/releases) · [Build status](https://github.com/ManeeshNandan/everride/actions)

## v2.0.4 — Overtaking and traffic balance

- Greater spacing between same-direction traffic and between oncoming vehicles provides time to move into the opposite lane, overtake and return. Traffic Rush retains shorter gaps than Survival and Night Ride.
- Genuine movement across the centre line earns limited crossing-progress credit. Holding a fixed position or oscillating around the centre cannot renew this credit. Physical collisions and shoulder restrictions still apply.
- The dashboard estimates the time until the next oncoming vehicle. This is an advisory based on current speeds, not a guarantee that a pass is safe.
- All 48 simulated complete overtakes (four motorcycles, three competitive modes, two traffic directions and two weather conditions) passed. All 4,632 fixed-position full-throttle scenarios still ended in a collision or lane violation. The 105 km traffic-pool stress test and handling regressions also passed.
- Browser qualification includes a keyboard-controlled complete overtake and return, along with prior centre-line exploit, mobile controls and offline tests. Real-device gameplay remains unverified.

## v2.0.3 — Fresh online loading and offline migration

- The original URL now uses network-first HTML navigation once the v2.0.3 service worker is active. Online visits and reloads bypass the browser HTTP cache; a successful HTML response refreshes the offline copy. Network failure, a non-HTML response or HTTP error falls back to the last cached game. The fetch timeout is 4.5 seconds.
- The pinned Three.js module and static assets retain cache-first loading. Local player data and existing records are not cleared.
- For older cache-first installations, open [the fresh entry](https://maneeshnandan.github.io/everride/latest.html) online. This distinct path was not cached by legacy workers. If **Update available** appears in the menu, activate it once before returning to the original link. Closing all old game tabs also allows a waiting worker to activate. Query strings alone do not bypass the previous worker's root-page cache.
- A **Check latest version** button in the idle menu opens the fresh entry. Updates are checked on launch, returning to the tab, reconnecting and restoring a page. An active or paused ride is never automatically reloaded.
- GitHub Pages packages the fresh entry as an exact copy of the main HTML. For local serving, copy index.html to latest.html as well.
- The migration regression uses a reproduction of the legacy cache-first worker, a simulated older page and the current full game. It checks the original URL, upgrade activation, a simulated future release, HTTP 503 fallback, offline reload and preservation of saved records and motorcycle settings. Chromium CI runs it alongside the game smoke tests.

## v2.0.2 — Traffic and fair-play correction

- Traffic varies its lateral position smoothly within its own lane; swept collision detection accounts for both the rider and moving vehicle's lateral positions.
- Valid riding corridors are restricted to 1.35–3.05 m from the road centre on either side, closing the fixed gaps left beside narrower vehicles. The HUD depicts the actual corridor boundaries.
- A temporary lane crossing remains allowed. Outside valid lanes, competitive rides exhaust their safety margin after approximately 3 seconds of normal-speed riding or 150 m, whichever comes first; low-speed travel consumes the distance budget. Safe lane travel restores the margin.
- A ride terminated for a lane violation earns no XP, score, achievements or records. New Survival records are committed only when a non-violating ride ends; closing a tab no longer commits an incomplete ride. Existing saved records are preserved.
- Restart clears the prior game-over state; tests wait for a fresh, visible game-over panel.
- Checks for offline updates run on launch and when returning to the tab. Free Ride intentionally remains recoverable and does not enforce competitive lane restrictions.

Validation: the deterministic regression suite passed a sweep of 4,632 full-throttle fixed-position scenarios (193 offsets at 0.05 m intervals, four bikes, two traffic directions, three competitive modes). All terminated: 2,304 vehicle collisions and 2,328 lane violations in the observed run; maximum distance 146.9 m. The previous 105 km traffic-pool stress test, handling and timing tests also passed. Browser smoke and deployment qualification are separate checks; real devices remain unverified.

## v2.0.1 — Fair Play patch (superseded by v2.0.2)

- Competitive modes now enforce lane discipline: prolonged centre-line or shoulder riding consumes a visible safety margin. Crossing the centre for a normal overtake remains allowed.
- Unsafe exposure is limited to roughly 2.5 seconds at normal cruising speed, or 120 metres at higher speed, whichever comes first. Very slow riding uses the distance limit. Stopping does not clear accumulated exposure; moving within a traffic lane restores it.
- A HUD lane-position indicator and warning show when the margin is running low. Exhausting it ends the ride as a lane violation, without inventing a physical collision.
- Passing/near-miss bonuses in competitive modes require a valid lane position and sufficient safety margin.
- Free Ride remains unrestricted by the lane-discipline rule. Collision geometry and vehicle hitboxes are unchanged.
- Deterministic tests reproduce the held-throttle centre-line exploit from both traffic directions, shoulder camping and normal lane changes. The browser workflow includes an end-to-end reproduction.

This is a gameplay fairness measure, not tamper-proof anti-cheat. Browser-local scores and saved data are not suitable for trusted competitive global rankings.

## v2.0.0 — The Road Goes On

### Refined steering and braking

- Left/right keyboard and touch steering use progressive lateral acceleration, lower sensitivity at high speed, quick neutral recovery, and smoother lean/camera motion.
- Braking has a short pressure ramp, stronger controlled deceleration, priority over throttle and nitro, and an exact full stop. After braking below normal cruise speed, the motorcycle maintains that reduced cruise (including zero) until throttle or nitro is pressed.
- Throttle release above cruise uses gradual coasting instead of abrupt braking. Wet-road grip remains reduced.
- Brake and steering buttons visibly respond to keyboard or touch input. The update button is now inside the ride-end panel, fixing the earlier release qualification failure.
- Deterministic tests cover steering symmetry, short taps, release drift, and dry/wet braking; browser tests exercise keyboard and real emulated touch braking.

- Physics uses bounded substeps of at most 1/60 second, catching up up to 250 ms per rendered frame. This reduces simulation slowdown at low FPS while limiting catch-up work after a stall.
- Offline cache names include the deployed commit SHA. Updates are offered explicitly between rides, with an offline-readiness indicator; the active ride is never automatically reloaded.
- Regression tests cover 15/30/60/120 Hz timing and the slow-frame cap.
- Browser qualification includes garage preference persistence, real offline riding after reload, collision and restart, camera switching and voluntary ride completion.
- Every commit triggers browser smoke and Pages validation.
- Final update flow prevents activation during active or paused rides and is covered by a browser regression test.

The v2.0 RC1 baseline passed its full regression, Pages and desktop/emulated-mobile browser workflows. The final v2.0.0 release is published automatically only after the exact release commit passes regression checks, Pages deployment and browser qualification. Real iOS/Android hardware performance, battery usage, native installation and non-Chromium compatibility remain unverified.

## v1.7 — Performance & Offline Support

- Installable app manifest and versioned service worker. GitHub Pages ships the pinned Three.js module and its license locally; after the initial cache installation, rides can run offline.
- Browser installation is offered where supported. On iOS, use Safari → Share → Add to Home Screen. Availability depends on browser support; offline installation needs a successful first online visit.
- Rebuild the rolling world every 16 m instead of 4 m while keeping 4 m road mesh resolution. Eco mode computes fewer grass instances spread across the same distance.
- Throttled HUD and audio updates, reduced menu rendering and no rendering while the tab is hidden.
- Release garage WebGL contexts when closed and pause on game graphics-context loss, with restoration handling.
- Extended regression suite: 60,000 simulated traffic steps covering 105 km; browser smoke checks now include crash/restart and offline reload.

## v1.6 — Graphics & Immersion

- Three camera modes: chase, rider cockpit, and cinematic (automatically falls back to chase in tunnels).
- Rider dashboard showing speed, gear, estimated RPM and nitro charge.
- High-quality dynamic vehicle shadows, improved motorcycle material shading and additional exhaust details.
- Wet-road specular shading, raindrop overlays and simulated lightning; crash sparks and camera shake.
- Gear-dependent engine pitch, brief shift cuts and nitro audio response.
- Adaptive graphics with measured FPS, sustained performance thresholds and manual High/Eco overrides.
- Fullscreen where browser support permits (F or the Full screen button).

Wet-road highlights are material-based, not screen-space reflections. The cockpit is a HUD overlay. The motorcycle remains a procedural model.

## v1.5 — Game Progression

- Four modes: Survival, Free Ride, Traffic Rush (14 active vehicles and closer spacing), and Night Ride (permanent night). All except Free Ride end on impact.
- Rechargeable nitro (hold Shift, N, or the Nitro touch button): up to 16% above the selected motorcycle's normal maximum speed. Brake overrides boost; release after depletion to re-arm.
- Overtakes and near misses build an eight-second combo, with a multiplier up to ×5. Score combines distance and event bonuses.
- Eight achievements, XP and player levels (250 XP per level); daily challenge rewards once per local calendar day, earned in competitive modes.
- Per-mode personal bests and the last 20 completed rides stored in local browser storage. No global or multiplayer leaderboard.
- Pause and select **Finish & save ride** to end a ride voluntarily, or restart after a collision. Both paths show detailed results, XP and achievement notifications. Closing a tab does not count as a completed ride.
- Motorcycle unlocks still use the best Survival distance.

## v1.4 — Motorcycle Garage

Choose Motorcycle garage before starting or restarting a ride. The rotating procedural 3D preview supports six paint colours, and locked motorcycles can be previewed without equipping them.

| Motorcycle | Top speed | Acceleration (base) | Handling | Unlock (best Survival ride) |
| --- | ---: | ---: | ---: | ---: |
| Sport | 205 km/h | 5.8 m/s² | 100% | Available |
| Cruiser | 169 km/h | 4.3 m/s² | 82% | 1 km |
| Adventure | 187 km/h | 5.1 m/s² | 112% | 3 km |
| Superbike | 252 km/h | 7.4 m/s² | 106% | 6 km |

These are fictional gameplay specifications. All classes share the procedural chassis with class-specific visual details, braking and handling profiles. Automatic six-speed transmission affects acceleration and engine pitch. The HUD shows the current gear and motorcycle. Bike and paint preferences and Survival distance records are stored locally; no account is required.

## v1.3 — World Expansion

- Four continuously blended environments: mountains, pine forest, desert canyon and coastal road. Each occupies 1.8 km, with a repeating 7.2 km world profile.
- Procedural mountain tunnels and river bridges with deck, support piers and guardrails.
- Coastal water and river surfaces with gentle procedural wave animation.
- Scenic-route signs, bridge and coastal streetlights, and tunnel ceiling lights.
- Terrain-specific vegetation density, rock and terrain palettes, and varied elevations.
- Two recycled traffic spotlights illuminate the road in darkness; tunnel lighting reduces daylight smoothly.
- All scenery is generated from absolute ride distance and reused in fixed-size geometry pools.

## v1.2 — Riding Dynamics

- Select left-hand traffic (India/UK) or right-hand traffic before each ride.
- Cars, trucks, buses and motorcycles with adaptive following speed and illuminated brake lights.
- Progressive traffic density: 8 to 14 vehicles in a fixed pool, increasing every 1.5 km.
- Time-based acceleration, braking to a stop, steering inertia and reduced wet-weather grip.
- Roadside guardrails and barrier collisions, with recoverable impacts in Free Ride.
- Rider-view and chase cameras (C or Camera button); synthesized impact sound when audio is enabled.
- Improved input reset, collision restart and traffic recycling.

## v1.1 — Traffic & Survival

- Two-way traffic with cars and trucks, separate lanes, headlights and tail lights, and minimum vehicle spacing.
- Swept collision checks for head-on and rear-end impacts. Survival mode stops on impact; restart resets the ride without a page reload.
- Free Ride mode retains recoverable impacts.
- Overtaking and near-miss bonuses, top speed, final score and a survival distance record stored locally.
- Selectable traffic direction. Stay in the selected travel lane unless overtaking safely.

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
| Nitro | Shift or N | Hold Nitro |
| Pause | P | Pause button |
| Camera | C | Camera button |
| Fullscreen | F | Full screen button |

Tilt requires a compatible device and permission. Sound starts after interaction.

## Run locally

Open `index.html` in a modern WebGL-capable browser or serve the repository with:

```sh
python -m http.server 8000
```

Open http://localhost:8000. The source file falls back to the pinned CDN if a local engine is absent. To run offline locally, install `three@0.160.1` with npm, create `vendor/`, copy `node_modules/three/build/three.module.js` and `node_modules/three/LICENSE` to `vendor/three.module.js` and `vendor/THREE-LICENSE`, then serve over localhost. The included Pages workflow packages these automatically. No backend or database is required.

## Deploy

Enable GitHub Pages under Settings → Pages. Use GitHub Actions with the included deployment workflow, or select Deploy from a branch → main → /(root). For sharing and device orientation permissions, use the HTTPS-hosted version.

## Release status

The v2.0.0 source is prepared for release. See [Releases](https://github.com/ManeeshNandan/everride/releases) for the published tag and [Actions](https://github.com/ManeeshNandan/everride/actions) for exact-commit evidence. Publication is conditional on all release gates passing. Earlier RC1 regression, deployment and both desktop/emulated-mobile Chromium smoke tests passed. See [release notes](RELEASE_NOTES.md) for scope and limitations.

Run regression tests with `node tests/regression.mjs`. For browser smoke tests, install `playwright@1.56.1` and `three@0.160.1`, run `npx playwright install chromium`, then `node tests/browser.mjs`.
