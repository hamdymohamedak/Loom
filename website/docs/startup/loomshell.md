---
aside: false
---

# LoomShell

::: warning Experimental
First-screen snapshots are experimental, and their behavior and stored format can change between releases. Read [Privacy](/guide/startup/privacy) before using them.
:::

`<LoomShell>` marks part of a screen to be stored in a [snapshot](/guide/startup/) as
placeholders instead of as it was drawn. On a replayed launch the region shows rounded bars where
text was and color boxes where images or other content were, and the real content takes its place
when React has it. Use it for the part of a screen that is data: a message list, a feed, a notes
list.

The header, tabs and input bar around it stay real views, replayed exactly and adopted by React as
usual.

```jsx
import {LoomShell} from 'react-native-loom';

<LoomShell id="messages" ready={!loading} style={{flex: 1}}>
  <FlatList data={messages} renderItem={renderMessage} />
</LoomShell>;
```

Here is what the first frame of a replayed launch looks like, plain and with a shell around the
list:

```text
 Plain snapshot                      With <LoomShell> around the list
┌───────────────────────────┐        ┌───────────────────────────┐
│ Inbox                  ✎  │        │ Inbox                  ✎  │   ← real views in both
├───────────────────────────┤        ├───────────────────────────┤
│ (●) Ann                   │        │ ( ) ━━━━━━                │
│     Lunch on Friday?      │        │     ━━━━━━━━━━━━━         │   ← bars where text was,
│ (●) Bo                    │        │ ( ) ━━━━                  │     boxes where images were
│     The build is green    │        │     ━━━━━━━━━━━           │
├───────────────────────────┤        ├───────────────────────────┤
│ [ Write a message…      ] │        │ [ Write a message…      ] │
└───────────────────────────┘        └───────────────────────────┘
  last session's messages               no message ever touches disk
```

::: tip Think of a restaurant before opening
A plain snapshot sets each table exactly as the last guest left it. A shell sets out clean plates
and cutlery in the same places: the room looks ready, and nobody sees the last guest's dinner. The
food (your data) arrives when the kitchen (React) has it.
:::

## Props

`LoomShell` renders a single `View`. Its `id` and `color` never reach native views, but they are part
of the hydration comparison, so a capture and the launch that hydrates it agree.

### `id`

A label for the region. Default `"shell"`.

### `ready`

While `false`, the children are not mounted and the placeholders stay on screen. Default `true`.

### `color`

The placeholder color. Default light `rgba(0,0,0,0.08)`, dark `rgba(255,255,255,0.14)`.

### Other props

Passed to the `View` the shell renders (`style`, `testID`, ...).

## Shell or plain snapshot

|                         | Plain snapshot                                                                | LoomShell region                                                         |
| ----------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| First frame shows       | Last session's content                                                        | Placeholders, laid out where the content was                             |
| Content on disk         | Yes                                                                           | Never: text, image URIs and accessibility labels are replaced at capture |
| Stale content can flash | Yes, until React renders the new data                                         | No: the region never held content                                        |
| Mismatch inside it      | Possible (text that changed)                                                  | Not applicable: React does not match the region                          |
| Extra commits           | None                                                                          | One (the reveal)                                                         |
| Good for                | Screens that look the same for everyone: welcome, login, onboarding, settings | Data: feeds, inboxes, lists, anything per account                        |

A shell has less to create and no text to lay out at replay. The trade is visible: the user sees
placeholders first and the content arrives a moment later. Pick a shell where the data changes
between launches, where the content is private, or where showing old data would be wrong. Pick a
plain snapshot where the last screen is what the user wants to see again.

Most screens mix both: wrap the data part in `LoomShell` and leave the rest plain.

How a replayed launch hydrates a shell and how placeholders are laid out are in [How LoomShell replays](/architecture/loomshell).

## Limits

- Placeholders are static while they show. There is no shimmer. They fade out when the content arrives.
- The color is one value per region. There is no per-element color.
