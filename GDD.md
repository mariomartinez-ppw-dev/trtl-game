# GDD — Project Turtle
**Version 0.2 · December 10, 2026 · Initial design document**

> English translation of `GDD_v0.2_1.md` (Spanish original). If the two disagree, discuss and update both.

Commercial name pending. "Project Turtle" is only a working identifier (the app is currently called `trtl-app`). Agreed design decisions are distinguished from technical proposals and parameters that still need testing.

## 1. Game vision
An educational geometric-creation game inspired by LOGO, initially aimed at primary-school children. The player controls a turtle to build shapes through movement instructions, customises them and discovers an animation that uses their own creation. Each piece of work becomes part of a small persistent world.

Programming is the means to build, not a memorisation test. The game should foster spatial orientation, sequencing, angles, distances, shape recognition and problem solving. The main reward is seeing what you built come to life.

**Design principles**
- Show the goal without revealing the path or imposing a single solution.
- Help carry out decisions, without making those decisions for the player.
- Accept reasonable geometric approximations, without requiring exact pixel matches.
- Preserve the original geometry and customisation during the animation and in the world.
- Keep sessions short, touch controls simple and no time pressure.

## 2. Flow and navigation
1. **Home:** game name; access to Play, My World and Settings.
2. **Catalog:** about ten illustrated challenges. Only the first is enabled at the start; the rest unlock sequentially. Completed ones can be revisited.
3. **Intro:** show the target shape and a short instruction. Once started, keep a thumbnail in a corner.
4. **Build:** initially empty canvas, turtle and controls. The child takes whatever path they choose.
5. **Check:** the child asks for validation; if conditions are missing, they get a concrete hint and can continue. If it passes, decoration is enabled.
6. **Decorate:** select closed regions and customise them. The player decides when to finish.
7. **Animation:** a polished sequence that turns the real creation into a scene. It can be replayed or skipped without losing progress.
8. **Completion:** save the work, add it to My World and unlock the next challenge. Offer to return to the catalog, visit the world or continue.

Suggested states: HOME → CATALOG → INTRO → BUILD → DECORATE → REWARD → COMPLETE. SETTINGS and WORLD are reached from Home; saving before leaving a session is an MVP proposal. A failed validation does not leave the BUILD state.

## 3. Building and controls
The canvas should dominate the screen. Target thumbnail in a corner, controls grouped at the bottom and contextual tools near the turtle. Configurable grid. Prioritise mobile touch; allow mouse on desktop.

| Action | Behaviour |
|---|---|
| Forward | Move along the heading by the selected distance. |
| Back | Reverse movement without changing the heading. |
| Turn | Relative rotation, no movement; free angle and shortcuts. |
| Pen up/down | Toggles moving without drawing and moving while drawing. |
| Undo / redo | Reverts or reapplies moves, turns and pen changes. |
| Check | Evaluates the current geometry, not the command sequence. |
| Help | Triggers a one-off hint or a configurable assist. |

Repeat instructions and an editable block interface are left as extensions. Record instructions and their parameters from the start to allow future replay and editing. Confirmed moves must be recorded; a preview does not modify the drawing.

### 3.1 Contextual protractor
When Turn is selected, a 360° graduated circle appears centred on the turtle's current position. The 0° mark aligns with its heading at the start of the operation. The child drags around the circle or uses a numeric control; the turtle rotates in preview and a dashed line projects the future direction. Show the angle and turn direction. Confirm or cancel. On confirm the protractor disappears; turning does not draw.

When Forward or Back is selected, show a length guide and allow adjusting the distance before confirming. Do not confuse angular alignment with reaching a point: the former only sets direction.

### 3.2 Geometric assistance
Detect vertices, centres of closed regions, midpoints and intersections of what has already been built. When the ray is oriented toward a reference close to its path, highlight the point and change the guide's appearance (colour and symbol). Only consider points ahead of the turtle. If there are several, show the aligned ones without declaring which is the correct solution.

Do not reveal non-existent vertices by default. The apex of a roof not yet drawn must be decided by the child. An explicit hint may reveal a target point; a full ghost silhouette is offered only as an option. Magnetic snapping off by default; if enabled, report the snap and keep the command and stroke consistent. Alignment tolerances depend on scale and screen size.

## 4. Geometric validation
Evaluate properties and relationships, not pixels or a fixed order of instructions. Shapes may vary in size, position and proportions within reasonable limits. Symmetry is not required unless the challenge requires it. Global orientation must respect the object's meaning (or be normalised when appropriate).

### 4.1 First challenge: house
Minimum goal: an approximately closed square and a triangular roof joined to its top side. A door or windows are optional. The roof may be taller, shorter or slightly asymmetric. The triangle's base may be the same segment as the square's top edge. A disconnected roof, an open outline beyond tolerance or a degenerate triangle do not complete the challenge.

