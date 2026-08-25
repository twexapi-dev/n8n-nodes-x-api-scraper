# TwexAPI n8n Twitter Node

Add read-only Twitter data to n8n: search tweets and users, read trending tweets, look up a profile, and view TwexAPI balance.

## Operations

| Task | n8n operation | TwexAPI route |
| --- | --- | --- |
| Search tweets | Tweet: search | `POST /twitter/advanced_search/page` |
| Search users | User: search | `GET /twitter/search-user/{keyword}/{target_count}` |
| Look up a profile | User: get | `GET /twitter/{screen_name}/about` |
| Read trending tweets | Trend: get | `GET /twitter/global-trending/tweets` |
| View available balance | Account: get balance | `GET /balance` |

Use the [TwexAPI REST API](https://docs.twexapi.io) for follower pagination or approved posting.

## Install

Install `@twexapi-dev/n8n-nodes-x-api-scraper` from **Settings → Community Nodes**.

```sh
npm install @twexapi-dev/n8n-nodes-x-api-scraper
```

## Credentials

Create an API key in the [TwexAPI dashboard](https://twexapi.io/dashboard) and add it to the TwexAPI API credential in n8n. The node sends it as `Authorization: Bearer`.

## Verify changes

```sh
npm ci --ignore-scripts
npm test
npm run lint
npm pack --dry-run
```

## Resources

- [n8n community nodes](https://docs.n8n.io/integrations/community-nodes/)
- [TwexAPI documentation](https://docs.twexapi.io)
- [TwexAPI dashboard](https://twexapi.io/dashboard)
- [TypeScript API map](https://github.com/twexapi-dev/x-api-scraper-typescript/blob/main/api.md)
- [Contribution guide](https://github.com/twexapi-dev/.github/blob/main/CONTRIBUTING.md)
- [Security policy](https://github.com/twexapi-dev/.github/blob/main/SECURITY.md)
- [Support policy](https://github.com/twexapi-dev/.github/blob/main/SUPPORT.md)

TwexAPI is an independent third-party service. Not affiliated with X Corp. "Twitter" and "X" are trademarks of X Corp.
