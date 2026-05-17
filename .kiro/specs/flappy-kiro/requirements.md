# Requirements Document

## Introduction

Flappy Kiro is a retro-style endless scrolling browser game inspired by Flappy Bird. The player controls a ghost character ("Ghosty") navigating through gaps between vertically-placed pipes. The game features score tracking, high score persistence, milestone celebrations every 100 points with background color changes, character variant transitions, and sound effects reminiscent of Mario Bros. A parallax cloud system with multiple depth layers adds visual depth to the game world. The game includes a comprehensive physics system with momentum-based movement, progressive difficulty scaling, collision response animations, pause functionality, and rich audio-visual feedback including background music, screen shake, particle trails, and floating score indicators.

## Glossary

- **Game_Engine**: The core browser-based game loop responsible for rendering, input handling, physics, and state management
- **Ghosty**: The player-controlled ghost character sprite rendered from `assets/ghosty.png`
- **Pipe**: A vertical obstacle consisting of a top segment and a bottom segment with a gap between them that Ghosty must pass through
- **Pipe_Cap**: The darker green end piece rendered at the opening end of each pipe segment
- **Score_Display**: The UI element showing the current score and high score at the bottom center of the game canvas
- **Milestone_System**: The subsystem responsible for detecting every 100-point threshold and triggering celebration effects
- **Ground_Bar**: The dark gray/navy horizontal bar rendered at the bottom of the game area representing the ground
- **Cloud**: Semi-transparent rounded rectangle floating elements rendered in the background at varying depth layers to create a parallax perspective effect
- **Cloud_Layer**: A depth category (foreground, midground, or background) that determines a Cloud element's size, speed, and opacity
- **Character_Variant**: A visual version of Ghosty that corresponds to a specific milestone background tone, blending or transitioning appearance to complement the current background color
- **Game_Canvas**: The HTML5 Canvas element where all game graphics are rendered
- **Hitbox**: A rectangular collision boundary for Ghosty that is smaller than the visual sprite dimensions to provide fair collision detection
- **Invincibility_Frame**: A brief configurable time window after certain events during which collision detection is suppressed for Ghosty
- **Particle_Trail**: A visual effect consisting of small fading particles emitted behind Ghosty during flight
- **Score_Indicator**: A floating "+1" text element that appears briefly at the scoring location when a point is earned
- **Screen_Shake**: A brief camera offset effect applied to the Game_Canvas rendering when a collision occurs
- **Pause_State**: A game state in which all physics, scrolling, and timers are frozen and a pause overlay is displayed

## Requirements

### Requirement 1: Game Initialization and Main Menu

**User Story:** As a player, I want the game to load in my browser and display a main menu with my high score, so that I can see my best performance and begin playing when ready.

#### Acceptance Criteria

1. WHEN the page loads, THE Game_Engine SHALL render the Game_Canvas at a fixed size of 400×600 pixels with a light blue textured background, Ground_Bar, and between 3 and 6 Cloud elements positioned at varying heights
2. WHEN the page loads, THE Game_Engine SHALL display Ghosty at a horizontal position within the left third of the Game_Canvas and vertically centered relative to the playable area above the Ground_Bar
3. WHEN the page loads, THE Score_Display SHALL show "Score: 0" and the persisted high score in the format "Score: 0 | High: [value]" at the bottom center of the Game_Canvas
4. WHILE the game is in the start state, THE Game_Engine SHALL display a visible prompt (e.g., text overlay) indicating the player should press a key or click/tap to begin
5. WHILE the game is in the start state, THE Game_Engine SHALL display the persisted high score prominently as part of the main menu overlay
6. WHEN the player presses the spacebar or clicks/taps the Game_Canvas for the first time, THE Game_Engine SHALL transition from the start state to the active gameplay state within one frame
7. IF the Ghosty sprite image fails to load, THEN THE Game_Engine SHALL render a fallback placeholder shape at the starting position and continue to allow gameplay to start

### Requirement 2: Player Input and Ghosty Physics

**User Story:** As a player, I want to control Ghosty's vertical movement with realistic momentum-based physics, so that navigation feels smooth and skill-based.

