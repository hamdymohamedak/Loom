---
aside: false
---

# Gesture and pointer values

A pan, a pinch, a rotation and the pointer as native values. They are sources like the scroll offset: see [Sources](/guide/motion/native-values#sources) for how a source attaches, and [Combining values](/guide/motion/native-values#combining-values), [What a value drives](/guide/motion/native-values#what-a-value-drives) and [Smoothing](/guide/motion/native-values#smoothing) for what to do with the numbers.

## `usePanSource()`

Give it to any view as `onTouchStart`.

- `x`, `y`: the translation of the fingers' centroid, so a two-finger drag is a pan too. What they
  do on release is set by `release` ([On release](#on-release)).
- `vx`, `vy`: the velocity in points per second while the fingers are down; 0 at rest.
- `active`: 1 while a finger is down.
- `fingers`: how many fingers are down; 0 at rest.

```tsx
const pan = usePanSource({release: 'stay'});

// A card you drag and drop, tilting with the speed of the drag.
<View
  onTouchStart={pan}
  style={{transform: [{translateX: pan.x}, {translateY: pan.y}, {rotate: pan.vx.interpolate([-2000, 2000], [-12, 12])}]}}
/>
```

## `useGestureSource()`

Give it to any view as `onTouchStart`; with a pan source, `onTouchStart={pan.with(gesture)}`.

- `scale`: the pinch scale, 1 at rest.
- `rotation`: the two-finger rotation in degrees, 0 at rest.
- `focalX`, `focalY`: the point between the fingers (or under one finger), in the view.
- `pressed`: 1 while a finger is down on the view.
- `fingers`: how many fingers are down; 0 at rest.

They return to rest on release. Add `.spring()` to ease them back, and `pressed.timing()` gives a
hold progress. With `useGestureSource({release: 'stay'})` the scale and rotation stay where the
pinch left them, and the next pinch continues from there: a photo stays zoomed.


```tsx
const gesture = useGestureSource();

<View
  onTouchStart={gesture}
  style={{
    transform: [{scale: gesture.scale.spring()}, {rotate: gesture.rotation.spring()}],
    backgroundColor: gesture.pressed.timing({duration: 600}).interpolate([0, 1], ['#e5e7eb', '#f97316']),
  }}
/>
```

Taps and pressables inside the view keep working.

## `usePointerSource()`

A mouse, trackpad or stylus hovering over a view (iPad, Android with a mouse or stylus). Give it to
the view as `onPointerMove`.

- `x`, `y`: the pointer in the view's coordinates. They keep the last position after it leaves, so
  a hover effect can fade out where the pointer left.
- `inside`: 1 while the pointer is over the view.

```tsx
const pointer = usePointerSource();

<View onPointerMove={pointer} style={{opacity: pointer.inside.timing({duration: 150}).interpolate([0, 1], [0.6, 1])}} />
```

On a phone with no pointer, `inside` stays 0.

## On release

`usePanSource({release})` decides what `x` and `y` do when the finger lifts:

- `'snap'` (the default) returns them to 0 at once.
- `'stay'` keeps them where the finger left them, and the next drag continues from there.
- `'spring'`, or a spring config, springs them natively from the finger's speed, so a flick
  carries on the way it was going:

```tsx
const pan = usePanSource({release: {snapX: [-120, 0, 120]}});

<View onTouchStart={pan} style={{transform: [{translateX: pan.x}]}} />
```

### `stiffness`, `damping`, `mass`

The spring. Defaults 170, 26, 1.

### `snapX`, `snapY`

Resting points. The spring goes to the one the release velocity points at (where the view would be
about 0.2 s later at that speed); without them it goes to 0.

A finger that lands while the spring runs stops it where it is, and the drag continues from there.
The spring runs on the UI thread's display link with no JavaScript, at up to 120 Hz.

## Combining gestures

Most apps' gestures are one input gated by another, and conditions express that with no extra API:

```tsx
// Drag only after a long press.
const armed = gesture.pressed.timing({duration: 400}).isAbove(0.99);
transform: [{translateX: pan.x.multiply(armed)}]

// Two-finger drag only.
transform: [{translateY: pan.y.multiply(pan.fingers.isAbove(1))}]

// Ignore small movements.
transform: [{translateX: pan.x.isBetween(-10, 10).select(0, pan.x)}]
```
