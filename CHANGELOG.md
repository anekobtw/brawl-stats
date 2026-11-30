# Changelog

## Unreleased

- Added read-only official Brawl Stars player-tag lookup with a server-only `BRAWL_STARS_API_TOKEN`, full owned-brawler roster, equipment details, recent battle results and clearly labeled calculated insights. API errors and partial battle-log availability are shown explicitly; unsupported currencies and all-time win rates are not fabricated.
- Removed the two dashboard wrapper captions. Demo content remains explicitly separate from live player data.
- Added inline name-prefix search through BrawlFind's third-party player index, with pagination and selection into official tag lookup. Coverage is explicitly limited to the provider's index and 0–200,000 trophies; upstream errors are shown rather than fabricated results.
- Imported the supplied avatar archive into categorized public folders, expanded official brawler portraits, corrected portrait IDs, and rendered actual player profile icons. Asset provenance and unmapped artwork are recorded alongside the local catalog.
