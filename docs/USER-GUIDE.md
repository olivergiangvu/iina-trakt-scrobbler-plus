# User guide — Trakt Scrobbler Plus

[Home](../README.md) · [Stable downloads](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/releases/tag/v0.2.12)

## 1. Connect and verify

Install using the README. Open Trakt+ and connect using its authorization prompt. If using your own Trakt API credentials, enter them only in plugin settings. Disable the original Trakt scrobbler to prevent duplicate writes. Play a known movie or episode and check the sidebar target against the actual title, year and episode.

## 2. Everyday use

| Task | What to do |
| --- | --- |
| Record viewing | Play with scrobbling enabled; check the matched target |
| Resume later | Stop playback normally; allow the stop checkpoint to sync |
| Incorrect match | Use Manual Correction; search for the correct movie/show and exact season/episode |
| Localized title | Confirm a verified series match; the plugin may reuse it for later episodes |
| Review pending events | Inspect the Sync Queue and Needs Review before retrying |
| Live TV/Catch-up | IPTV is not eligible for Trakt scrobbling; EPG display is optional |

Uncertain matches deliberately fail closed. A readable title or season number alone is not proof of the show. The plugin records stop checkpoints, not continuously updated resume points. AIOStreams imports Trakt progress only if independently configured.

## 3. Optional AIOStreams integration

The plugin works without a HomeDocker server. For authenticated identity context, see [AIO identity handoff](AIO_IDENTITY_HANDOFF.md). A compatible AIOIINABridge app and exact server/profile configuration are required for that optional path. Keep the companion separate from the IINA plugin. Do not enable multiple scrobblers for the same playback.

## 4. Optional shared identity with Episode Info+

With Episode Info Plus v1.3.8 or later, manually confirm a title in EP+, then choose **Use confirmed Episode Info+ match** in the Trakt+ menu in the same player within five minutes. Review the independently verified result and Apply in Manual Correction. For the reverse direction, apply a correction in Trakt+, then choose **Use confirmed Trakt+ match** in EP+. Resume protection remains active; neither plugin shares credentials or raw playback URLs. No automatic cross-plugin adoption or history repair occurs. See [Shared Identity guide](SHARED-IDENTITY.md).

### Assisted matching

A confirmed match from the other Plus plugin appears automatically in the sidebar for the same playback entry. The card distinguishes available, matching and differing identities. Select **Verify & review** to request independent provider verification. Review the exact movie or episode and Apply before a Trakt override is accepted. Expired or changed peer claims must be verified again. Discovery itself uses local player data, not background provider requests. The five-minute claim lifetime remains unchanged.

## 5. Updates and troubleshooting

Install the stable package over the existing plugin, quit IINA fully and reopen. Do not delete preferences or the pending queue to fix an update.

| Symptom | Check |
| --- | --- |
| No scrobble | Trakt connection, scrobbling enabled, verified target, IPTV exclusion |
| Wrong movie/series | Manual Correction; verify year and episode before confirming |
| Resume missing | Stop normally, inspect queue, check Trakt before reopening that episode |
| API rate limit | Let automatic backoff finish; do not repeatedly force retries |
| IPTV EPG missing | Compatible companion, same profile and supported authenticated sidecar |
| Update not visible | Install current stable package locally and restart IINA |

Report issues with plugin/IINA/macOS versions and redacted diagnostics. Never post signed stream URLs, Trakt tokens, private server endpoints or credentials. [Release history](https://github.com/olivergiangvu/iina-trakt-scrobbler-plus/releases) · [Advanced testing and rollback](PLUS_BETA_TESTING.md).
