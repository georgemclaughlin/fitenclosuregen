# DropFit Studio

Browser-based enclosure generator for fitting imported parts or simple primitives inside a printable two-part shell.

It is built around a Vite/React UI, a `three.js` preview, and a worker-backed CSG pipeline using `manifold-3d`. The current workflow is aimed at quick fit checks: import a board or part, arrange it, generate a base/lid shell, and export STL or 3MF files.

## What It Does

- Imports `STL`, `OBJ`, `3MF`, and `STEP` / `STP` models.
- Auto-orients imported geometry to a Z-up workspace.
- Adds simple primitives directly in the UI:
  box, cylinder, and battery presets.
- Generates a split enclosure with:
  wall, floor, clearance, fillet, lid fraction, lip, and optional snap-fit controls.
- Supports manual arrangement tools:
  move, rotate, stack relative to other items, flip imports, and flush selected items to `±X` / `±Y` walls.
- Supports editable face cutouts and STL export for:
  base, lid, or a combined print layout.
- Supports rectangular or independent PCB standoffs on a flat box or imported board.
- Saves portable `.dropfit` projects with imported mesh data embedded.
- Autosaves the active project in the browser and restores it after reload.
- Supports undo and redo for project edits, including coalesced numeric changes.

## Setup

```bash
npm ci
npm run dev
```

Use Node.js 20.19+ or 22.12+.

Open `http://localhost:5173/fitenclosuregen/`. Choose **Try a sample** to start with a 48 × 28 × 12 mm sensor module, or use **Open** to resume a saved project.

The `predev` and `prebuild` hooks copy the `occt-import-js` assets into `public/occt`, which is required for STEP import.

## Scripts

```bash
npm run dev
npm run build
npm test
npx playwright install chromium
npm run e2e
```

## Workflow

1. Add a part with `+ Import…` or create a primitive.
2. In **Assembly**, select a part and drag a colored axis or plane to move it. Choose **Rotate** to drag a ring. **Done** clears the selection and **Fit view** recenters the camera.
3. Adjust **Case** and **Lid** settings. Enable lid screws if needed.
4. Choose **Cutout**, then **Rectangle** or **Circle**. Click a flat outer face to place the opening. The sidebar opens at the new cutout for precise edits.
5. Save a reusable `.dropfit` project when needed.
6. Choose **Print layout** and then **Export ↓**. Check the dimensions and adjust the bed width and depth. Try **Across X** or **Along Y** to fit both pieces.
7. Download a 3MF with named Base and Lid objects, a combined STL, or individual STL files. The 3MF title comes from the project name. Keep the editable `.dropfit` file for future changes.

## Editing in the viewport

- Use **Snap** to set movement and rotation increments for this session. Movement defaults to 0.5 mm and is shared with the cutout editor. Rotation defaults to 15° about the part’s bounding-box center. Boards with standoffs rotate around Z to keep the posts vertical. Use the sidebar to edit exact positions.
- Each completed drag creates one undo step and releases any wall flush on that part. Escape cancels an active drag or cutout placement. Drag outside the handles to orbit.

## Inspecting the assembly

- Click a component to adjust its **Opacity** between 10% and 100%. Transparent parts remain selectable. If one part covers another, select the front part and switch to the hidden part with the **Selected part** menu.
- Choose **Exploded** to lift the components together above the base and the lid above them. Use **Spacing** to adjust both gaps. The camera follows the stack as it opens. Return to **Assembly** for movement, rotation, cutouts, and wire routes.
- Choose **Measure** in Assembly, Base only, or Print layout. Click two mesh surfaces to see the straight-line distance and signed X, Y, and Z changes in millimeters. Drag to orbit between picks. In Assembly, **Parts only** switches from the enclosure to the components and resets the measurement.
- **Snap to vertex** picks the nearest corner of the triangle under the pointer. Results follow the displayed mesh, including tessellation on curved surfaces. Print layout measurements follow the arranged print coordinates. Click again to start a new measurement, or press Escape to finish.

