# Shared Identity — Episode Info+ and Trakt+

Optional companion: [Episode Info Plus](https://github.com/olivergiangvu/iina-episode-info-plus). Both plugins work independently. Assisted sidebar discovery requires EP+ v1.3.9 and Trakt+ v0.2.12 or later; the original confirmed-match menu remains compatible with v1.3.8 / v0.2.11.

## Episode Info+ → Trakt+

1. In EP+, manually confirm a movie or episode (including a candidate offered on pause).
2. In the same IINA player, within five minutes, look for the **Episode Info+ match** card in Trakt+.
3. Select **Verify & review**. Trakt verifies the provider IDs and exact movie or episode independently.
4. Review the candidate and Apply in Manual Correction. Resume protection remains active.

## Trakt+ → Episode Info+

1. Apply Manual Correction in Trakt+.
2. In the EP+ sidebar, find **Trakt+ confirmed match** and choose **Verify & use match**. If it differs from the current identity, use the explicit replacement action.
3. EP+ independently verifies the result with TMDB, then saves the selection through its normal metadata flow.

## What the indicator means

| State | Meaning |
| --- | --- |
| Available | A companion claim is present; provider verification still required |
| Same | The claim agrees with the current known identity; no action needed |
| Different | Review the discrepancy before replacing the current match |

Discovery reads player-local data only. It does not poll providers, automatically adopt a match, write watch history or share credentials and raw playback URLs. The claim is bound to the exact player and playlist entry and expires after five minutes. Trakt+ rejects changed, expired or edited peer reviews at Apply; start ordinary Manual Correction if you want to select a different episode.

If the card is absent, reconfirm the source selection, check the same player/entry and provider access, or use **Use confirmed Episode Info+ match** / **Use confirmed Trakt+ match** from the plugin menu. Unsupported mpv user-data falls back to independent operation. Conflicting trusted playback IDs are rejected. Live TV/Catch-up remains excluded from Trakt scrobbling.

[User guide](USER-GUIDE.md) · [Release notes](releases/v0.2.12.md) · [Authenticated AIO companion handoff](AIO_IDENTITY_HANDOFF.md)
