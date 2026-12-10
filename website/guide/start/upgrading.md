# Upgrading React Native

Each Loom release line matches one React Native minor, and Loom supports React Native 0.87 and
newer. Upgrading React Native is the app's own step; Loom runs on the version you install and
changes nothing in your Gradle or Xcode setup.

## Steps

1. Upgrade React Native with its [upgrade helper](https://react-native-community.github.io/upgrade-helper/).
2. Install the Loom release with the same minor, and the same version of every feature package:

```sh
npm install react-native@<version> react-native-loom@<matching version>
npm install @react-native-loom/list@<matching version>   # each feature package you use
```

3. Run `npx loom doctor`. It reports a React Native version this Loom does not support, a feature
   package at another version, and Android toolchain values React Native now asks for.
4. Run `npx loom validate`.
5. On iOS, run `pod install`. Rebuild the native app and restart Metro with `--reset-cache`.

If you use the JS renderer, `react-reconciler` must be the version Loom pins. It is installed as
Loom's own dependency, and `withLoom` fails with a clear message if another copy is resolved.
Snapshots from an older app version are not reused, because the app version is part of what a
snapshot must match.

## Over-the-air updates

The JavaScript Loom bundles (its renderer and the Babel plugin's output) share a commit format with the native Loom of the same version. An update bundle needs the native build of the same Loom version, and a build that adds or removes a feature package needs a new native build before its bundle can be delivered.

How Loom itself follows React Native releases is described in
[Overrides model](/architecture/overrides).