| Rule | Proposed initial parameter |
|---|---|
| Closure | Maximum gap of 5% of the reference length. |
| Square sides | Maximum deviation of 15% from the mean. |
| Interior angles | 90° ± 10°. |
| Roof | Three sides, non-zero area, apex above the base and within its horizontal projection. |
| Joint | Roof base endpoints within 5% of the square's side. |
| Roof height | Between 20% and 110% of the side, as an initial test range. |

These figures are not validated pedagogical requirements. Tune them with real testing. Do not silently correct the original drawing: an approximate joint may be closed in the region representation used for filling, with a minimal and visible adjustment if needed.

### 4.2 Proposed algorithm
1. Store each drawn segment and its source instructions; exclude pen-up moves.
2. Merge nearby vertices with tolerance, split segments at intersections and overlapping endpoints; keep the original.
3. Build a planar graph of vertices and edges, remove duplicates and detect closed faces. Simplify collinear points to classify polygons.
4. Compute properties: sides, angles, area, centroid, bounding box and spatial relationships.
5. Look for the required shapes and their connections; assign semantic roles (wall, roof, door, etc.).
6. Emit a structured result with satisfied rules and hints for the pending ones. Reject false positives such as disconnected strokes or degenerate shapes; allow reasonable extra details.

Face and role detection is the biggest technical risk. In the first prototype it is enough to recognise the house, including order variants and shared segments; do not build a universal recogniser. No AI required. Keep each challenge's parameters separate from the evaluator code.

Example messages: "You've got the base!", "Check whether the roof connects to the walls", "You still need to close a shape". Do not show a percentage score or punish attempts.

## 5. Decoration
After validation, replace the turtle controls with decoration tools. Keep the child's geometry intact. Select a region by tapping it, indicate the selection and offer a fill palette. Allow colouring wall, roof and door if present; if the child did not draw a door, do not add one automatically.

MVP: fill, outline colour and width; undo changes; "I'm done" button. Shared edges must be handled consistently. Regions may be selectable even without a semantic name. Decoration must not invalidate the drawing.

Future: textures, stickers, patterns, freehand drawing, accessories and limited shape editing. Not required to prove the main loop.

## 6. Animation: the reward
The animation should be polished, short and surprising, not a simple victory message. It must use the child's vectors and colours, not replace them with a generic illustration. Scenes may include pre-made ambient elements without attributing them to the player.

### 6.1 Example: the house
Proposed script of about 10–12 seconds: the decorated house is presented in the centre; it gently descends to the ground; other instances of the same house appear and form a village; the light changes, the moon rises and clouds drift by; it ends with "You've built a village! Next challenge unlocked". The house keeps its appearance. Timing and final style are proposals, not closed decisions.

### 6.2 Reusable engine
Basic operations: translate, rotate around a pivot, scale, clone, show/hide, vary opacity, oscillate and change ambience. Allow entering and leaving the screen, sequences and simultaneous actions, duration and easing. Add groups and layers for background, ground, objects and foreground. Copies are instances of a model, not new completed works.

Objects should keep independent parts: windmill blades and body, car wheels and body, robot limbs. The pivot may be derived from a geometric centre or an anchor defined by the challenge. If an optional part is missing, the animation must work without it. For a first delivery, animating the whole house as a group is enough.

Include skip/replay, a reduced-motion setting and optional sound. Saving must not depend on watching the whole sequence.

## 7. Initial catalog (proposal)
Order and exact shapes may change after testing. Models must be simple and representable with the available tools.

| # | Shape | Learning | Reward |
|---|---|---|---|
| 1 | House | Square, triangle, joining | Village, moon and clouds |
| 2 | Tree | Connected polygons | Growth and forest |
| 3 | Mountains | Repetition, composition | A landscape appears |
| 4 | Star | Turns and symmetry | Shower of stars |
| 5 | Windmill | Centre and symmetry | Spinning blades |
| 6 | Boat | Polygon composition | Sails and sways |
| 7 | Car | Proportions and wheels | Drives along the road |
| 8 | Robot | Grouping and proportions | Walks and waves |
| 9 | Rocket | Symmetry and composition | Lifts off into the sky |
| 10 | Castle | Complex composition | Castle and flags |

Wheel circles may be approximated with regular polygons or a future arc tool. Do not introduce challenges that require commands not yet available. The star and windmill need specific difficulty testing.

## 8. My World and persistence
A scene accessible outside the challenges where created objects appear. Initially simple ground and sky; the house adds a village, the tree vegetation, the mountains a backdrop, the star the night sky, the windmill movement and so on. Elements must come from the saved works, with their colours and geometry.

MVP: predefined positions and scales per challenge, simple ambient movement, touch interactions with available creations and access to the collection. Revisit challenges and save changes; update the corresponding instance without duplicating unlocks. No free world editor at this stage.

### 8.1 World interactions
My World will not be just a passive gallery. The player can tap their own creations to trigger small animations or state changes, without returning to the challenge.

| Creation | Interaction on tap |
|---|---|
| Windmill | Its blades start spinning around their centre. |
| House | Its lights turn on. |
| Car | It starts driving across the scene. |
| Star | Triggers a shower of stars. |

