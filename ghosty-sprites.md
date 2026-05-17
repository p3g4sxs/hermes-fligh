# Ghosty Sprite Specifications

## Sprite Dimensions

- **Base size**: 32×32 pixels
- **Format**: PNG with transparency
- **Source file**: `assets/ghosty.png`

## Hitbox

- **Type**: Circle (inscribed within sprite)
- **Radius**: 12px
- **Center offset**: (16, 16) from top-left corner of sprite
- **Collision model**: Circle-vs-rectangle for pipes and ground

## Animation States

### Idle State
- **Frames**: 2
- **Frame duration**: 400ms per frame
- **Description**: Ghosty bobs gently up and down with a subtle floating motion
- **Frame 1**: Ghosty at neutral position, eyes centered
- **Frame 2**: Ghosty shifted 2px up, eyes centered
- **Usage**: Displayed during start/menu state before gameplay begins

### Flap State
- **Frames**: 3
- **Frame duration**: 100ms per frame (total 300ms animation)
- **Description**: Ghosty squishes slightly on flap then stretches upward
- **Frame 1**: Ghosty compressed vertically (32×28px visual), eyes squint
- **Frame 2**: Ghosty at normal size (32×32px), eyes wide
- **Frame 3**: Ghosty stretched vertically (32×36px visual, clipped to 32×32 bounding box), eyes looking up
- **Trigger**: Plays once on each spacebar/click/tap input
- **Fallback**: If animation frames unavailable, use static sprite with upward rotation

### Death State
- **Frames**: 4
- **Frame duration**: 125ms per frame (total 500ms animation)
- **Description**: Ghosty flashes, tumbles, and fades
- **Frame 1**: Full opacity, 0° rotation
- **Frame 2**: 50% opacity, 90° rotation
- **Frame 3**: Full opacity, 180° rotation
- **Frame 4**: 50% opacity, 270° rotation
- **Trigger**: Plays on collision detection
- **Post-animation**: Ghosty remains at final frame until game over screen appears

## Character Variants

Each variant applies a color tint overlay to the base sprite:

| Variant | Tint Color | Milestone |
|---------|-----------|-----------|
| Default | None (original white) | 0-99 points |
| Gold | #FFD700 | 100 points |
| Coral | #FF6B6B | 200 points |
| Purple | #A78BFA | 300 points |
| Emerald | #34D399 | 400 points |
| Pink | #F472B6 | 500 points |

- **Transition**: 500ms linear blend between outgoing and incoming tint
- **Implementation**: Apply `globalCompositeOperation: 'multiply'` or canvas tint filter
- **Cycle**: Wraps back to Gold after Pink (index % 6)

## Rendering Notes

- Sprite is rendered centered on Ghosty's logical position
- Aspect ratio preserved when scaling (if source differs from 32×32)
- Rotation applied around sprite center for tumble animation
- Particle trail color matches current variant tint
- Fallback: If sprite fails to load, render a 24×24 white circle with two black dot eyes
