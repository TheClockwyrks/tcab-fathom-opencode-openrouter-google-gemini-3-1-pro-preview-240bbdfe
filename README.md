# Fathom

Fathom is a bioluminescent deep-sea maze chase for the browser. You are a small glowing forager threading the flooded corridors of a pitch-dark trench, grazing drifting plankton while three very different predators hunt you.

## Setup and Commands

1. **Install dependencies:** `npm install` (or `npm ci`)
2. **Run in development:** `npm run dev`
3. **Produce static build:** `npm run build`
4. **Preview build:** `npm run preview`

## Controls

- **Move:** `Arrow keys` or `W` `A` `S` `D`
- **Sonar pulse:** `Space`
- **Ink:** `Shift`
- **Pause / Menu:** `Esc` or `P`

## Gameplay

The trench is dark, and you only know what your own light has touched or what a sonar pulse has revealed. 

- **Lanternjaw (Amber)**: Hunts by your light. The more you eat, the wider your vision gets, but the farther the Lanternjaw can see you. Its bulb looks exactly like a harmless drifting bonus.
- **Gloamfin (Violet)**: Hunts by sound. Your sonar pulse will give your position away. It outpaces you in straight lines but slows down on corners.
- **Flarefish (Orange)**: Emits periodic flares. If its flare catches you, it chases you.

Clear all the plankton to advance to deeper, harder trenches. Don't forget your ink!
