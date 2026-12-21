# Stage P1 verification

The production HTML checks below used temporary isolated clones with their
own `content/guides` fixture data. The real-data clone used the repository's
current guides.

| Clone | Production result |
|---|---|
| No verified guide | Home HTML contains the demo bar and ticket tag `Sample`; no ticket guide links are rendered. |
| One partly verified section | Home HTML has no demo bar; ticket tag is `Partly verified`; the verified section and source rows render guide links. |
| Real data | Home HTML contains the demo bar and ticket tag `Sample`; no ticket guide links are rendered. |

The one-section fixture used a valid temporary official source and verified
section; the repository's normal real-data guides remain unverified.
