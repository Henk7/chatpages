# YouTube allowlist

JSON URL: https://henk7.github.io/chatpages/sites/youtube-allowlist/allowlist.json

Repository: `Henk7/chatpages` (`main`)

Path: `sites/youtube-allowlist/allowlist.json`

## JSON format

```json
{
  "videos": [],
  "playlists": []
}
```

- Both arrays accept bare IDs, full YouTube URLs, or objects with `id` or `url`.
- Video IDs: exactly 11 characters matching `[A-Za-z0-9_-]`.
- Playlist IDs: 12–64 characters matching `[A-Za-z0-9_-]`.
- Maximum 10,000 entries total and 1 MB of JSON.
- Use valid JSON and omit invalid entries.
