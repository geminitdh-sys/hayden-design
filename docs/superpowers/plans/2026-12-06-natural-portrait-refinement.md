# Natural male particle portrait refinement

The supplied reference supersedes the featureless sculpture: visible human facial anatomy, loose swept hair, a crew-neck shirt, white portrait particles and green eye/visor accents. Hayden identity and all portfolio sections remain.

## Implementation

- Adapt Lee Perry-Smith's CC BY 3.0 head scan; retain the nose, lips, ears and neck. Author small almond eye apertures and curved eye surfaces, plus a crew-neck shirt.
- Generate 18,000 separate hair particles along asymmetric waved strands. Keep 1,600 scalp particles as a dark base, and reserve 30,000 skin samples for the face.
- Keep the total at 66,000: 37,040 skin, 19,600 hair/scalp, 1,060 visor frame, 900 lens, 7,000 shirt, 400 iris.
- Only part IDs 3, 4 and 6 use green. The rest use neutral white. An invisible inset depth mesh removes rear-surface interference without rendering a solid model.
- Keep streamed byte progress, ring assembly, pointer lighting, restrained head movement, pause/reduced motion, offscreen suspension, disposal, and bilingual copy.
- Include the original license and a bilingual public attribution page linked from the footer.

## Verification

Run `npm run lint` and `npm run build`. Check model topology, finite point attributes, exact budgets, desktop/mobile composition, reduced-motion and pause behavior, browser console, and retained project routes. Current preview is local; this revision is not a production deployment.
