# govspend-cli — Initial Build Plan

## Goal
Build a TypeScript CLI tool that wraps the GovSpend REST API (Feathers.js at `https://api.govspend.com`) for managing saved searches, exports, and downloads from the command line.

## API Discovery Summary

### Base URL
`https://api.govspend.com`

### Authentication
- **Login:** `POST /authentication` with `{"strategy":"local","email":"...","password":"..."}`
- **Refresh:** `POST /authentication` with `{"strategy":"jwt","accessToken":"..."}`
- Returns `{accessToken, user}`. Tokens expire ~6 hours after issue.
- Store token in `~/.govspend-token` for reuse between commands.

### Discovered REST Endpoints

| Endpoint | Methods | Notes |
|----------|---------|-------|
| `/authentication` | POST | Login/refresh |
| `/savedSearch` | GET | List saved searches (supports Feathers query params) |
| `/export` | GET, POST | List/create exports. POST requires `requestExport` permission |
| `/exportFile` | GET | `?id=ID&type=output` → returns signed GCS URL as plain text |
| `/exportCredit` | GET | Credit usage history (filter by `?organization=ORG_ID`) |
| `/user` | GET | List org users |
| `/notification` | GET | List notifications |
| `/search` | POST | 405 on GET, 500 on POST with various payloads — probably WS-only |

### Feathers Query Parameters
Standard Feathers.js query params work on GET endpoints:
- `$limit=N` — Limit results
- `$skip=N` — Pagination offset
- `$sort[field]=1|-1` — Sort
- `$select[]=field` — Select specific fields
- `field=value` — Filter by field value

### Export Creation Payload
```json
{
  "savedSearch": "<savedSearchId>",
  "type": "PurchaseOrders|CompanyStats|BidExport",
  "formatType": "CSV|Excel",
  "useSavedSearchIncludes": false
}
```

### Export File Download
`GET /exportFile?id=EXPORT_ID&type=output` returns a signed Google Cloud Storage URL as a plain text string (wrapped in quotes). Fetch that URL to get the actual CSV/XLSX file.

## Commands to Implement

```
govspend-cli login                           # Authenticate, store JWT
govspend-cli searches list                   # List saved searches
govspend-cli searches get <id>               # Get saved search details
govspend-cli exports list                    # List exports
govspend-cli exports create --saved-search ID --type TYPE [--format CSV|Excel]
govspend-cli exports download --id ID [--output FILE]
govspend-cli exports status --id ID          # Check export status
govspend-cli credits                         # Show credit usage
govspend-cli users                           # List org users
govspend-cli whoami                          # Show current user info
```

## Implementation

### Files
```
govspend-cli/
├── bin/govspend-cli.js      # #!/usr/bin/env node → import "../dist/cli.js"
├── src/
│   ├── cli.ts               # Commander program
│   ├── config.ts            # .env loading, token management
│   ├── api.ts               # HTTP client for GovSpend API
│   └── commands/
│       ├── auth.ts          # login, whoami
│       ├── searches.ts      # saved searches
│       ├── exports.ts       # exports CRUD + download
│       ├── credits.ts       # credit usage
│       └── users.ts         # org users
├── package.json
├── tsconfig.json
├── .env.example
├── .gitignore
├── AGENTS.md
└── README.md
```

### Auth Flow
1. `govspend-cli login` prompts for email/password (or reads from .env)
2. Posts to `/authentication` with `strategy: "local"`
3. Stores JWT in `~/.govspend-token`
4. Subsequent commands read token from file, auto-refresh if expired

### Credentials
- `GOVSPEND_EMAIL` and `GOVSPEND_PASSWORD` in `.env` (optional, for non-interactive login)
- JWT cached in `~/.govspend-token`

## Build Steps
1. `npm init`, install deps (commander, dotenv, node-fetch)
2. Implement api.ts with auth + auto-refresh
3. Implement each command module
4. Build, `npm link`, test