- In **Assembly**, use **Section** to clip the case and components along X, Y or Z. Adjust **Position** or choose **Reverse** to inspect the other side. The section is an open slice. Orbit toward the open side to see inside. The slice leaves exported meshes unchanged.
- After measuring in Assembly, enter a name and choose **Save dimension**. Expand **Saved dimensions** to show a dimension on the model or remove it. Each list belongs to its source, shell or **Parts only**. Saved points use fixed assembly coordinates. Recheck them after moving or resizing parts.

The project and local autosave retain saved dimensions. Opacity, exploded spacing, section views, and unsaved measurements are temporary.

## Editing openings

1. Place an opening or choose **Edit face** under **Cutouts**. The camera looks straight at the wall, lid or floor. The amber band on side walls marks the height of the lid joint.
2. Drag the center to move the opening. Drag the arrows to adjust width, height or diameter around the center. For keyboard control, focus a handle and press the corresponding arrow keys. Hold Shift to move ten steps. Escape cancels a drag.
3. Check the live dimensions and center coordinates, or enter exact values in the sidebar. Choose **Done** to return to the assembly.

### Rounded corners and vents

Set **Radius** on a rectangle for rounded corners. A radius equal to half the shorter side makes a slot with semicircular ends. Larger values are capped at that size. Use zero for square corners.

In **Edit face**, select **Vents** to preview a grid centered on the current opening. Set rows, columns and the clear gap between adjacent openings. The pattern can contain 2–64 openings and must fit on the face. **Create vents** replaces the source with individual editable openings. One undo restores the original. For a linked opening, unlink it first.

### Fitting an imported connector

Choose **Fit part** and select an imported solid. The list starts with the solid nearest the face. Blue shows its projected bounds and the dashed white outline shows the proposed opening. Set the clearance per side (initially 0.3 mm). **Fit rectangle** replaces the selected opening, including a circle, with this rectangle in one undo step.

The fit uses the entire selected solid. If a connector and board form one solid, size the opening manually. Check the displayed depth and verify that the plug can reach the connector.

Enable **Follow connector on this face** before fitting to track the projected size and position as the part moves, rotates or the enclosure changes. The link stays on the chosen face. Adjust **Gap** to change clearance. **Unlink connector** keeps the current rectangle for manual edits. Removing the source part also detaches its openings. Without a link, repeat the fit after moving the part.

### Face coordinates

- Cutouts use the nominal body’s face coordinates. U and V run along Y and Z on X walls, X and Z on Y walls, and X and Y on the lid and floor. Coordinates start at the minimum of each axis. The first opening shrinks near an edge to stay within those bounds. Use **Cutouts** to change position and size.
- The cutout picker shows both enclosure halves while placing an opening. It ignores curved edges and internal faces. Check the opening in your slicer, especially where other features or solid supports sit behind a wall.

## Lid screws

Under **Lid**, enable **Lid screws** to add four external bosses. Choose the ±X or ±Y walls to keep openings accessible. The assembled dimensions and print layout include the bosses. The default 9 mm bosses add 7.8 mm on each selected side.

The cross-section shows a single boss with the lid above the base. The dotted line marks the screw axis. Set **Boss Ø** and the through-hole diameter **Lid Ø** for your hardware.

- The default base has an unthreaded pilot hole. Set its diameter and depth from the seam.
- **Heat-set insert pockets** replaces each pilot with a straight cylindrical pocket. Enter the hole diameter and depth from the insert manufacturer’s drawing. The initial 4.2 × 5 mm values are examples. Turning inserts off restores the pilot settings.
- **Recess screw heads** adds a flat-bottomed counterbore from the lid exterior. **Head Ø** includes clearance and **Recess** sets its depth. Initial dimensions are 6 × 2 mm. The screw still passes through the smaller lid hole.

Leave at least 0.8 mm below the base hole and under the head recess. The generator also checks the boss diameter against the widest bore. Verify screw length, thread engagement, and head clearance on a test print. Check both the base and lid in your slicer, especially the bridging above a recessed head when printing the lid upside down.

## Design checks

