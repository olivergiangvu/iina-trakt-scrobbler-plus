# Optional AIOStreams → IINA identity handoff

[Trakt+](../README.md) · [User guide](USER-GUIDE.md)

Trakt+ and Episode Info+ can use verified playback identity from a compatible AIOIINABridge.app. This helps with opaque stream URLs or localized titles where the normal filename cannot identify the exact movie or episode. The core plugins work without it.

```mermaid
flowchart LR
  A[AIOStreams Desktop] --> C[AIOIINABridge app]
  C --> I[IINA playback]
  C -.-> S[Private short-lived identity context]
  S --> T[Trakt+]
  S --> E[Episode Info+]
```

## Compatibility

- Trakt Scrobbler Plus v0.2.10 and Episode Info Plus v1.3.7 contain the consumer support.
- AIOIINABridge is a separate macOS app, not installed by either plugin package.
- Producer candidates for authenticated VOD identity and Catch-up EPG are in [PR #21](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/pull/21) and [PR #27](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/pull/27). Do not treat them as a published stable installer. No independent stable producer version is certified here.

## If you already have a compatible producer

Use one app registration for aios-iina://, with the existing Desktop Custom Link. The optional authenticated identity path uses the exact configured HTTPS AIOStreams origin and a user-scoped token stored in macOS Keychain. Use its documented Quick Connect setup; never paste tokens into configuration examples or public issues. Keep producer lookup read-only and use the same AIO profile.

The descriptor is private, bound to the exact selected playback URL hash and expires after five minutes. Each plugin independently validates identity; changing CDN/signature or episode requires new evidence. Uncertain or missing descriptors must not produce speculative scrobbles.

## Everyday use and help

Play normally. Check Trakt+ / Episode Info+ sidebar identity. If there is no verified context, use manual matching and check exact title/year/episode. IPTV Live/Catch-up must remain excluded from Trakt history; authenticated EPG display requires a compatible Catch-up producer.

This optional path adds no daemon, Docker service or Trakt writer. For existing installs, check the actual app version and its own release/setup instructions before enabling identity. Technical acceptance matrix and historical implementation notes remain in the [v0.2.10 source record](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/blob/v0.2.10/docs/AIO_IDENTITY_HANDOFF.md).
