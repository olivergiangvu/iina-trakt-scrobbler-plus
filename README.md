# Trakt Scrobbler Plus for IINA

Track movies and episodes in Trakt when watching with IINA, including supported streams whose filenames are not readable.

[![Stable](https://img.shields.io/badge/Stable-v0.2.12-blue)](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/releases/tag/v0.2.12) [![CI](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/actions/workflows/test.yml/badge.svg)](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/actions/workflows/test.yml)

[Download](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/releases/tag/v0.2.12) · [User guide](docs/USER-GUIDE.md) · [Release notes](docs/releases/v0.2.12.md)

## What you get

- Automatic movie and episode matching from filenames, IMDb IDs and supported stream metadata.
- Trakt watched history and resume checkpoints, with retry protection for interrupted stop requests.
- Manual matching when a title is ambiguous; learned verified series matches for later episodes.
- Trakt+ sidebar with connection status, playback identity and sync queue.
- Optional verified match exchange with [Episode Info Plus](https://github.com/olivergiangvu/iina-episode-info-plus).
- IPTV Live/Catch-up exclusion from Trakt scrobbling; EPG display requires a compatible AIOIINABridge companion.

- Assisted matching: discover a confirmed companion match directly in the sidebar, verify it explicitly, and review before replacing an existing identity.

## Install in IINA

1. Open **IINA → Settings → Plugins → Install from GitHub**.
2. Enter `olivergiangvu/iina-trakt-scrobbler-plus`.
3. Install, quit IINA completely (⌘Q), and reopen.
4. Open **Trakt+** and connect your Trakt account. Follow the authorization prompt.
5. Disable scrobbling in the original Trakt plugin to avoid duplicate history.

Alternatively, download the stable `.iinaplgz` from Releases and install it locally. No server, compiler or Terminal is required for ordinary use.

## Start watching

```mermaid
flowchart LR
  A[Play in IINA] --> B[Identify title and episode]
  B --> C{Verified match?}
  C -->|Yes| D[Sync playback to Trakt]
  C -->|No| E[Review or correct in Trakt+]
```

Check the matched title before watching. If it is wrong, use Manual Correction, select the correct movie or series, and confirm the exact season/episode. Uncertain identity is not proof of a match.

## Updates and help

Update the same Plus plugin through IINA or install the newer stable package over it. Keep your settings and saved stop queue; quit and reopen IINA after installation. See the [user guide](docs/USER-GUIDE.md) for resume, manual matching and troubleshooting. See [Shared Identity with Episode Info+](docs/SHARED-IDENTITY.md) for optional plugin interoperability. The optional companion app is separate; see [AIO identity handoff](docs/AIO_IDENTITY_HANDOFF.md).

## About

Independent fork of [i3p9/iina-trakt-scrobbler](https://github.com/i3p9/iina-trakt-scrobbler), by Fahim (GPL-3.0); stream metadata concepts inspired by [Episode Info](https://github.com/Zain-Imam/iina-episode-info). [License](LICENSE) · [Release history](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/releases). Never post account tokens or signed playback URLs in issues.
