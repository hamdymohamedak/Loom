# Sticky views

`position: 'sticky'` pins a view inside the nearest scroll view, at any depth, as on the web:

```tsx
<View>
  <Text style={{position: 'sticky', top: 0, ':stuck': {backgroundColor: '#F9A826'}}}>Section</Text>
  {rows}
</View>
```

- `top` (or `bottom`, or `left`/`right` in a horizontal scroll view) is the distance from the edge it
  pins at. It does not move the view in layout. Without one it pins at the top.
- It stays inside its parent: it scrolls away with the end of its section.
- It works inside FlashList, LegendList and FlatList rows; `stickyHeaderIndices` is not needed.
- It draws over the content scrolling under it (as `zIndex: 1` among its siblings unless it sets one).
- `':stuck'` styles it while pinned. Loom moves it with a transform, so it cannot have its own, and its
  `transition` never animates that movement.
