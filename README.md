# govspend-cli

CLI for the GovSpend government spending intelligence API. Query saved searches, manage exports, and download purchase order data.

## Prerequisites

- Node.js 20+
- GovSpend account (premium subscription)

## Setup

```bash
cd ~/tools/govspend-cli
npm install
npm run build
npm link

# Configure credentials
cp .env.example .env
# Edit .env with your GovSpend email/password
```

## Authentication

Two ways to authenticate:

### Option 1: Email/Password (from .env)
```bash
# Set GOVSPEND_EMAIL and GOVSPEND_PASSWORD in .env, then:
govspend-cli login
```

### Option 2: JWT from browser
If you're logged into GovSpend in Chrome, grab the token:
```bash
# From agent-chrome:
agent-chrome --tab t16 eval "localStorage.getItem('feathers-jwt')"

# Set it:
govspend-cli set-token <jwt>
```

Tokens are stored in `~/.govspend-token` and auto-refreshed.

## Commands

### Auth
```bash
govspend-cli login                    # Authenticate with email/password
govspend-cli set-token <jwt>          # Set JWT from browser
govspend-cli whoami                   # Show current user
```

### Saved Searches
```bash
govspend-cli searches list            # List all saved searches
govspend-cli searches get <id>        # Get saved search details
```

### Exports
```bash
govspend-cli exports list             # List all exports
govspend-cli exports create \
  --saved-search <id> \
  --type PurchaseOrders \
  --format CSV                        # Create export (costs credits!)

govspend-cli exports status <id>      # Check export status
govspend-cli exports download <id> --output file.csv  # Download export
govspend-cli exports url <id>         # Get signed download URL
```

### Credits & Users
```bash
govspend-cli credits                  # Show credit usage
govspend-cli credits --org <orgId>    # Filter by organization
govspend-cli users                    # List org users
```

## Export Types

| Type | Description | Credits |
|------|-------------|---------|
| `PurchaseOrders` | Spending/PO data | 1 per record |
| `CompanyStats` | Company statistics | 1 per record |
| `BidExport` | Bids & RFPs | FREE |

## How It Works

GovSpend uses a Feathers.js backend at `https://api.govspend.com`. This CLI wraps the REST endpoints:
- `POST /authentication` — Login/token refresh
- `GET /savedSearch` — Saved search CRUD
- `GET|POST /export` — Export management
- `GET /exportFile` — Signed download URLs
- `GET /exportCredit` — Credit usage
- `GET /user` — Organization users

All output is JSON: `{"ok": true, "data": {...}}` on success, `{"ok": false, "error": "..."}` on failure.

## Permissions

Export creation requires the `requestExport` permission. If you get a 403, ask your account admin to grant export permissions to your user.

Current permissions can be checked with:
```bash
govspend-cli whoami | jq '.data.permissions'
```
