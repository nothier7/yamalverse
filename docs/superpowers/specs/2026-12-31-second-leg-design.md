# Daily games: second leg

Replace the three local prototypes on /games. Narrower offside margins would still test eyesight. More obscure club names would still reward guessing letters. Instead, build one physical skill game, one football deduction puzzle and one risk/reward draft. Keep the site's type and colours; put the action, not a launch screen, above the fold.

1. Dead Ball. Tap to aim a free kick, choose bend and time the strike. Judge the visible shooting lane around a wall, a moving keeper and a moving accuracy needle. Five increasing challenges; one point per goal. Play back the actual path and explain each miss. No post-shot randomness.
2. Missing Five. Rebuild five missing starters in a real Barça or Spain fixture from ten credible options. A submission returns the number right but not their identities. Keep a visible history for deduction. Five attempts; 5 to 1 points for a solve, 0 otherwise. Reveal the XI and match link at full time.
3. Blind Rank. Place five footballers, one at a time, by a 2025/26 big-five league stat. Reveal numbers only after placement. One final swap or stand pat, then one point per correct position. No ties.

## Implementation and checks

Keep the existing UTC reset, hash navigation, daily /15, share, streak and consent boundaries. Remap prototype fragments. Use a new storage version so incompatible moves can't cross games. Practice has its own seeds, no persistence, no daily telemetry, and an instant way back to daily play. Keep the raw archives out of the client. No account, paid feed or background service.

Build independent deterministic rules and test each with many seeds, including reachable shots, lineup and rank integrity. Wire them to one scorecard using bounded integer moves validated on replay. Test day changes, duplicate inputs, completion, sharing and practice isolation. Play the games in a real browser, including narrow screens and reduced motion. Keep the prototype local for feedback.