#### Acceptance Criteria

1. THE Game_Engine SHALL define a gravity constant of 0.5 pixels per frame squared (normalized via delta-time) applied as downward acceleration to Ghosty each frame during the active gameplay state
2. WHEN the player presses the spacebar or clicks/taps the Game_Canvas during the active gameplay state, THE Game_Engine SHALL set Ghosty's vertical velocity to an ascent value of -8 pixels per frame (upward) and play the jump sound from `assets/jump.wav`
3. THE Game_Engine SHALL cap Ghosty's downward velocity to a terminal velocity of 10 pixels per frame to prevent uncontrollable falling speeds
4. THE Game_Engine SHALL cap Ghosty's upward velocity to a terminal velocity of -10 pixels per frame to prevent excessive upward movement
5. WHILE the game is in the active gameplay state, THE Game_Engine SHALL preserve Ghosty's current velocity between frames, applying gravity additively each frame without resetting velocity (momentum conservation)
6. THE Game_Engine SHALL interpolate Ghosty's position between physics steps using the elapsed delta-time to produce smooth visual movement regardless of frame rate variations
7. IF Ghosty's vertical position reaches the top edge of the Game_Canvas, THEN THE Game_Engine SHALL clamp Ghosty's position to the top edge and set vertical velocity to zero

### Requirement 3: Pipe Generation, Scrolling, and Progressive Difficulty

**User Story:** As a player, I want pipes to scroll toward me with gaps to fly through and increasing speed over time, so that the game presents a continuous and escalating challenge.

#### Acceptance Criteria

1. WHILE the game is in the active gameplay state, THE Game_Engine SHALL generate Pipe pairs (top and bottom segments with Pipe_Caps) at a fixed horizontal interval of 220 pixels apart from the right edge of the Game_Canvas
2. WHILE the game is in the active gameplay state, THE Game_Engine SHALL randomize the vertical center of the gap between each Pipe pair such that the gap center is positioned no closer than 60 pixels from the top of the Game_Canvas and no closer than 60 pixels above the Ground_Bar
3. THE Game_Engine SHALL render each Pipe gap with a fixed height of 120 pixels, ensuring the gap is large enough for Ghosty to pass through
4. THE Game_Engine SHALL define a base Pipe scroll speed of 2 pixels per frame (normalized via delta-time) applied when the score is zero
5. WHILE the game is in the active gameplay state, THE Game_Engine SHALL increase the Pipe scroll speed by 0.2 pixels per frame for every 10 points scored, up to a maximum speed of 5 pixels per frame
6. WHILE the game is in the active gameplay state, THE Game_Engine SHALL scroll all Pipe pairs horizontally from right to left at the current calculated speed (base speed plus progressive increase)
7. WHEN a Pipe pair scrolls completely off the left edge of the Game_Canvas, THE Game_Engine SHALL remove that Pipe pair from memory

### Requirement 4: Collision Detection and Response

**User Story:** As a player, I want fair collision detection with visual feedback on impact, so that game overs feel justified and impactful.

#### Acceptance Criteria

1. THE Game_Engine SHALL define Ghosty's Hitbox as a rectangle inset by 4 pixels on each side from the visual sprite bounding box, resulting in a collision area smaller than the rendered sprite
2. WHILE the game is in the active gameplay state, THE Game_Engine SHALL check for axis-aligned bounding box (AABB) overlap between Ghosty's Hitbox and the rectangles of all visible Pipe segments and Pipe_Caps each frame
3. WHILE the game is in the active gameplay state, THE Game_Engine SHALL check for axis-aligned bounding box (AABB) overlap between Ghosty's Hitbox and the Ground_Bar each frame
4. THE Game_Engine SHALL include Pipe_Cap rectangles as separate collision boundaries extending outward from the Pipe body toward the gap
5. IF Ghosty's Hitbox vertical position reaches the top edge of the Ground_Bar, THEN THE Game_Engine SHALL treat this as a Ground_Bar collision regardless of horizontal position
6. WHEN any overlap is detected between Ghosty's Hitbox and a Pipe segment, Pipe_Cap, or the Ground_Bar, THE Game_Engine SHALL trigger the collision response sequence before transitioning to the game over state
7. WHEN a collision is detected, THE Game_Engine SHALL apply a Screen_Shake effect to the Game_Canvas with an amplitude of 5 pixels and a duration of 300 milliseconds
8. WHEN a collision is detected, THE Game_Engine SHALL render Ghosty with a flashing opacity effect (alternating between full opacity and 50% opacity) for 500 milliseconds and apply a tumble rotation animation to Ghosty's sprite
9. WHERE Invincibility_Frame mode is enabled, THE Game_Engine SHALL suppress collision detection for Ghosty for a configurable duration (default 500 milliseconds) after transitioning from the start state to the active gameplay state

