trigger: glob
globs: "apps/web//*.ts, apps/web//*.tsx"
description: "Phaser 4 layered architecture, 60fps rendering standards, entity lifecycle, and Phaser-DOM overlay bridge rules for IELTS Quest."

PHASER 4 — ARCHITECTURE & RENDERING RULES (apps/web/)

1. Layered Directory Structure

Keep apps/web/src/ strictly separated by responsibility. Never mix rendering logic with domain rules or API calls:

game/config/: Phaser GameConfig, pinned constants, scale/pixel settings, asset manifests.

game/scenes/: Thin orchestrators (BootScene, HubScene, ReadingScene, ListeningScene, WritingScene, SpeakingScene). Scenes wire systems and entities together; avoid putting business logic or answer scoring inside Scenes.

game/entities/: Self-contained GameObjects (Player, NpcExaminer, NpcJudge, RoomPortal). Manage own state/animations via preUpdate(time, delta).

game/systems/: Cross-cutting engine services (InputFocusManager, CameraController, AudioSyncSystem, DialogueBubbleSystem).

game/interactions/: Handcrafted mini-game controllers implementing the QuestionInteraction interface (one module per LevelSpec question type: tfng, mcq, gap_fill, match_heading, match_info).

game/bridge/: Typed EventBus connecting Phaser 4 scenes to the React/Preact DOM overlay.

overlay/: DOM UI components for long reading passages, transcripts, Writing editor, Evidence Review map, and settings.

2. Data-Driven Rendering Invariant

Scenes MUST render strictly from a validated LevelSpec imported from @ielts-quest/shared.

Never hardcode IELTS passages, questions, or answers inside Scene files (use fixtures/ for offline/E2E mode).

Adding a new question type = add one module in game/interactions/ and register it in the interaction registry. Do NOT modify core Scene loops.

3. Phaser 4 Rendering & 60 FPS Standards (Target: S3)

Batching & Texture Atlases: Pack chibi characters, NPCs, UI icons, and environment tiles into shared Texture Atlases (JSON Hash/Array) to minimize WebGL texture swaps and draw calls. Avoid loading dozens of loose PNGs for active scene sprites.

GPU Layers for Static/Repeated World Geometry: Prefer Phaser 4 TilemapGPULayer for tilemaps and SpriteGPULayer for large counts of static/decorative props (bookshelves, lamps, village foliage).

Crisp Chibi / Pixel Art: Configure smoothPixelArt / roundPixels intentionally in game/config/. Snap camera/entity render positions consistently to prevent sub-pixel shimmering on 1x/2x DPI displays.

Zero Per-Frame Allocations: Never call new, create temporary arrays/objects, or spawn/destroy GameObjects every frame inside update() or preUpdate(). Use object pools (Phaser.GameObjects.Group with get()/killAndHide()) for floating damage numbers, particles, and speech bubbles.

Canvas Text vs. DOM Text Rule:

Use Phaser.GameObjects.Text / BitmapText ONLY for short in-world labels (NPC names, HP numbers, brief speech bubbles, boss damage).

Render ALL long text (Reading passages, Listening transcripts, Writing inputs, Evidence Review highlights) in overlay/ (DOM) for readability, text selection, and accessibility.

4. Phaser <-> DOM Overlay Bridge & Input Safety

Typed EventBus Only: Scenes and DOM components MUST communicate exclusively through typed events in game/bridge/eventBus.ts (e.g., overlay:openQuestion, game:answerSubmitted, game:highlightEvidence). Never pass raw Phaser Scene instances into React/Preact components.

InputFocusManager (Mandatory): Whenever a DOM overlay opens or any <input>/<textarea> gains focus, immediately disable Phaser keyboard capture (this.input.keyboard.enabled = false or clearCaptures()) so WASD/hotkeys never hijack user typing. Re-enable cleanly on blur/close.

Fast-Travel / Anti-Friction: Always provide keyboard shortcuts or click-to-jump navigation between questions/rooms alongside WASD walking so gameplay never slows down IELTS study flow.

5. Lifecycle, Memory & TypeScript Hygiene

Mandatory Cleanup: Every Scene and Entity MUST unregister all EventBus listeners, DOM listeners, and Phaser timers inside this.events.once(Phaser.Scenes.Events.SHUTDOWN, ...) and DESTROY.

Safe References: Nullify cached GameObject references on shutdown; never mutate a GameObject after destroy().

Strict Types: strict: true, zero any. Define explicit SceneInitData interfaces for scene.start(key, data).

Asset Licensing: Every new sprite/tileset/audio file added to apps/web/public/assets/ MUST be logged with its license and author in ATTRIBUTION.md.

6. Verification Before Completing Any apps/web/ Task

Run npm run typecheck -w apps/web.

Confirm no API keys or secret env vars are referenced in apps/web/.

Verify keyboard focus returns properly after opening and closing any DOM overlay.

Run Playwright fixture test (npm run e2e) for any Scene or QuestionInteraction change.