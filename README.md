![BD Labs — Independent software studio](public/brand/bd-labs-social.png)

# Inside BD Labs

I’m Ben Donaldson. Most of my projects start with a tool I wish I had. I build a small version, use it for a while, and let that experience shape what comes next.

This repository contains the source for the BD Labs website, where I share those projects and experiments. I built the site with Next.js, React, TypeScript, and Tailwind CSS.

## Behind the animation

Scroll from About to Portfolio and **6,608 particles** come together to form the BD monogram. Scroll back and each particle retraces its path.

The [animation](src/app/field.ts) pairs each particle with a point on the [monogram](src/app/monogram-rows.json) by angle, so nearby particles tend to travel together. The [canvas](src/app/lab-field.tsx) uses your scroll position to decide where to draw them. If you prefer reduced motion, the background stays still.

## Get in touch

Curious about a project or have an idea to share? Email me at [labs@bendonaldson.dev](mailto:labs@bendonaldson.dev).

---

© 2026 Ben Donaldson. All rights reserved.
