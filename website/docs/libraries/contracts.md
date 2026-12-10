# What Loom presents to libraries

Libraries work on Loom unchanged, with no Loom-specific setup. Loom replaces Fabric's
shadow tree and mounting, not the interfaces libraries are written against:

- **Generated (codegen) components and view managers** mount through the same component views
  and view managers as on stock React Native.
- **Turbo Modules and Nitro modules** are untouched.
- **Fabric's C++ contracts** that libraries reach into are presented by Loom on its own tree:
  - a component whose descriptor carries its own logic (custom state, `adopt`,
    `measureContent`, a hand-written ShadowNode) gets a real ShadowNode, so its layout, state
    updates from native code and measuring behave as in Fabric;
  - `ShadowTree::commit` from a library is applied to Loom's tree;
  - `UIManager::getNewestCloneOfShadowNode` and `getRelativeLayoutMetrics` read Loom's tree;
  - React Native's shared animation backend writes animated props straight to views.

React Native's own `Animated` runs every animation natively on Loom, including ones written with
`useNativeDriver: false`. See [Animated](/guide/motion/animated).

::: tip Think of a travel adapter
Libraries are built with Fabric-shaped plugs. Loom's wall sockets are a different shape, so Loom
keeps an adapter in every socket that a Fabric plug can use. A library plugs in exactly as before.
An adapter that nothing is plugged into costs nothing.
:::

Each of these costs nothing until a library uses it: a plain generated component gets no
ShadowNode, and an app without animations pays nothing for the animation backend.
