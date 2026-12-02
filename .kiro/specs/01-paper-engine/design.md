# Design: paper engine

`locate(scrollY)` maps the document scroll position to `{i, p}` using section heights (`len * vh`,
scaled ×1.15 on phones).

`SceneView` builds each spread from `scenes.js`: nested `.piece` elements (`preserve-3d`) with a
front face (art cropped to its manifest content box), an optional back face (`rotateY(180deg)`), a
shade copy for light falloff, a blurred silhouette cast shadow lying flat on the receiving plane,
a contact shadow at the hinge line, SVG threads drawn with dash offsets, and knock dents.

`apply(node, s, k)` composes `translate3d * rotateX * rotateY * rotateZ * scale`. The collapse
factor `k` scales every authored value toward the flat rest state, so any spread folds completely
flat when it's not the current one.

Standing pieces are scaled by STAND = 0.82 so they lean slightly back toward a camera looking down
at 42 degrees — the angle used in the concept mockups.

Page turns rotate the outgoing scene root about the gutter; its verso shows the next left page.
Prose is a 2D layer over the left leaf, swapped once the leaf lands.

Spread 07 is the transition out of the book: a passing paper sheet hides the swap into a
viewport-aligned CSS 3D room built from the spread 06 walls and roof.
