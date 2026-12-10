# Accessibility and right-to-left

## Screen readers

Rows are native views, so the accessibility props on a row's views (`accessible`, `accessibilityLabel`,
`accessibilityRole` and the rest) reach assistive services as they do anywhere else in React Native. A
recycled row carries the props of the item it shows now. The list itself is a scrollable container that offers
scroll forward and scroll backward to assistive services, moving by a viewport.

Give each row's main view `accessible` and a label, so a screen reader reads a row as one item.

## Right-to-left

Under right-to-left, as with FlatList, a grid fills its columns from the right, a horizontal list starts at the
right edge and scrolls towards the left, and an `inverted` list mirrors the same way. Text and the content of a row
follow the layout direction.

`paddingLeft` and `paddingRight` in `contentContainerStyle` are physical sides: they stay on the left and the
right of the screen.
