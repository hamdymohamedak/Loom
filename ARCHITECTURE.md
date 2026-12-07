# Architecture

Loom is a drop-in replacement for React Native's Fabric renderer. It is maintained out of tree as a
package of hash-tracked overrides applied to unmodified `react-native` from npm, paired with a
platform-agnostic C++ renderer core, an optional compact JavaScript renderer, a Babel compiler
plugin, and platform hosts for Android, iOS, and headless desktop testing.

This document is the repository-level architectural map. Detailed subsystem explanations live under
[`website/architecture/`](website/architecture/overview.md).

## Repository layout

```text
.
├── packages/react-native-loom/   Published npm package (`react-native-loom`)
│   ├── bin/loom.js               CLI entry point (`loom`)
│   ├── lib/                      Override tooling (materialize, validate, upgrade, setup, snapshot)
│   ├── src/                      Hash-tracked overrides mirroring `react-native`'s package tree
│   │   ├── Libraries/            JS overrides, Loom JS renderer (`Renderer/loom/`), `LoomList`, APIs
│   │   ├── ReactCommon/          C++ core (`react/renderer/loom/`), public header (`react/loom/Loom.h`)
│   │   ├── ReactAndroid/         Android JNI bridge (`LoomAndroidHost`) & Kotlin/Java mounting/paint
│   │   ├── React/                iOS ObjC++ host (`RCTSurfacePresenter`), paint & `LoomList` views
│   │   └── scripts/              CocoaPods & iOS prebuild integration hooks
│   ├── babel/                    Babel compiler plugin (folding, signals, reactive bindings, LoomList)
│   ├── runtime/                  Runtime entry points targeted by compiled Babel output
│   ├── integration/              Metro (`withLoom`), Gradle/Android, and CocoaPods/iOS integrations
│   ├── plugin/                   Expo config plugin (`app.plugin.js`)
│   ├── adapters/reanimated/      Reanimated integration adapter & podspec
│   ├── hosts/headless/           Platform-free C++ host & CMake test harness for desktop C++ tests
│   ├── android-tests/            Android unit tests overlaid onto a React Native checkout
│   ├── tests/                    Node & Jest test helpers and package-level tests
│   ├── dist/                     Bundled Rozenite devtools panel assets
│   ├── scripts/                  C++ test runner, prop-key codegen, fresh-install smoke test
│   └── overrides.json            Manifest of every override file, area, layer, and upstream baseHash
├── apps/
│   ├── loom-test-app/            Development smoke & feature verification app
│   ├── loom-compat-app/          Third-party library compatibility test suite (with Maestro flows)
│   └── loom-bench-app/           Performance benchmark app & local asset server
├── examples/
│   ├── loom-example-library/     Example native library targeting Loom + Fabric
│   └── rn-tester/                Patch for running Loom benchmarks in React Native's RNTester
├── tools/prebuild/               Scripts to build & verify prebuilt Android AARs and iOS artifacts
└── website/                      VitePress documentation site (guides, API reference, architecture)
```

## Rendering pipeline

```text
JavaScript                          C++ (worker or inline)               UI / Main thread
┌──────────────────────┐   commit   ┌────────────────────────────┐ batch ┌──────────────────────┐
│ React (or custom UI) │ ─────────▶ │ LoomRenderer               │ ────▶ │ LoomHost             │
│  └ JS renderer       │  (buffer   │  reconcile changed nodes   │       │  applyBatch (6 phases)│
│    (Loom JS renderer │   or host  │  Yoga layout, text measure │       │  Android / iOS /     │
│     or ReactFabric)  │   calls)   │  emit one LoomMountBatch   │       │  Headless views      │
└──────────────────────┘            └────────────────────────────┘       └──────────────────────┘
```

### 1. JavaScript layer

Loom supports two JavaScript renderers behind the same C++ core:

- **Loom JS renderer (`jsRenderer: 'loom'`, default)**: Implemented in
  `packages/react-native-loom/src/Libraries/Renderer/loom/` (`LoomHostConfig.js`, `LoomBuffer.js`,
  `LoomRenderer.js`, `LoomEvents.js`). Rather than crossing JSI per node, it encodes an entire
  commit into one compact buffer (opcodes, definitions, interned strings, and styles) and submits
  one `loomCommit(buffer)` call per commit.
