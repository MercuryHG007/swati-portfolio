# Meta Pixel setup

Optional. Adds the Meta Pixel so Meta ads can measure artwork views and contact messages.
Google Analytics is set up separately in [ga4.md](./ga4.md).

## Value

| Variable | Where to get it | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_META_PIXEL_ID` | Meta Events Manager → the pixel → Pixel ID | Public. Leave blank to keep the Meta Pixel off |

Set it in `.env.local` for local work and in Vercel for production, then restart or redeploy.

## What is sent

| Event | When |
| --- | --- |
| `PageView` | On the first load, and on each page change |
| `ViewContent` | An artwork page is opened, with the artwork slug and title |
| `Lead` | A contact message is sent successfully. Counted once per contact message |

The script loads only after the visitor accepts cookies. Rejecting stops events on the current
page too. The cookie banner appears when GA4 or the Meta Pixel is configured.

Campaign and click identifiers are kept in the browser for 30 days, with the same consent rules
as UTM tags. A contact message sent after accepting stores `gclid` (Google Ads) or `fbclid` (Meta)
with it, so contact messages can be matched to the ad that brought the visitor in.

## Verify

1. Set the pixel ID, accept cookies on the site, and open an artwork page.
2. In Meta Events Manager, use **Test events** to see `PageView` and `ViewContent`.
3. Send a test contact message. Meta should show `Lead`.
4. Reject cookies in a new browser profile. The Meta script should not load.
