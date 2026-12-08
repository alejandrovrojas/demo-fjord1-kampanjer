# Media migration plan: Cloudinary → Sanity Media Library (+ Mux for video)

## Status today (POC)

- Images are **not** copied. Each `figure` stores `legacyUrl`: the original Cloudinary asset with its editorial crop (`c_crop,…`) kept and the delivery transforms removed.
- The Next.js image loader (`apps/web/src/lib/image-loader.ts`) adds width, quality and format at request time. It puts the crop **before** the resize, so the crop box still lands where the editor set it.
- `sanity-plugin-cloudinary` is deliberately **not** used. It is outdated, and it would keep Cloudinary as a permanent dependency.

| What | Count (from crawl) |
|---|---|
| Unique images referenced in content | 568 |
| Image placements without alt text | 524 (UU cleanup, see estimate) |
| Downloadable files (`/content/download/…`, PDFs, reports, timetables) | 121 |
| YouTube videos | 2 (stay on YouTube) |

## Target

- **Images and files → Sanity Media Library.** It is org-level, so assets can be shared across datasets. It supports aspects (metadata), versions and usage tracking.
- **Video → Mux** via `sanity-plugin-mux-input` (already installed in the Studio). The `videoBlock` has `provider: youtube | mux`. Existing YouTube embeds stay; new uploaded video goes to Mux.

## Steps

1. **Inventory.** Build the full list of Cloudinary public IDs.
   - Take `legacyUrl` from every `figure` in the dataset (GROQ: `*[defined(legacyUrl)]`, walking nested figures).
   - If Fjord1 gives us Admin API access, also run the Cloudinary Admin API `resources` listing. That catches unused assets and folder structure, and lets us decide what to archive instead of migrating.
2. **Define Media Library aspects** before uploading:
   - `alt` (localized)
   - `credit`
   - `folder` (the old Cloudinary folder, e.g. `IKON`, `Portrett administrasjon sept.25`)
   - `rightsExpire`
   - `source = cloudinary`
3. **Bulk upload.** A script uploads the **original** asset for each ID (no `c_crop`) with its aspects.
   - It keeps a mapping `publicId → mediaLibraryAssetId` in `data/media-map.json`, so the job can be resumed and re-run.
   - Deduplicate on public ID. Many pages reuse the same image with different crops.
4. **Rewrite references** with a `sanity migration` script (`defineMigration`). For each `figure` with a `legacyUrl`:
   - set `asset` to the uploaded asset reference
   - convert `c_crop,w,h,x,y` into Sanity `crop` (fractions of the original size) plus a centred `hotspot`
   - keep `alt`/`caption`, and unset `legacyUrl`
   - Dry-run first, then run.
5. **Files.** Download `/content/download/<id>/<id>` links, which need the old site to still be live. Upload them to the Media Library as files, then rewrite:
   - `link.legacyFileUrl`
   - `downloadsBlock.files[].legacyUrl`
   - `route.timetables[].legacyUrl`
6. **Verify.**
   - GROQ `count(*[defined(legacyUrl) && _type == "figure"])` should be 0.
   - Run a visual diff of the top 50 pages.
   - Check the 404 log for `res.cloudinary.com` requests.
7. **Decommission.** Remove `res.cloudinary.com` handling from the image loader and cancel Cloudinary after a grace period (keep it read-only for ~1 month).

## Risks

- **Rights and credit:** Cloudinary has no structured credit metadata today. Photographer credit must be added manually for images that need it.
- **Crop fidelity:** Cloudinary `c_crop` in pixels only converts exactly to Sanity `crop` when the original dimensions are known. Read them from the upload response.
- **Download links:** the files must be exported *before* the old eZ site is switched off.
