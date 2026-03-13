# govspend-cli

CLI for GovSpend government spending intelligence API.

## Commands

```bash
govspend-cli login                                    # Auth with .env creds
govspend-cli set-token <jwt>                          # Set JWT from browser
govspend-cli whoami                                   # Current user info

govspend-cli searches list                            # List saved searches
govspend-cli searches get <id>                        # Saved search details

govspend-cli exports list                             # List exports
govspend-cli exports create --saved-search ID --type PurchaseOrders --format CSV  # Create export
govspend-cli exports status <id>                      # Check export status
govspend-cli exports download <id> --output file.csv  # Download export
govspend-cli exports url <id>                         # Get download URL

govspend-cli credits                                  # Credit usage
govspend-cli credits --org <orgId>                    # Credits for specific org
govspend-cli users                                    # List org users
```

## Examples

```bash
# Get JWT from Chrome and authenticate
agent-chrome --tab t16 eval "localStorage.getItem('feathers-jwt')" | xargs govspend-cli set-token

# List saved searches, find one, create export
govspend-cli searches list | jq '.data.data[] | {id: ._id, name, type}'
govspend-cli exports create --saved-search 69b446494bef9472aa8ccd3b --type PurchaseOrders --format CSV

# Download an export
govspend-cli exports list | jq '.data.data[0]._id' -r | xargs -I{} govspend-cli exports download {} --output export.csv
```

## Key IDs (Digi Security Systems)
- **Org:** `5cfadbd78ecdb8002c16a116`
- **Coppell ISD Security POs search:** `69b446494bef9472aa8ccd3b`
- **Tyler (admin):** `5cfadc068ecdb8002c16a13a`
- **Christian:** `69b412b7bb1275ce09dfaf53`

Requires `.env` with `GOVSPEND_EMAIL`, `GOVSPEND_PASSWORD`. See `.env.example`.