When a count appears on **Export**, click it to review warnings alongside the print dimensions. Choose **Show in 3D** to return to the assembly and highlight the affected features in red. Use **Edit part**, **Edit opening**, or **Edit settings** to jump to the relevant editor. **Done** and Escape clear the highlight.

The highlight identifies the affected parts or features. It does not calculate an exact interference volume. Warnings are advisory. Geometry errors such as a pocket through the floor prevent export until corrected.

- Parts are checked for overlapping volume in their assembled positions. Surface contact is allowed. Boxes and cylinders use their generated solids. For imports, each connected solid is approximated by its rotated bounding box, so a concavity or hollow space can trigger a false positive.
- The editor flags material thinner than 1.2 mm at the floor, above the lid joint, around post holes, under screw holes and recesses, and on screw head seating ledges. This is a review threshold based on three 0.4 mm lines. Choose dimensions for your printer, material, and load.
- Manual openings are checked for overlap with snap tabs, proximity to straight face edges, and gaps between rectangles and circles on the same face. An opening crossing the joint height also gets a seam warning.

These checks cover specific features. Inspect fillets, openings meeting across corners, automatic flush reliefs, and the path for inserting components separately.

## PCB mounting

1. Start with **Try a sample** or select a flat board. Enable **PCB standoffs** in the item editor and choose **Base only** above the viewer. The panel toggle beside **Export** hides the controls for a larger view.
2. Set **Pitch X** and **Pitch Y** to the center-to-center spacing of your four holes in the part’s local axes. Adjust **Offset X** and **Offset Y** to move the pattern relative to the center of the part’s bounding box. The diagram shows the local top view before rotation.
3. Set **Min lift** to the minimum gap below the board. All posts extend from the shared inside floor to the model’s lowest point. A lower component or extra clearance can make them taller. Check for protruding components on the underside of imported boards.
4. Enter the post and hole diameters in millimeters. By default the holes stop at the inside floor. **Drill through floor** opens them to the exterior. Save the project to retain the pattern.

The starting pattern is a size-based estimate. DropFit does not detect mounting holes or modify the PCB model. Check the actual hole positions, fastener fit, and print tolerances. Reduce spacing or move the pattern if posts collide with the shell or other features.

For irregular hole layouts, enable **Independent posts** to start from the four current positions. Edit each X and Y relative to the board center, remove unwanted posts or add a post at the center and move it into place. The board accepts 1–32 posts. They share the same height, diameter and bore. Switching back restores the rectangular pattern.

## Printable assembly report

Under **Export**, choose **Download assembly report**. Open the self-contained HTML file in a browser and use Print or Save as PDF. It lists the assembled and bed dimensions, print orientation, hardware and post settings, part placements, resolved openings, saved measurements, and current warnings. Verify hardware fit and screw length separately.

## Before printing

The preview and combined downloads use a 5 mm gap. The lid rotates 180° about X so both cavities face up. Individual STL exports preserve the original XY bounds and place each part on Z = 0.

The bed check compares the combined footprint against a rectangular area, initially 220 × 220 mm. Bed size and layout direction are session settings. Check margins, brims, build height, supports, and actual printer clearances in your slicer. Cutout warnings check rectangular face bounds and overlap with the lid joint’s height. Inspect rounded corners, tabs, and nearby supports in your slicer.

## Supported Inputs

- `STL`
- `OBJ`
- `3MF`
- `STEP` / `STP`

## Notes

- Enclosure sizing is currently driven by transformed AABBs and per-part hulls, not exact B-rep mating.
- Flush placement is currently exposed in the UI for side walls only: `+x`, `-x`, `+y`, `-y`.
- Project autosaves live in the current browser profile. Use a `.dropfit` file to move or back up a project.
- Playwright generates deterministic STL, OBJ, and 3MF fixtures and uses the OCCT package's small STEP fixture.
- The production bundle is currently large because the app ships CAD and viewer dependencies into the browser.

## Roadmap

Deferred product features and maintainability/UI work are tracked in [ROADMAP.md](./ROADMAP.md).
