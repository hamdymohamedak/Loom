# Animated on Loom

## How it works

`Animated` builds its graph of values, interpolations and animations in React Native's C++ Native
Animated. Each frame, Loom steps that graph and writes the results through the same animation lane
Reanimated uses ([Reanimated](/guide/motion/reanimated)):

- paint props (`opacity`, `transform`, colors) go straight to the view;
- layout props (`width`, `height`, `top`, margins, ...) are laid out by Loom and mounted in the
  same frame.

Layout props can animate natively on Loom. React Native's native driver refuses them.

### What a frame costs

Each view's props are written as typed values, not converted through `folly::dynamic`. The graph's
update order is worked out once and reused until the graph changes. Each frame's values are
written in place into the props from the frame before, so a running animation allocates nothing.
All of a frame's paint-only writes reach the views in one call to the platform.


It works the same on iOS and Android, with JavaScript on the main thread or on its own thread. With
JavaScript on its own thread, animations keep running while JavaScript is busy. With JavaScript on
the main thread, a long JavaScript task still delays the frame, as everything on that thread does
([Choosing a mode](/guide/start/modes)).