These four interactions are part of the agreed design. Reuse the animation engine and the geometric parts of the real creations, keeping their colours and proportions. As a technical proposal, avoid triggering multiple simultaneous copies of the same animation through repeated taps and allow re-triggering effects once they finish. If the house has no windows, represent the lighting with an ambient effect without adding permanent details to the drawing. Interactions do not modify the saved geometry or unlock additional levels.

Include the house interaction in the first vertical prototype; add the others as their challenges are enabled. The goal is to give reasons to return to the world without turning it into a complex simulator.

### 8.2 Saving
Save locally: schema version, progress, instructions, segments, regions, styles, roles, anchors and preferences. Keep the working draft separate from the completed object. On confirming the decoration, persist creation and unlock consistently; replaying the animation must not duplicate entries. Proposal: localStorage for the prototype, IndexedDB if volume grows. No accounts or server initially; make clear that clearing browser data deletes local progress.

## 9. Settings, experience and accessibility
| Preference | Proposed initial value |
|---|---|
| Grid / protractor | On |
| Geometric references | On |
| Ghost silhouette | Off |
| Magnetic snapping | Off |
| Tolerance | Flexible |
| Music / effects | On, with independent controls |
| Animations | On, with option to skip or reduce motion |

Touch design with large buttons, short texts, symbols accompanied by labels and cues that do not depend on colour alone. The interface must adapt to different screens, without the protractor blocking access to controls. Avoid timers, lives, ads and purchases in the MVP. Proposed art direction: clean paper during building and a warm illustrated scene during the reward; no final aesthetic decided.

## 10. Proposed technical architecture
Mobile web application, JavaScript with Vite, SVG for geometry, CSS for UI. No backend initially. Separate calculations from rendering so they can be tested without a browser. SVG allows selecting regions, grouping and transforming pieces; if scenes become very dense, evaluate Canvas for the scene, without changing the geometric model.

| Module | Responsibility |
|---|---|
| Game / Router | States, navigation, challenge loop. |
| Turtle | Pose, pen, commands, history and preview. |
| Geometry | Segments, intersections, graph, faces and references. |
| Validator | Per-challenge rules, tolerances, roles and feedback. |
| Decorator | Region selection and styles. |
| Renderer | SVG, camera, scales and touch input. |
| Animation | Timeline, transforms, groups and pivots. |
| World | Persistent composition, instances and touch interactions. |
| Storage | Versioned schema, drafts and progress. |
| Challenges | Declarative definitions, goals and scenes. |

### 10.1 Minimal data model
- Command: type, distance or angle, pen state when applicable.
- TurtlePose: x, y, heading, penDown. Choose a consistent angle convention; convert to the SVG system in the renderer.
- Segment: id, start/end points, source command.
- Region: id, outline, centroid, style, optional role and edge references.
- Creation: id, challengeId, commands, original segments, regions, groups, anchors, version.
- Challenge: id, visual reference, rules, tolerances, requirements and scene definition.
- Progress: unlocked and completed challenges, and preferences.

The source of truth is the vector geometry, not a screenshot. The renderer does not modify state during preview. The history must reproduce a deterministic result.

## 11. Implementation and acceptance plan
**Phase A — Turtle engine.** Moves, pen, contextual turn, projection, undo/redo, separate visual reference. Coordinate and turn tests.

**Phase B — House and geometry.** Detect regions and references, validate house variants, help messages. Test square and roof sharing an edge, reversed path, subdivided strokes, small gaps, disconnected roof and extra strokes.

**Phase C — Decoration.** Selection of real regions, style changes, geometry persistence. Test missing door and shared edges.

**Phase D — Reward.** Real house translated and cloned, day/night ambience, clouds, replay and skip. Verify that all colours and proportions persist.

**Phase E — Full flow.** Home, catalog, settings, saving, unlocking and world. Reload the browser and check recovery; replay the animation without duplicating progress. Verify that tapping the house in My World turns on its lights without altering the saved drawing. Test on mobile and desktop.

**Phase F — Expansion.** Add the other shapes one by one after validating the loop with children; add circles, groups and part animations when needed. Verify the windmill, car and star interactions in My World as their challenges are added.

Success criterion for the first prototype: a child can complete a house without tracing, resolve mistakes through hints, decorate their creation, recognise it in the animation and later find it in their world. Observe whether they want to continue voluntarily. No user testing has been done yet.

## 12. Pending decisions and out of scope
Commercial name, final graphic and sound style, exact ages, session length, challenge order, validation margins, distance controls and turn gesture, initial help level, post-completion editing behaviour and long-term saving strategy. Confirm through prototyping; do not treat them as closed requirements.

Out of MVP: multiplayer, accounts, cloud, purchases, advanced physics, free world editor, full text programming, arbitrary drawing recognition and expanded catalog. Do not implement the ten levels before proving the house loop.

**Guideline for the coding agent:** start with a vertical prototype of the house. Keep this GDD as the product reference; document technical decisions separately and do not introduce additional mechanics without justifying their relationship to the main loop. Prioritise geometry unit tests and a working end-to-end demo of the flow.