### Requirement 5: Scoring

**User Story:** As a player, I want to earn points for each pipe I pass, so that I can track my progress.

#### Acceptance Criteria

1. WHEN Ghosty's leading horizontal edge moves past the right edge of a Pipe pair, THE Game_Engine SHALL increment the current score by one
2. WHEN the score increments, THE Score_Display SHALL update the displayed text in the format "Score: {current_score} | High: {high_score}" at the bottom center of the Game_Canvas
3. WHEN the score increments, THE Game_Engine SHALL display a Score_Indicator (floating "+1" text) at the position of the scored Pipe pair that fades out over 600 milliseconds while drifting upward by 30 pixels
4. THE Game_Engine SHALL mark each Pipe pair as scored after awarding a point and SHALL NOT award additional points for the same Pipe pair
5. WHILE the game is in the active gameplay state, THE Game_Engine SHALL evaluate scoring conditions each frame for all visible Pipe pairs

### Requirement 6: High Score Tracking

**User Story:** As a player, I want my highest score to be saved, so that I can try to beat my personal best across sessions.

#### Acceptance Criteria

1. WHEN the game transitions to the game over state, THE Game_Engine SHALL compare the current score to the stored high score
2. WHEN the current score is strictly greater than the stored high score, THE Game_Engine SHALL persist the new high score to browser local storage and THE Score_Display SHALL update the displayed high score to reflect the new value
3. WHEN the page loads, THE Score_Display SHALL retrieve the persisted high score from browser local storage and display it; IF the stored value is missing or not a valid non-negative integer, THEN THE Score_Display SHALL treat the high score as zero
4. IF browser local storage is unavailable, THEN THE Game_Engine SHALL default the high score to zero and continue operation without persistence

### Requirement 7: Milestone Celebration

**User Story:** As a player, I want a visual and audio celebration every 100 points, so that I feel rewarded for sustained play.

#### Acceptance Criteria

1. WHEN the score reaches a multiple of 100 for the first time at that threshold, THE Milestone_System SHALL change the Game_Canvas background to the next color tone in a predefined ordered set of at least 5 distinct color tones
2. WHEN the score reaches a multiple of 100 for the first time at that threshold, THE Milestone_System SHALL play the celebration sound effect
3. WHEN the score reaches a multiple of 100 for the first time at that threshold, THE Milestone_System SHALL transition Ghosty's appearance to the Character_Variant that corresponds to the new background tone
4. WHEN the color cycle has exhausted all tones in the predefined set, THE Milestone_System SHALL wrap back to the first tone in the set and continue cycling both background colors and Character_Variants
5. WHEN the game transitions to the active gameplay state after a restart, THE Milestone_System SHALL reset the Game_Canvas background to the initial light blue color, reset Ghosty to the default Character_Variant, and reset the cycle position to the beginning

### Requirement 8: Game Over State

**User Story:** As a player, I want to see my final score and be able to restart after a game over, so that I can try again.

#### Acceptance Criteria

