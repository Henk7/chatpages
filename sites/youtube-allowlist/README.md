# YouTube remote allowlist — AI instructions

## Endpoint

- Public JSON URL: https://henk7.github.io/chatpages/sites/youtube-allowlist/allowlist.json
- Repository: Henk7/chatpages
- Branch: main
- File: sites/youtube-allowlist/allowlist.json

Fetch the JSON directly over HTTPS. Do not scrape rendered HTML. The extension requires a `*.github.io` host.

## JSON format

```json
{
  "videos": [],
  "playlists": []
}
```

Use these two arrays. An empty array is valid. Prefer bare IDs for stored entries. Entries can also be objects with an `id` or `url` property, or full YouTube URLs.

- Video ID: exactly 11 characters, matching `^[A-Za-z0-9_-]{11}$`.
- Playlist ID: 12–64 characters, matching `^[A-Za-z0-9_-]{12,64}$`.
- Extract video IDs from watch URLs (v parameter), youtu.be links, or Shorts URLs; extract playlist IDs from the list parameter.
- Keep at most 10,000 entries total and at most 1,000,000 UTF-8 bytes of JSON (conservative combined limits).
- Skip unknown or invalid entries. Reject malformed payloads rather than replacing a last known good list.
- Do not add invented IDs or sample entries to the live JSON.

## Updating the list

1. Read the current JSON from the repository before editing.
2. Preserve existing entries unless explicitly asked to remove or replace them.
3. Normalize requested additions to IDs, validate them, and deduplicate within each array.
4. Serialize valid JSON without comments or trailing commas. Check entry count and UTF-8 byte length.
5. Commit only the requested changes to allowlist.json on main, using the current file SHA where required.
6. Verify the committed file and report the public JSON URL. GitHub Pages deployment may lag behind the commit.

No HTML manager is needed. The extension handles refresh, caching, ETags, and last-good-cache behavior.

Schema note: the videos/playlists property names are the chosen publishing convention; confirm them against the extension's shared/allowlist.js parser if its source is available. The parser was not available when this endpoint was created.
