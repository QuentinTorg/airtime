# Airtime · Development notes

Serve dist as static files. No account or server-side coaster storage is required. Use a stable origin for local saves. The menu offers a new station, Switchfire, Afterburn, Pine Run, Tabletop Twist and Tower Run. Recent previews use cached route drawings. Quick tips live in the menu. Keep development notes here.

## Design and data

The builder uses sticky grid controls with symmetrical compatibility checks. Classic keeps all positions, Contextual filters unavailable controls, Direct places immediately. Touch recognizes pinch, twist and tilt, with optional rotation snapping. The camera cluster owns Fit. A tap selects a placed piece. Both build ends use the same route generator.

The station is three four-metre tiles. Each instruction stores direction, outgoing grade, bank, drive, optional element and optional reverse-end flag. Geometry is sampled in 3D. WebGL draws depth-tested rail and train meshes, with a software canvas fallback. The toy set uses a separate tabletop palette, rod framework, car spacing and resistance. Lighting is independent of the UI theme. The physics step is 1/60 second, using average car grades and a common train speed. Force and rider ratings are gameplay approximations.

Named designs and the active draft use localStorage. Save & share encodes repeated pieces into the URL fragment. Version 3 toy links carry train length, kit and the playback room. Steel uses version 2. Inverted uses 4.h and the steel speed profile, with fixed seats below twin overhead rails. Older links keep their kit and use the local room setting. The cutaway and ride cameras share one room model. Large designs travel more reliably as JSON files. Links do not include accounts, other coasters or control preferences.

## Verification

Run node tests/geometry.cjs, node tests/physics.cjs, node tests/build.cjs and node tests/full.cjs. For an optional standalone playthrough install @napi-rs/canvas in the test environment and run FPS=6 node tests/play.cjs Airtime 'Tabletop Twist' 'Replace draft' Test '1×' '2×' wait:6 Stats. Set SHOT to a writable PNG path for the rendered canvas. The CLI cannot verify CSS or physical gestures.

Finish uses a bounded return search. A manual route can exist even if Finish finds none. Clearance is approximate and covers rails rather than all train and support geometry. Unjoined track behind the station is tested after the circuit closes. Wooden trestles and blocked steel columns use framed openings where the clearance check permits. Test with node tests/types.cjs and node tests/switchfire.cjs.

## Playback and sound

The 60 Hz integrator uses the mean change in car height to compute gravity. Trim brakes can oppose acceleration by up to 5 m/s² above their 6 m/s target. They allow the train to gain speed on a steep drop. Earlier shared tracks may have different ratings or speeds. The playback clock advances by actual visible elapsed time even when frames are missed. Hidden tabs pause.

Ride effects are synthesized from frame telemetry in sound.js. The speaker button persists a local mute preference. Run node tests/sound.cjs for level and timbre checks, node tests/mesh.cjs for long-track connector visibility, and node tests/physics.cjs for drop and load tests.

### Track expansion
Directions ±3 use a 45° lattice turn. Directions ±4 use wide 90° turns with a shallow regular grade. Existing ±1 curves still load unchanged. Grades ±3 represent vertical, with explicit pitch for transitional curves. Corkscrews follow the entry grade. Half loops 12 and 13 roll during the arc. The catalog omits the old helix, hill, drop and S-bend shortcuts while the geometry remains readable. Packed words below 7200 retain their original meaning. Higher words use radices 9, 7, 3, 4, 14 and 2 for direction, grade, bank, drive, element and build end. Run node tests/expansion.cjs for checks.

### Stunts
A blank is 0.16 s of unpowered flight. The last two spec fields store branch and takeoff speed (tenths of m/s). A catch starts tangent to the ballistic path and curves to the regular grid. A changed approach with more than 1.1 m predicted travel error misses the catch. Up to six departures replay the same run with independent time offsets. Only the trains involved stop at a collision. Detached cars shed components, fragment and disappear over 2.15 seconds. Crossing contacts use 3D car positions, and rail-end flight and debris are deterministic so seeking works. Dispatch times are local to the test. The stunts regression includes a sample link with a reproducible crossing collision at 20.33 s after a dispatch at 11.5 s.

### Coaster profiles
Steel, Toy set, Wooden, Inverted and Single rail share track instructions. Select a profile with useType. Profile spacing is in metres, launch acceleration in m/s² and powered target speed in m/s. Wooden and Single rail links encode their type as 4.w or 4.s before the car count. Earlier links still select their original type. Test camera clearance, profile restoration and retuning with node tests/types.cjs. A missed jump can be retuned from the result panel without deleting downstream pieces.
