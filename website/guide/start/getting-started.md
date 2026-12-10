# Getting started

This page sets Loom up in an existing app, with the Loom JS renderer on. Pick your kind of app below;
it takes about five minutes.

## Requirements

- React Native 0.87 or newer on the New Architecture, with Hermes, and the React version that release uses. Install the Loom line with your React Native minor.
- Node.js 20 or newer.
- Expo: a development build, on the SDK that ships your Loom line's React Native minor ([Expo SDK](/reference/expo-plugin#expo-sdk)). Expo Go does not include Loom.
- iOS and Android versions: the same as React Native.

Loom is in alpha, and first-screen snapshots are experimental.

## Install

<PlatformTabs :tabs="['Expo', 'Bare React Native']">
<template #tab0>

**1. Add the package.** Use the Loom release that matches your SDK's React Native minor (see
[versions](#loom-and-react-native-versions)):

```sh
npx expo install react-native-loom
```

**2. Add the config plugin** to `app.json`. It turns on the Loom JS renderer by default:

```json
{
  "expo": {
    "plugins": ["react-native-loom"]
  }
}
```

To run JavaScript on the main thread, pass `["react-native-loom", {"js": "main"}]`; see
[Choosing a mode](/guide/start/modes).

**3. Create a Metro config** if the project has none. The plugin edits this file and does not create it:

```sh
npx expo customize metro.config.js
```

**4. Add the Babel plugin**, which makes Loom state work and folds view trees
([The compiler](/guide/state/compiler)):

```js
// babel.config.js
module.exports = function (api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-loom/babel'],
  };
};
```

**5. Add the optional features** you use ([Optional features](#optional-features)).

**6. Prebuild and run.** The plugin makes the native and Metro edits Loom needs:

```sh
npx expo prebuild
npx expo run:android   # or run:ios
```

**7. Add Loom's types** (TypeScript only): add `"./node_modules/.loom/tsconfig.json"` to `extends` in
`tsconfig.json`; prebuild writes it ([Prop types](/reference/build-tools#prop-types)).

Every plugin option is on [Expo plugin](/reference/expo-plugin).

</template>
<template #tab1>

**1. Add the package**, the Loom release that matches your React Native minor (see
[versions](#loom-and-react-native-versions)):

```sh
npm install react-native-loom
```

**2. Run the setup command** from the app's root:

```sh
npx loom setup
```

It asks where JavaScript should run, turns on the Loom JS renderer, edits each native, Metro and Babel
file listed under manual setup below, and offers to run `pod install`. Each edit looks for one anchor
in its file, so custom setups work too. When an anchor is missing, that step changes nothing and prints
the edit to make by hand, with a link to this page. Running it again is safe. `--dry-run` shows what it
would change; `--yes` takes the defaults without asking.

**3. Add the optional features** you use ([Optional features](#optional-features)).

**4. Build and run** as usual (`npx react-native run-android`, `run-ios`).

**Manual setup.** Make these edits by hand when `setup` skips a step, or to see what it does.

**Android.** Apply Loom's settings script in `android/settings.gradle`:

```groovy
apply from: file("../node_modules/react-native-loom/integration/android/loom.settings.gradle")
```

and point the React Native Gradle plugin at Loom's tree in `android/app/build.gradle`:

```groovy
react {
  reactNativeDir = file("../../node_modules/.loom/react-native")
}
```

Release builds with R8 (`minifyEnabled`) and `shrinkResources` need no extra keep rules: the settings script and
Loom's classes keep what Loom's native code and startup settings read.

**iOS.** In `ios/Podfile`, load Loom and use its React Native path:

```ruby
require_relative '../node_modules/react-native-loom/integration/ios/loom_pods'
require File.join(Loom.react_native_path(__dir__), 'scripts/react_native_pods')

use_react_native!(
  :path => Loom.react_native_path(__dir__),
  # ...your existing options...
)
```

then run `bundle exec pod install` in `ios/`.

**Metro and the CLI.** Wrap the Metro config in `withLoom`:

```js
// metro.config.js
const {getDefaultConfig, mergeConfig} = require('@react-native/metro-config');
const {withLoom} = require('react-native-loom/integration/metro');

module.exports = withLoom(mergeConfig(getDefaultConfig(__dirname), {}), __dirname);
```

With another Metro wrapper (a UI kit's, Reanimated's), apply `withLoom` last.

Then point the CLI at the same tree:

```js
// react-native.config.js
module.exports = {reactNativePath: require('react-native-loom/integration/reactNativePath')(__dirname)};
```

The helper materializes the tree when a package manager pruned it (`pnpm install`, a branch switch), so React Native CLI commands keep working without a `postinstall` script.

**The Loom JS renderer** needs no setting: `withLoom` bundles it.

**The Babel plugin**, which makes Loom state work and folds view trees
([The compiler](/guide/state/compiler)):

```js
// babel.config.js
module.exports = {
  presets: ['module:@react-native/babel-preset'],
  plugins: ['react-native-loom/babel'],
};
```

</template>
</PlatformTabs>

## Package managers

npm, Yarn and pnpm all work. Run Loom's commands through your package manager (`yarn loom materialize`, `pnpm loom materialize`). The `reactNativePath` helper in `react-native.config.js` rebuilds Loom's tree after an install that prunes it, so no `postinstall` script is needed.

### Yarn

Yarn 1 needs nothing. Yarn 2 and newer (Berry) work with `node_modules` installs, which React Native's Gradle, CocoaPods and Metro builds read:

```yaml
# .yarnrc.yml
nodeLinker: node-modules
```

`npx loom setup` (`yarn loom setup`) sets this when it finds Yarn Berry. Delete `.pnp.cjs` and `.pnp.loader.mjs`, run `yarn install`, then run setup again. In a workspace, the setting lives in the repository's root `.yarnrc.yml`.

## iOS with dynamic frameworks

Loom works with `use_frameworks! :linkage => :dynamic`, where React Native builds from source and every pod is its own framework. A library that uses a React Native framework links it by declaring the dependency; for one that does not, add the framework to that pod in `post_install`:

```ruby
post_install do |installer|
  installer.pods_project.targets.each do |t|
    next unless t.name == '<the pod>'
    t.build_configurations.each do |c|
      c.build_settings['OTHER_LDFLAGS'] = ['$(inherited)', '-framework "React_FabricImage"', '-framework "CoreModules"']
    end
  end
  react_native_post_install(installer, Loom.react_native_path(__dir__))
end
```

`loom setup` points `react_native_post_install` at Loom's tree whatever path expression the Podfile used. Static linkage, the default, needs nothing extra.

## Optional features

Lists, paint, transitions and startup snapshots are separate packages, each installed from its own guide: [LoomList](/guide/lists/basics#install), [paint](/guide/motion/paint#install), [transitions](/guide/motion/style-transitions#install) and [snapshots](/guide/startup/setup#install). [Feature packages](/reference/configuration#feature-packages) describes each.

## Monorepos

Install `react-native-loom` and every `@react-native-loom/*` package in the app's own `package.json`, the app that builds. Loom's tree is written to `node_modules/.loom` next to the `react-native` the app resolves. Keep Metro's `watchFolders` to the folders you need ([Babel and Metro](/reference/build-tools#withloom)).

## Continuous integration

Run `npx loom doctor` in CI: it exits 1 when the app and Loom do not match. Android builds download Loom's prebuilt from Maven Central; set `LOOM_MAVEN_REPOSITORY` to a directory or URL to use a mirror. `node_modules/.loom` is rebuilt from `node_modules` by `loom materialize`, so it needs no caching of its own.

## Check it

```sh
npx loom doctor
```

It checks the installed `react-native` against this Loom, the feature packages' versions, the Android toolchain values React Native asks for, and each setup step, and says what to change. `npx loom validate` checks Loom's overrides against the installed `react-native`.

In the app, `Loom.jsRenderer` reads `'loom'`:

```js
import {Loom} from 'react-native-loom';
console.log(Loom.jsRenderer); // 'loom'
```

## Loom and React Native versions

Loom tracks React Native releases and supports React Native 0.87 and newer. Each React Native minor has
its own Loom release line with the same minor number, and a new React Native minor gets a new Loom
minor. Install the line that matches your app:

```sh
npm install react-native-loom@0.87   # an app on React Native 0.87
```

The peer dependency enforces the match. Within a line, versions are looser:

- **React Native patches.** A patch release Loom hasn't verified yet still works, with a warning, as
  long as it didn't change any file Loom replaces. If it did, `loom materialize` stops and asks you to
  update Loom.
- **Loom patches.** Loom's patch numbers are its own: Loom 0.87.4 can run on React Native 0.87.1.
- **Your own patches.** Patches to `react-native` (patch-package, `pnpm patch`) have no effect on files
  Loom replaces, and `loom materialize` lists them as warnings.

`npx loom doctor` reports whether your React Native version is one this Loom supports, and which version to move to. [Upgrading React Native](/guide/start/upgrading) lists the steps.

Loom needs Node.js 20 or newer.

## Turn Loom off or remove it

To build stock React Native without removing anything, set `loom.renderer=false` in `android/gradle.properties` and `"loom.renderer": "false"` in `ios/Podfile.properties.json` (Expo: the plugin option `"renderer": false`), then rebuild. The app then uses React Native's own artifacts and none of Loom's native code. To bundle React Native's JS renderer too, set `jsRenderer: 'fabric'` ([Choosing a renderer](/guide/rendering/setup)).

To remove Loom, undo the edits `loom setup` made: the Gradle settings and `reactNativeDir` lines, the Podfile lines, `withLoom` in `metro.config.js`, `reactNativePath` in `react-native.config.js`, the Babel plugin and the `tsconfig.json` entry. Then uninstall `react-native-loom` and every `@react-native-loom/*` package, run `pod install` and rebuild. On Expo, remove the plugin from `app.json` and prebuild again.

## Tests

Install Jest's React Native preset (`npm install --save-dev @react-native/jest-preset`). Jest then needs to resolve React Native the same way Metro does:

```js
// jest.config.js
const {loomJestConfig} = require('react-native-loom/integration/metro');

module.exports = {preset: '@react-native/jest-preset', ...loomJestConfig(__dirname)};
```

## Next

- **Pick where JavaScript runs.** It runs on its own thread by default. Set `loom.js=main` in
  `android/gradle.properties` and `ios/Podfile.properties.json` (Expo: `"js": "main"`) to run it on the
  main thread. See [Choosing a mode](/guide/start/modes).
- **Opt into features.** [What Loom can do](/guide/start/capabilities) lists them, each with its guide.
- **Types.** The `tsconfig.json` step adds Loom's props and style types ([Prop types](/reference/build-tools#prop-types)).
- **Turn Loom off or remove it.** See [below](#turn-loom-off-or-remove-it).
- **Every setting** is on [Configuration](/reference/configuration).
