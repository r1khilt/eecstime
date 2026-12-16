# UC Berkeley Units 1–3 standard triple

The room at `/dorms/unit-triple` represents one plausible standard triple.
[Berkeley Housing's description and plans](https://housing.berkeley.edu/explore-housing-options/residence-halls/units-1-2-and-3-residence-halls/)
show a loft with two desks underneath, an opposite bunk, a window desk and
two built-in closets. Individual rooms, furniture and window views vary.

## Reference and scale

- The [Unit 1 photo](https://housing.berkeley.edu/wp-content/uploads/unit1triple-750x500-1-700x500.jpg)
  informed the window proportions, steel bracing, curtains, ceiling and beds.
  See also the [Unit 2 furniture](https://housing.berkeley.edu/wp-content/uploads/20230222_VirtualTourDay2_bhs_056-750px-700x500.jpg)
  and [window and desk](https://housing.berkeley.edu/wp-content/uploads/20230222_VirtualTourDay2_bhs_061-750px-700x500.jpg)
  photos. These are visual references only.
- The existing 4.19 × 4.01 m footprint (13′9″ × 13′2″) is based on the
  [2019 Berkeley room information sheet, p. 3](https://b3h2.scene7.com/is/content/BedBathandBeyond/PDF/college%20info%20pages/College-90/UniversityofCalifornia%E2%80%93Berkeley_CA_Feb_19.pdf#page=3).
  This is an approximation across the Units. Ceiling height, frame lengths,
  sash positions, hardware, steel sections and room clearances are modeled
  estimates. Use actual measurements to check whether an item will fit.
- [Berkeley's furnishing list](https://housing.berkeley.edu/resident-resources/furnishings-in-my-room/)
  informs the inventory. Each resident has a Twin XL, a desk, a task chair
  and a drawer chest. The model retains this project's MicroChill at the
  loft foot. Where the standard plan shows a dresser there, this room puts
  one chest in each closet bay and the third at the bunk foot.
- For the view through the glass, `berkeley.webp` is a crop of
  [Firstcultural's photograph from Sather Tower](https://commons.wikimedia.org/wiki/File:UC-Berkeley-014-wurster-hall-dorms-hearst-gym.jpg)
  (CC0). The view, night treatment, hall across the threshold and student
  decorations are illustrative.
- The wood color and pore maps in `unit-triple/finishes/` use a resized and
  color-adjusted [Oak Veneer 01 by Jenelle van Heerden](https://polyhaven.com/a/oak_veneer_01)
  (CC0). Carpet, cork, paint and vinyl use generated repeating tiles. The
  viewer loads its room assets locally.

## Layout

`unit-triple/spec.js` defines dimensions and placements in meters. The origin
is at floor level where the entry and loft walls meet. +x points toward the
window, +z toward the bunk and +y upward. The room is centered for rendering.

| Area | Modeled geometry |
| --- | --- |
| Entry at x = 0 | The leaf opens inward to 84° to clear the partition and mirror. Two open 1.37 m bays run from the hinge jamb to the opposite wall. Each has a rod, shelf and overhead storage. |
| Loft at z = 0 | The 2.22 m frame leaves 2.10 m between the posts. Two 41-inch desks fit with 8.6 mm left at each end. Seats face the knee spaces beside the drawer banks. |
| Bunk at z = 4.01 | Both pillows are at the window end. The ladder leans into the aisle near the foot. The loft uses the rungs on its end frame. |
| Window at x = 4.19 | A 3.61 m opening extends from the 0.78 m sill to the 2.42 m head. Full-height sliding sashes sit between fixed sidelights. Blue curtains gather inside the jambs. The desk clears the heater by 40 mm. |
| Overhead | Five concrete ribs run toward the window header beneath the 2.72 m slab. A flush light, smoke detector and sprinklers sit between ribs. |

## Implementation and checks

`main.js` mounts and disposes the room, lights, planner and controls.
Builders receive `{ THREE, mats, spec, H }` and return groups in local coordinates.
Keep moving parts and the `furnishedOnly` and `moveinOnly` groups separate when
batching meshes. The MicroChill uses the shared builder in `../modules/` relative
to `unit-triple/`. The double uses the shared door, material and desk factories
with its own palette, window and desk variants.

`modules/glazing.js` computes the steel projection for both window rays and
sun shadows. `lighting.js` controls daylight and the ceiling light.
`contact-light.js` shades nearby surfaces and tracks the beds and desks as
they move. `fit.js` gives the planner separate bounds for the frame ends,
decks, ladder, drawer banks and chair backs. The bounds leave room under
the loft and desktops. Walk mode lets the viewer move through furnishings.

From the repository root run `npm run test -w frontend`. The triple's layout,
model and fit tests cover clearances, the door swing, curtains, furniture
visibility and planner bounds. In the viewer, use keys **1–8** for the door,
window, beds, desks, closets, fridge, loft corner and plan. Check the plan
in portrait orientation and switch back to Walk. Move a chair, reload its
layout link, and reset it. Check the door, lamp, shade slider and furnished
and move-in settings in both daylight and night views.