- **Patched `ReactFabric` (`jsRenderer: 'fabric'`)**: Uses React Native's standard host calls
  (`createNode`, `cloneNode`, `appendChild`, `completeRoot`), answered directly by
  `LoomBinding.cpp` in place of Fabric's `UIManagerBinding`.

Because `LoomBuffer.js` and `LoomHost.js` (`react-native-loom/host`) do not depend on React, other
UI frameworks can target Loom's native core directly. The wire format is guarded by
`PROTOCOL_VERSION` on the JS side and `kProtocolVersion` in `LoomCommitFormat.h` on the C++ side.

### 2. Binding and compatibility boundary

`packages/react-native-loom/src/ReactCommon/react/renderer/loom/binding/` bridges JavaScript and
third-party native libraries to the renderer core:

- **`LoomBinding` (`LoomBinding*.cpp`)**: Installs JSI bindings, receives commits from either the
  buffer reader (`LoomCommitReader.cpp`, `LoomCommitApply.cpp`) or `ReactFabric` host calls,
  manages surface constraints/scale factors, and flushes animation frames.
- **`LoomEventManager`**: Routes native events back to JS handlers.
- **`LoomFabricBridge` & `compat/LoomCompat`**: Presents Fabric's C++ contracts on top of Loom's
  node tree so unmodified third-party native libraries (and Reanimated) continue to work.
- **Public native API (`src/ReactCommon/react/loom/Loom.h`)**: Allows libraries to integrate with
  Loom directly when needed.

### 3. C++ renderer core

`packages/react-native-loom/src/ReactCommon/react/renderer/loom/` contains the platform-independent
engine (no Android or iOS imports):

- **`core/LoomRenderer*` & `LoomNodeArena`**: Maintains a mutable node tree instead of Fabric's
  clone-and-diff shadow tree. Prop and text updates patch nodes in place, dirty tracking restricts
  preparation and Yoga layout (`LoomYoga.cpp`) to affected subtrees, and only changed props are
  emitted to core views.
- **`props/` (`LoomProps`, `LoomPropKeys.def`)**: Stores props sorted by integer `LoomPropKey` IDs
  rather than string-keyed maps. Known React Native keys have fixed IDs generated via
  `packages/react-native-loom/scripts/gen-prop-keys.js`.
- **`mounting/LoomMountBatch.h`**: Emits one typed operation batch grouped into six ordered phases:
  1. `CreateAndProps`
  2. `Removes`
  3. `Inserts`
  4. `Padding`
  5. `Layout`
  6. `Deletes`
- **Built-in core subsystems**:
  - `LoomSignalTable` (`core/`): Direct signal-to-prop/text updates bypassing React renders, plus
    native-driven signal updates.
  - `LoomSnapshot` & `LoomReplayGate` (`core/`): First-screen snapshot capture and pre-JS replay.
  - `list/` (`LoomListCore`, `LoomListController`, `LoomListBind`): Native cell recycling with
    compiled binding programs evaluated on the worker.
  - `LoomPaint`, `LoomSources`, `LoomViewTransitions`, `LoomStyleMath`, `LoomTransitions`:
    Draw-list paint/warp frames, UI-thread native value expressions, layout/view transitions, and
    style math (`when`, viewport units, `calc()`, `env()`).
- **`worker/LoomWorker.h`**: Executes commit reconciliation, Yoga layout, and text measurement off
  the calling thread. Small commits skip worker handoff and run inline when the worker is idle.

### 4. Platform hosts

The core interacts with native platforms exclusively through three contracts under
`src/ReactCommon/react/renderer/loom/{host,text}/`:

- **`LoomHost`**: Supplies `uiExecutor()`, `applyBatch(surface, batch)`, per-node effects,
  command/event dispatch, and live view queries (`getScrollOffset`, `getViewLocationInSurface`).
