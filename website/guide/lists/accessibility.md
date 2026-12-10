# Accessibility and right-to-left

## Screen readers

Rows are native views, so the accessibility props on a row's views (`accessible`, `accessibilityLabel`,
`accessibilityRole` and the rest) reach assistive services as they do anywhere else in React Native. A
recycled row carries the props of the item it shows now. The list itself is a scrollable container that offers
scroll forward and scroll backward to assistive services, moving by a viewport.

Give each row's main view `accessible` and a label, so a screen reader reads a row as one item.

## Right-to-left

Text and the content of a row follow the layout direction, as in React Native.

LoomList itself does not mirror for right-to-left layouts yet:

- A grid fills its columns from the left, so the first item is in the left column.
- A horizontal list starts at the left edge and scrolls towards the right.

Keep the item order and the scroll direction of a right-to-left screen in mind when you pick `numColumns`
or `horizontal`.