1. WHEN the game transitions to the game over state, THE Game_Engine SHALL play the game over sound from `assets/game_over.wav`
2. WHEN the game transitions to the game over state, THE Game_Engine SHALL stop Pipe scrolling, Ghosty physics updates, and background music playback
3. WHILE the game is in the game over state, THE Game_Engine SHALL display a "Game Over" text label and the player's final score on the Game_Canvas
4. WHILE the game is in the game over state, THE Game_Engine SHALL display a visible restart prompt (e.g., "Press any key to restart")
5. WHILE the game is in the game over state, WHEN the player presses a key or clicks/taps at least 500 milliseconds after entering the game over state, THE Game_Engine SHALL reset the score to zero, reposition Ghosty to the default starting position, clear all Pipes, reset Pipe speed to base speed, and transition to the active gameplay state
6. IF the player presses a key or clicks/taps within 500 milliseconds of entering the game over state, THEN THE Game_Engine SHALL ignore the input and remain in the game over state

### Requirement 9: Pause Functionality

**User Story:** As a player, I want to pause and unpause the game during gameplay, so that I can take breaks without losing my progress.

#### Acceptance Criteria

1. WHEN the player presses the Escape key or the P key during the active gameplay state, THE Game_Engine SHALL transition to the Pause_State
2. WHILE the game is in the Pause_State, THE Game_Engine SHALL freeze all physics updates, Pipe scrolling, Cloud scrolling, particle effects, and game timers
3. WHILE the game is in the Pause_State, THE Game_Engine SHALL display a semi-transparent overlay with a "Paused" text label centered on the Game_Canvas
4. WHILE the game is in the Pause_State, THE Game_Engine SHALL continue rendering the frozen game scene behind the pause overlay
5. WHEN the player presses the Escape key or the P key during the Pause_State, THE Game_Engine SHALL transition back to the active gameplay state and resume all physics, scrolling, and timers from their frozen positions
6. WHILE the game is in the Pause_State, THE Game_Engine SHALL pause background music playback and resume it from the same position upon unpausing

### Requirement 10: Audio and Visual Feedback

**User Story:** As a player, I want rich audio and visual feedback during gameplay, so that the experience feels immersive and satisfying.

#### Acceptance Criteria

1. WHEN the game transitions to the active gameplay state, THE Game_Engine SHALL begin playing looping retro-style background music at a reduced volume level (no greater than 30% of maximum volume) that does not overpower sound effects
2. WHEN the player triggers a jump action, THE Game_Engine SHALL play the flap sound effect from `assets/jump.wav` immediately without interrupting background music
3. WHEN the score increments, THE Game_Engine SHALL play a short scoring sound effect distinct from the jump and game over sounds
4. WHEN a collision is detected, THE Game_Engine SHALL play the game over sound from `assets/game_over.wav`
5. WHILE the game is in the active gameplay state, THE Game_Engine SHALL emit Particle_Trail elements behind Ghosty at a rate of one particle every 3 frames, where each particle fades from 80% opacity to 0% opacity over 400 milliseconds and drifts slightly downward
6. THE Game_Engine SHALL render Particle_Trail elements as small circles (radius between 2 and 4 pixels) with a color matching the current Character_Variant tint
7. WHEN a collision is detected, THE Game_Engine SHALL apply a Screen_Shake effect by offsetting the Game_Canvas rendering origin by a random value within the amplitude range for the specified duration, decaying linearly to zero offset

### Requirement 11: Visual Rendering

**User Story:** As a player, I want the game to have a retro hand-drawn visual style, so that the experience feels charming and nostalgic.

#### Acceptance Criteria

1. THE Game_Engine SHALL render Ghosty using the sprite image from `assets/ghosty.png` scaled to fit within a bounding box no larger than 40x40 pixels while preserving the original aspect ratio
2. THE Game_Engine SHALL render Pipe segments in green with darker green Pipe_Caps at the gap-facing ends, where each Pipe_Cap is visually distinct from the Pipe body by being a darker shade and extends outward from the Pipe segment toward the gap
3. THE Game_Engine SHALL render the Ground_Bar as a dark gray/navy horizontal bar spanning the full width of the Game_Canvas, positioned at the bottom edge with a fixed height between 20 and 40 pixels
4. THE Game_Engine SHALL render Cloud elements as semi-transparent rounded rectangles positioned at varying heights within the upper two-thirds of the Game_Canvas, behind all gameplay elements (Ghosty, Pipes, Ground_Bar)
5. THE Game_Engine SHALL render the background with a light blue fill color overlaid with a visible irregular line or noise pattern to produce a hand-drawn texture effect
6. THE Game_Engine SHALL render visual elements in the following layer order from back to front: background, background Cloud_Layer elements, midground Cloud_Layer elements, Pipe segments with Pipe_Caps, foreground Cloud_Layer elements, Particle_Trail elements, Ghosty, Ground_Bar, Score_Indicator elements, Score_Display