- **`LoomTextServices`**: Text measurement, attribute parsing, and optional off-UI/prepared text
  layout (`LoomTextLayoutManagerServices` wraps React Native's `TextLayoutManager`).
- **`LoomPlatformTraits`**: Process-wide platform metadata (component vocabulary, prop-diff policy,
  `isUIThread`, parallel-for hook, worker thread setup, logging, batch optimizations).

Current host implementations:

- **Android**: `LoomAndroidHost.cpp` and `LoomPropsWire.cpp` (packs props into flat int arrays
  across JNI) drive `LoomViewApplier.kt`, `LoomPropApplier.kt`, and `LoomViewPool.kt` on the main
  looper.
- **iOS**: `RCTSurfacePresenter.mm` (`RCTSurfacePresenter+Loom.h`) mounts batches on the main
  thread, backed by `RCTLoomDisplayLink.mm`, `RCTLoomPaintRenderer.mm`, and
  `RCTLoomListComponentView.mm`.
- **Headless**: `packages/react-native-loom/hosts/headless/` implements `LoomHeadlessHost` and
  deterministic `LoomHeadlessTextServices` for fast desktop C++ testing and as a template for new
  platforms.

## Threading model

| Thread | Responsibilities |
| --- | --- |
| Main / UI | Applies `LoomMountBatch`, handles input, draws frames. Also runs JS in main-thread mode. |
| JS | Loads bundle, runs React and JS renderer (in background mode), hydrates replayed snapshots. |
| Worker | Reconciles commits, runs Yoga layout and text measurement, executes snapshot replay & `LoomList` bindings. |
| Background | Reads/parses first-screen snapshots at startup; warms Android's text stack. |

JavaScript thread placement is configured at runtime via `loom.js`:

- **Main-thread mode (`loom.js=main`)**: Runs JS on the platform main thread (Android main looper)
  so input responses can render in the same frame, with `FrameClock` / `FrameCallbackScope`
  coordinating time slicing and frame deadlines.
- **Background mode (`loom.js=background`)**: Runs JS on React Native's dedicated JS thread so heavy
  JS never blocks UI frames; batches post asynchronously to the UI thread.

## Compiler and build integrations

- **Babel plugin (`packages/react-native-loom/babel/`)**: Performs compile-time transforms for
  static JSX block folding (`fold.js`), signal and reactive prop bindings (`signals.js`,
  `reactive.js`, `flow.js`), and `LoomList` compiled cell binding programs (`listBind.js`).
  Generated code imports lightweight helpers from `packages/react-native-loom/runtime/`.
- **Metro integration (`integration/metro.js`)**: `withLoom` redirects `react-native` resolution to
  the materialized `.loom/react-native` tree, wires the Babel transformer, verifies pinned
  `react-reconciler` resolution, and handles launch-module splitting.
- **Native & Expo integrations**: Gradle (`integration/android/`), CocoaPods (`integration/ios/`),
  and the Expo config plugin (`plugin/`, `app.plugin.js`) configure build switches
  (`LOOM_RENDERER`, `LOOM_WORKER`, `LOOM_PROFILE`) and select prebuilt artifacts or source builds.

## Overrides, materialization, and prebuilds

Loom is not a long-lived fork of React Native. Instead, `packages/react-native-loom/overrides.json`
declares the target React Native version and every file Loom touches:

- **`patch`**: Modified copy of an upstream file in `src/`, pinned to the upstream file's SHA-256
  `baseHash`.
- **`platform`**: Loom-only file added under `src/`.
- **`delete`**: Upstream file removed from the materialized tree.
- **`test`**: Upstream-style unit test kept for CI.

Running `npx loom materialize` copies unmodified `node_modules/react-native` into
`node_modules/.loom/react-native` and applies the manifest, leaving `node_modules/react-native`
untouched as the validation and merge base.

Because Loom patches `ReactAndroid` and `React-Core`, apps use Loom's own prebuilt core binaries by
default (built by `tools/prebuild/` and published via `.github/workflows/release.yml` to Maven
Central and GitHub Releases). Setting `loom.compileFromSource=true` builds native code directly
from the materialized tree instead.

## Further reading

Deep-dive design docs in [`website/architecture/`](website/architecture/overview.md):

- [Architecture overview](website/architecture/overview.md)
- [Overrides model](website/architecture/overrides.md)
- [Upgrading React Native](website/architecture/upgrading.md)
- [Implementing a platform](website/architecture/platforms.md)
- [JS renderer](website/architecture/js-renderer.md) & [JS events](website/architecture/js-events.md)
- [Building a renderer](website/architecture/renderers.md)
- [Signals](website/architecture/signals.md)
- [Snapshots](website/architecture/snapshots.md)
- [LoomList](website/architecture/lists.md)
- [Native sources](website/architecture/native-sources.md)
- [Paint and warp](website/architecture/paint.md)
- [Transitions](website/architecture/transitions.md)
- [State and conditional styles](website/architecture/styles.md)
- [Text](website/architecture/text.md)
- [Frame monitoring](website/architecture/performance.md)
