---
aside: false
---

# Reordering

LoomList can let users drag rows into a new order. The whole drag runs natively: the row follows the
finger, the rows around it make room, and the list scrolls when the finger nears an edge. Your
JavaScript is told once, at the drop.

## Turning it on

```tsx
<LoomList
  data={tasks}
  keyExtractor={t => t.id}
  renderItem={({item}) => <TaskRow task={item} />}
  reorderable
  onReorder={({fromIndex, toIndex}) => setTasks(move(tasks, fromIndex, toIndex))}
/>
```

`tasks` is React state here, and `move` returns a new array with the item moved. When the data is a Loom store, change it in place instead: `const [moved] = tasks.splice(fromIndex, 1); tasks.splice(toIndex, 0, moved);`.

A long press anywhere on a row lifts it; there is no separate drag handle. When the user drops it, `onReorder` reports the item's key, where it was and
where it went (and, in a list with sections, which section it went to).

## Confirming the move

After the drop, the row stays where the user put it while your app updates its data. When data arrives
with the item in its new place, the move is complete. If the new data doesn't put it there (your app
refused the move) or no new data arrives within a second, the rows animate back to the order your data
has.

To decide right away, call `settleReorder` on the list's ref: `true` keeps the move, `false` puts the row
back at once.

## Sections

`reorderScope="section"` keeps a drag inside its section. With `'list'`, the default, a row can be moved
into another section, and `onReorder` includes the section it landed in.

## Grids and masonry

A grid or masonry list reorders in any direction: the row follows the finger on both axes, and the row
nearest to it takes its place. Full-width items stay where they are, and a row cannot be dropped across one.

## Locking rows

`isItemDraggable` and `isItemDroppable` take an item and its index. A row for which `isItemDraggable`
returns `false` can't be lifted. A row for which `isItemDroppable` returns `false` can't be moved out of
its place by a drag, so other rows pass around it.

```tsx
<LoomList
  reorderable
  isItemDraggable={item => !item.pinned}
  isItemDroppable={item => !item.pinned}
  ...
/>
```

Both are read again when `data` or `extraData` changes.

## Between lists

Lists that share a `reorderGroup` exchange rows. Drag a row over another list of the group: the row's picture
follows the finger, the other list opens a gap, and a drop puts the row there. A list inside a row of another
list works the same way: the list under the finger, the innermost one, takes the row.

```tsx
<LoomList reorderable reorderGroup="board" listId="todo" data={todo} onReorder={onTodo} onReorderOut={onTodoOut} ... />
<LoomList reorderable reorderGroup="board" listId="done" data={done} onReorder={onDone} onReorderOut={onDoneOut} ... />
```

On a drop into another list, the target gets `onReorder` with `fromList` (the source's `listId`), `fromIndex`
(the index in the source) and `item`, and the source gets `onReorderOut` with the `item`, `fromIndex` and
`toIndex`. Both run in the same update, so one state change can move the item. Call `settleReorder` on both
lists' refs to confirm at once; otherwise both settle when the data arrives or after a second.

