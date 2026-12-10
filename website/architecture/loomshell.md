# How LoomShell replays

## What happens on a replayed launch

1. **Capture.** When the screen is saved, native walks the region and replaces everything inside it
   with placeholders. The region's text, image URIs and accessibility labels are never written to
   disk.
2. **Replay.** The region shows its placeholders in the first replayed frame, laid out where the
   content was. Placeholders do not take touches.
3. **Hydration.** React adopts the shell's own `View`. `LoomShell` mounts nothing inside it yet,
   because React would treat unclaimed replayed children as a mismatch. A layout effect then
   re-renders it, and the real children mount. The commit that mounts them also removes the
   placeholders, which dissolve over 120 ms instead of vanishing: the platform keeps a picture of the
   placeholders and fades it out over the new content. Reduced motion turns the fade off.
4. If `ready` is `false` at that point, nothing is mounted and the placeholders stay until it becomes
   `true`. The swap happens in the commit where it does.

A shell region therefore costs two commits on a replayed launch: the adopt and the reveal.

Off a replay (no snapshot, a miss, snapshots off) `LoomShell` is a `View` that renders its children
when `ready` is `true` and nothing when it is `false`. There are no placeholders and nothing is
deferred. There is no fallback prop: with `ready={false}` and no replay the region is empty.

## Where the placeholders sit

Placeholders come from the live tree and its computed layout at capture time, as one flat layer of
absolutely positioned boxes at their captured frames, clipped to the region. A region is a few dozen
simple views whatever the screen's structure.

A runtime snapshot is replayed only when the window size matches the capture (within 1 dp), so
placeholders are never stretched. A [bundled snapshot](/guide/startup/bundled) matches any width,
so a bundled shell's placeholders sit at the captured frames.

| Live node                                            | Becomes                                                                                                                                                                                               |
| ---------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Text paragraph                                       | One to six bars: the paragraph's height divided by its line slot. Each bar is `0.7` of the font size tall (at least 4) and fully rounded. When there is more than one, the last is 60 percent as wide |
| Image, text input, or a component Loom does not know | A box of the captured frame in the shell color. `borderRadius` is kept, so a round avatar stays round                                                                                                 |
| `View`, scroll content, safe-area view               | Nothing of its own unless it paints (a background or a border), in which case a box with that paint. Its children are visited                                                                         |

Only paint is copied from a live node (background, border, opacity, transform). Not drawn: nodes with
`display: none`, nodes with zero opacity, nodes that start below the window, and a node fully covered
by a later opaque box (the actions behind a swipeable row). The font scale is applied to the bar
sizes.
