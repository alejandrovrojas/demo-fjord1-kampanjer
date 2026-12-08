/** GROQ fragments shared by all queries. Always project fields explicitly – no top-level spreads. */

export const imageFragment = /* groq */ `
  _type,
  alt,
  caption,
  credit,
  legacyUrl,
  hotspot,
  crop,
  asset->{ _id, url, metadata { lqip, dimensions { width, height, aspectRatio } } }
`

export const linkFragment = /* groq */ `
  linkType,
  href,
  openInNewTab,
  legacyFileUrl,
  "fileUrl": file.asset->url,
  "internal": internal->{ _type, title, "path": slug.current }
`

/** Portable text: blocks keep their structure, custom objects are projected. */
export const portableTextFragment = /* groq */ `
  ...,
  markDefs[]{ ..., _type == "link" => { ${linkFragment} } },
  _type == "figure" => { _key, ${imageFragment} },
  _type == "table" => {
    _key, _type, headerRows,
    rows[]{ _key, cells[]{ _key, value[]{ ..., markDefs[]{ ..., _type == "link" => { ${linkFragment} } } } } }
  },
  _type == "factBox" => { _key, _type, heading, theme, content[]{ ..., markDefs[]{ ..., _type == "link" => { ${linkFragment} } } } }
`

export const simpleTextFragment = /* groq */ `
  ...,
  markDefs[]{ ..., _type == "link" => { ${linkFragment} } }
`

export const seoFragment = /* groq */ `
  "seo": {
    "title": coalesce(seo.title, title, name),
    "description": seo.description,
    "image": seo.image{ ${imageFragment} },
    "noIndex": seo.noIndex == true
  }
`
