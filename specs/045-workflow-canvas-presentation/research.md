# Research — Workflow canvas presentation

- The canvas already projects graph coordinates into map coordinates and measures its workflow node rectangles. Reuse that data for edge anchors and a stable terminal arrow. The existing named relationship list already provides outcome identification and reveal for a clipped destination.
- Use the canvas frame for native toolbar geometry and reserve its layout space. This avoids introducing a second clipping owner over graph actions.
- The move and wiring hit geometry must remain usable independently of the visible mark. Recheck both axes after compact-card dimensions change.
- Canvas creates the actual nodes from graph data. The graph currently has kind and role but no display metadata. Run the independent phases first and confirm the smallest additive display seam against #117 for the final example.
