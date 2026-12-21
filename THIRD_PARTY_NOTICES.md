
## React Bits — Lattice Loader, Logo Loop, Branched Menu, Warm Tooltip, Glide Select, Rubber Segment, Animated List, Star Border, Magic Bento, Activity Ribbon, Context Meter, Pattern Waves, Counter, Spotlight Card, Status Mark, Squish Switch, Hold Button, Fuse Button, Swipe Toast, Jelly Radio, Spring Check, Scrub Field and Trim Range

Sources:
- https://reactbits.dev/micro/lattice-loader
- https://reactbits.dev/animations/logo-loop
- https://reactbits.dev/micro/branched-menu
- https://reactbits.dev/micro/warm-tooltip (WarmTooltip-TS-TW, archived in docs/reference/reactbits/). Adapted group timing, portal placement and keyboard activation for the staff sidebar.
- https://reactbits.dev/micro/glide-select (GlideSelect-TS-CSS, https://reactbits.dev/r/GlideSelect-TS-CSS.json)
- https://reactbits.dev/c/micro/rubber-segment
- https://reactbits.dev/c/components/animated-list
- https://reactbits.dev/backgrounds/pattern-waves
- https://reactbits.dev/components/counter
- https://reactbits.dev/components/spotlight-card
- https://reactbits.dev/micro/status-mark
- https://reactbits.dev/micro/squish-switch
- https://reactbits.dev/micro/hold-button
- https://reactbits.dev/micro/fuse-button
- https://reactbits.dev/micro/swipe-toast
- https://reactbits.dev/micro/jelly-radio
- https://reactbits.dev/micro/spring-check
- https://reactbits.dev/micro/scrub-field
- https://reactbits.dev/micro/trim-range (TrimRange-TS-TW, archived in docs/reference/reactbits/). Adapted the draggable span, handles and ruler for calendar days and daily revenue in the Overview charts prototype. Removed playback and audio controls, added local SVG grips, English and Kiswahili labels, keyboard support and reduced-motion fades.

Pattern Waves uses the silk surface and dot shading from the saved React Bits source. The admin adaptation draws points in a single WebGL pass and limits animation for power use and motion preferences.

The admin kit (src/components/admin/kit) adapts Counter, Spotlight Card, Status Mark and Squish Switch from the saved React Bits sources: Counter rolls tabular digit strips with CSS and never measures layout; the Spotlight Card edge light (used by StatTile) tracks the pointer on the card only and is off on touch and with reduced motion; Status Mark's states are drawn with CSS; Squish Switch keeps its spring thumb inside an accessible role="switch" button with disabled and pending states.

Hold Button, Fuse Button and Swipe Toast are adapted for Jojo Usafi's staff admin with local icons, localized labels, keyboard and touch input, pausable countdowns, asynchronous confirmation states and reduced-motion support.

Jelly Radio and Spring Check use native form inputs, local icons and reduced-motion fades. Scrub Field uses a typeable quantity input, accessible step buttons and a mouse or pen grip that leaves touch scrolling alone.

Adapted for compact action indicators, localization, reduced motion, and optional timers. Logo Loop uses storefront navigation. Branched Menu is adapted to route-aware Next.js links, permission-filtered sections, keyboard access, and the existing icon set.

Star Border uses a CSS perimeter path for its star and glow, paused outside the viewport. Glide Select adds viewport placement, native form validation, long-list scrolling and loading feedback. Rubber Segment supports touch scrolling and keyboard activation. Animated List adapts the spring curve, viewport reveal, edge fades and arrow-key selection to native lists and tables. Staff rows scale from 70% with a capped stagger, use native links or disclosures for opening, and fade only with reduced motion. Motion handles keyed exits and reordering.

MIT + Commons Clause License Condition v1.0

Copyright (c) 2026 David Haz

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, and distribute the Software **as part of an application, website, or product**, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

## Commons Clause Restriction

You may use this Software, including for any commercial purpose, **so long as you do not sell, sublicense, or redistribute the components themselves-whether alone, in a bundle, or as a ported version.**

The same restriction covers the React Bits tools (Background Studio, Texture Lab, Shape Magic, Center Stage, Sound Lab and any tools added later) and the sounds in the sound library. **You may not sell, sublicense, or redistribute the tools or the sounds themselves, or offer the tools or a substantially similar copy of them as a hosted service-whether alone, in a bundle, or as a ported version.**

What you make with the tools is yours to use. You can use exported code, images, videos, and audio files in any personal or commercial application, website, or product, including paid ones. **You may not sell or redistribute the exports on their own, either individually or as the product itself, such as a sound, texture, background, or template pack.**

## No Warranty

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.

## Hugeicons for the staff admin

- @hugeicons/core-free-icons 4.5.0 (https://www.npmjs.com/package/@hugeicons/core-free-icons/v/4.5.0)
- @hugeicons/react 1.1.11 (https://www.npmjs.com/package/@hugeicons/react/v/1.1.11)

MIT License

Copyright (c) 2025 Hugeicons

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
