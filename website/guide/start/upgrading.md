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

At startup the JS renderer compares its commit format version with the native build's and stops with a message when they differ. Nothing else between a bundle and the native build is checked, so deliver a bundle to builds of the same Loom version. A feature package adds native code, so installing or removing one needs a new native build before its bundle is delivered.

How Loom itself follows React Native releases is described in
[Overrides model](/architecture/overrides).
