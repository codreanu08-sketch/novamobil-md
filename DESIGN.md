# NovaMobil — Editorial Design System
## Art direction
Premium European furniture editorial meets Scandinavian restraint. White is true #FFFFFF, not grey. Navy #102E50 gives structure; emerald #087A62 is the primary action and navigation accent. No red UI. Keep real furniture imagery and existing product data.
## Typography and hierarchy
Readable Inter/Manrope for navigation, forms and product commerce. Headings and commerce use Manrope. The navy NM joinery monogram is a single custom vector mark. Strong first-screen hierarchy: furniture, value proposition, clear category link. Never animate prices or checkout fields.
## Components
Shared CSS tokens in app/editorial-system.css. Existing Store preserves category routing, search, filters, products, favorites, cart and checkout. Catalog is a real entry point (/ro/catalog and /ru/catalog); the separate menu remains available. Mobile home borrows the product view’s image-first sequence and rounded controls. HomeCampaign uses motion/react for intentional slide changes. AnimatedLogo uses animejs for decorative initial line reveal, with reduced-motion guard.
## Mobile and accessibility
No horizontal overflow. Inputs >=16px on small screens to avoid Safari zoom. Touch action manipulation, focus-visible, capability-gated hover, reduced motion, safe area for bottom navigation. No disabled pinch zoom. Test 320/360/390/430/768/1024/1440 px and actual iPhone Safari.
## Limitations and verification
Agent SKILL.md documents are available, but upstream helper scripts and references are not all installed. Code changes are manual applications of their principles, not verified automatic skill execution. Build, browser, and real iPhone checks are required before claiming a finished redesign.
