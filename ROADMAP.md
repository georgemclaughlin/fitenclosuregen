# Roadmap

The editor now supports four-post PCB patterns, external lid screws with optional insert pockets and head recesses, a collapsible workspace, movement and rotation handles, face editing with adjustable snapping and rectangular fits to imported solids, a print preview, bed footprint checks, part overlap and local thickness checks, cutout and seam warnings, and named 3MF objects. The next priorities are physical fit and mounting.

## Recommended next milestone

Print a small test enclosure and check the seam, snap engagement, insert fit, head recess, and component clearance. Record the printer, material, slicer settings, and measured gaps. Use those observations when choosing tolerances for PCB mounts.

## Product features

1. Mounting and retention
   - Independently placed posts for irregular hole patterns and adjustable seating planes for underside components.
   - Add tapered insert profiles and assembly-specific hardware presets after test prints.
   - Retention clips and simple component straps.

2. Direct viewport editing
   - Extend the two-point ruler with face-to-face distances and saved dimensions.
   - Add individual part offsets to the exploded view for intricate assemblies.
   - Add zoom and pan for closely spaced openings on small screens.
   - Optionally keep an opening linked to a connector when its part moves.
   - Support rounded rectangular and irregular connector profiles.

3. Manufacturability checks
   - Refine imported-solid overlap checks with mesh intersections for closed models.
   - Extend local thickness checks to rounded corners, automatic flush reliefs, and adjacent faces.
   - Check insertion paths for trapped components.
   - Extend the bed check to build height, brims, and excluded areas.

4. Richer export
   - Include a compact dimensions and print-orientation report.

## Maintainability

1. Split `src/cad/worker.ts` by responsibility: item cavities, flush relief, connection routing, shell booleans, and result conversion.
2. Split `src/ui/Sidebar.tsx` into section and editor components with shared form primitives.
3. Move connection routing shared by the worker and viewer into one tested module so the preview cannot diverge from the carved corridor.
4. Move inline style constants toward component-scoped CSS and establish a small set of spacing, color, and control tokens.
5. Add focused tests for project serialization, history coalescing, numeric validation, and route parity as those features land.
6. Plan the coordinated React Three Fiber/Drei/Three.js major upgrade; this will also remove Drei 9's deprecated `three-mesh-bvh` transitive version.

## UI and accessibility polish

1. Add linked limits for shell settings that depend on part dimensions.
2. Improve keyboard navigation between the viewer, item editors, and export panel.
3. Improve keyboard operation and visible focus states for item, cutout, connection, and numeric controls.
4. Extend inline validation to geometry constraints that depend on multiple settings.
5. Add a draggable divider for fine control of viewer and editor space.
