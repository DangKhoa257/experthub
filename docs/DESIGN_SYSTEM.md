# ExpertHub UI v1.1

The original v0.3 visual reference remains in `references/index.html`. Use self-hosted Inter Variable from Fontsource with Unicode ranges for Vietnamese and Latin text, `font-display: swap`, and Arial as the fallback. Use 400 for body text, 500 for medium emphasis, 600 for control labels, and 700 for headings and the wordmark. Heading line heights leave space for Vietnamese accents. Use type, spacing, and color to establish hierarchy.

Forest green and cream ground the interface. Pink highlights the hero and call to action. Sage, lavender, peach, teal, and lime distinguish category cards, step cards, and benefit icons. The dark green benefits band uses individual icons, concise titles, and short descriptions. Expert illustrations from the reference represent fictional people. Additional catalog fixtures use initials.

The brand joins two geometric figures. A tie identifies the experienced professional. The shoulders and central negative space suggest an H. The forest mark uses `#205E4B` with cream figures and a pink tie accent. The [horizontal SVG](../public/brand/expert-hub-wordmark.svg) uses outlined Inter lettering. The [icon](../public/brand/expert-hub-icon.svg) and [monochrome version](../public/brand/expert-hub-mono.svg) support small and single-color uses. The navigation lockup uses a 32 px icon and 22 px wordmark on mobile. Browser and iOS icons are declared in app metadata.

The shared footer has four desktop columns for the brand, customer support, About ExpertHub, and contact. The layout uses two columns on tablets and stacks the brand and contact sections across both columns on phones. Help, rescheduling, About, terms, and privacy open keyboard-accessible dialogs. Facebook, GitHub, LinkedIn and Instagram are labeled links that open in a new tab with `noopener noreferrer`. The approved support email remains available.

The catalog, profile, checkout and dashboards share the typography, colors, rounded surfaces, navigation, and footer. Catalog filters remain URL backed. Service prices, checkout, receipts and appointments retain their demo context. The keyboard skip link is visible on focus and screen-reader labels describe navigation and dialog controls.

Validate 360, 768, 1024, and 1440 CSS-pixel layouts, horizontal overflow, Vietnamese accents, burger-menu navigation, keyboard focus, and reduced motion.

Use 160 ms for hover and press, 240 ms for card transitions, and 320 ms for entrances. Hero cards float once, and scroll reveals use CSS view timelines when supported. The mobile menu, footer dialog, and expanded edit forms keep native semantics. Reduced motion disables movement and smooth scrolling. Profile links prefetch the fallback in view, request full route data on hover or keyboard focus, and show inline pending feedback while the route skeleton displays a top progress indicator.