### Requirement 12: Game Loop Performance

**User Story:** As a player, I want the game to run smoothly in my browser, so that the gameplay feels responsive and enjoyable.

#### Acceptance Criteria

1. THE Game_Engine SHALL schedule frame updates using requestAnimationFrame and maintain a frame rate of at least 30 frames per second on supported browsers under normal operating conditions
2. THE Game_Engine SHALL use delta-time calculations to ensure game object movement and physics remain proportional to elapsed time regardless of actual frame rate variations between 30 and 144 frames per second
3. IF the calculated delta-time between frames exceeds 250 milliseconds (e.g., due to browser tab being backgrounded), THEN THE Game_Engine SHALL cap the delta-time value to 250 milliseconds to prevent game state corruption
4. THE Game_Engine SHALL run without requiring any server-side components or build tools beyond a static file server

### Requirement 13: Parallax Cloud System

**User Story:** As a player, I want clouds to move at different speeds and appear at different depths, so that the game world feels layered and immersive.

#### Acceptance Criteria

1. THE Game_Engine SHALL assign each Cloud element to one of three Cloud_Layers: foreground, midground, or background
2. THE Game_Engine SHALL render foreground Cloud_Layer elements with a larger size (width between 80 and 120 pixels), higher opacity (between 0.6 and 0.8), and a horizontal scroll speed of 1.5 pixels per frame (normalized via delta-time)
3. THE Game_Engine SHALL render midground Cloud_Layer elements with a medium size (width between 50 and 80 pixels), medium opacity (between 0.4 and 0.6), and a horizontal scroll speed of 1.0 pixel per frame (normalized via delta-time)
4. THE Game_Engine SHALL render background Cloud_Layer elements with a smaller size (width between 30 and 50 pixels), lower opacity (between 0.2 and 0.4), and a horizontal scroll speed of 0.5 pixels per frame (normalized via delta-time)
5. WHEN a Cloud element scrolls completely off the left edge of the Game_Canvas, THE Game_Engine SHALL reposition that Cloud element to the right edge of the Game_Canvas at a new randomized vertical height within the upper two-thirds of the playable area
6. WHILE the game is in the start state or the active gameplay state, THE Game_Engine SHALL continuously scroll all Cloud elements from right to left at their respective Cloud_Layer speeds
7. THE Game_Engine SHALL maintain a minimum of 2 Cloud elements per Cloud_Layer visible on the Game_Canvas at any time

### Requirement 14: Character Variant System

**User Story:** As a player, I want Ghosty's appearance to change at each milestone, so that the character feels dynamic and connected to the evolving game world.

#### Acceptance Criteria

1. THE Game_Engine SHALL define a set of at least 5 distinct Character_Variants, each corresponding to one of the predefined milestone background color tones
2. WHEN the Milestone_System triggers a background color change, THE Game_Engine SHALL apply a visual transition to Ghosty from the current Character_Variant to the next Character_Variant over a duration of 500 milliseconds
3. THE Game_Engine SHALL render each Character_Variant using a color tint or overlay applied to the base Ghosty sprite that complements the corresponding milestone background tone
4. WHILE a Character_Variant transition is in progress, THE Game_Engine SHALL interpolate the visual appearance between the outgoing and incoming Character_Variants using linear blending based on elapsed transition time
5. WHEN the Character_Variant cycle has exhausted all variants in the predefined set, THE Game_Engine SHALL wrap back to the first Character_Variant and continue cycling
6. WHEN the game transitions to the active gameplay state after a restart, THE Game_Engine SHALL immediately reset Ghosty to the default Character_Variant without a transition animation
