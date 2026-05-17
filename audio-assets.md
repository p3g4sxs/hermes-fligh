# Audio Assets Specification

## Sound Effects

### Flap Sound
- **File**: `assets/jump.wav`
- **Description**: Short whoosh sound
- **Duration**: 0.1 seconds
- **Character**: Quick upward sweep, airy and light
- **Volume**: 60% of max (CONFIG.audio.sfxVolume)
- **Trigger**: On each spacebar press / click / tap during gameplay
- **Playback**: Immediate, non-blocking (does not interrupt other sounds)
- **Synthesis fallback**: If file unavailable, generate via Web Audio API — short noise burst with high-pass filter, 0.1s decay

### Score Sound
- **Description**: Pleasant chime
- **Duration**: 0.2 seconds
- **Character**: Two-note ascending tone (C5 → E5), bright and satisfying
- **Volume**: 60% of max
- **Trigger**: When score increments (Ghosty passes a pipe pair)
- **Implementation**: Web Audio API oscillator — sine wave, frequency sweep from 523Hz to 659Hz over 0.2s with exponential decay
- **Playback**: Can overlap with flap sound

### Collision Sound
- **File**: `assets/game_over.wav`
- **Description**: Soft thud
- **Duration**: 0.3 seconds
- **Character**: Low-frequency impact with quick decay, not jarring
- **Volume**: 60% of max
- **Trigger**: On collision detection (pipe, ground, or ceiling)
- **Playback**: Stops background music, plays once

### Milestone Celebration Sound
- **Description**: Ascending arpeggio
- **Duration**: 0.5 seconds
- **Character**: Three-note ascending chord (C5 → E5 → G5), retro chiptune style
- **Volume**: 60% of max
- **Trigger**: When score reaches a multiple of 100
- **Implementation**: Web Audio API — three square wave oscillators at 523Hz, 659Hz, 784Hz, staggered by 150ms each, with 0.2s decay per note

## Background Music

- **Description**: Simple retro loop
- **Duration**: 8-16 seconds (seamless loop)
- **Character**: Chiptune-style melody, upbeat but not distracting
- **Volume**: 25% of max (CONFIG.audio.bgMusicVolume, never exceeds 30%)
- **Implementation**: Web Audio API synthesis — simple square/triangle wave melody loop
- **Behavior**:
  - Starts on first player input (respects browser autoplay policy)
  - Pauses when game enters Pause_State
  - Resumes from same position on unpause
  - Stops on collision / game over
  - Restarts from beginning on game restart

## Audio System Architecture

### Web Audio API Setup
```
AudioContext
├── BGMusic GainNode (volume: 0.25)
│   └── OscillatorNode (looping melody)
├── SFX GainNode (volume: 0.6)
│   ├── Flap AudioBufferSource (jump.wav)
│   ├── Score OscillatorNode (synthesized chime)
│   ├── Collision AudioBufferSource (game_over.wav)
│   └── Milestone OscillatorNode (synthesized arpeggio)
└── Destination (speakers)
```

### Error Handling
- If AudioContext creation fails → game runs silently
- If .wav file fails to load → skip that sound, use synthesis fallback if available
- If autoplay blocked → queue music start for next user gesture
- All play() calls wrapped in try/catch to prevent crashes

### Browser Compatibility
- Requires Web Audio API support (all modern browsers)
- AudioContext created on first user interaction to comply with autoplay policies
- Fallback: If Web Audio unavailable, use HTML5 Audio elements for .wav files only
