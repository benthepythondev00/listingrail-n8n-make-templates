# n8n Setup Guide (Cloud and Self-Hosted)

All three workflows in `workflows/n8n/` use built-in n8n nodes only (`Schedule Trigger`, `Set`, `HTTP Request`, `Code`, `IF`, `Webhook`, `Slack`, `Google Sheets`). No community node installation is required, so they run on **n8n Cloud** and **self-hosted n8n** alike.

## 1. Zero-key 10-second test (`listingrail-sandbox-quickstart.json`)

1. Open n8n -> **Workflows** -> **Import from File** -> select `workflows/n8n/listingrail-sandbox-quickstart.json`.
2. Click **Test workflow**.
3. Open **Normalize Sandbox Rows** to inspect 5 live unredacted normalized Zillow listings (price, currency, beds, baths, area, `price_per_area`, address, URL).
4. Optional: change `source` in **Pick Portal** to `rightmove`, `idealista`, or `zumper` and re-run.

## 2. Daily property alerts (`listingrail-daily-property-alerts.json`)

1. Get a free Listingrail API key (250 listings/month, no credit card): https://listingrail.com/#key
2. In n8n, open **Credentials** -> **New Credential** -> **Header Auth**:
   - **Name:** `Authorization`
   - **Value:** `Bearer re_YOUR_LISTINGRAIL_KEY`
3. Import `workflows/n8n/listingrail-daily-property-alerts.json` and select your Header Auth credential on **Search Listingrail API**.
4. Edit **Set Search Config** (`source`, `location`, `type`, `maxPrice`, `minBeds`, `limit`, `minDropPercent`).
5. Enable **Send Slack Alert** and/or **Append to Google Sheets**, attach your credentials, and toggle the workflow **Active**.

> **Important n8n static-data note:** `$getWorkflowStaticData('global')` persists seen listing IDs and previous prices only on **active** scheduled executions, not manual test runs. Run 1 records the baseline; run 2 onward emits only genuinely new listings and price cuts.

## 3. Push-based daily monitor webhook (`listingrail-monitor-webhook-router.json`)

1. Import `workflows/n8n/listingrail-monitor-webhook-router.json` and toggle it **Active**.
2. Copy the **Production URL** from **Receive Monitor Webhook**.
3. Create a daily Listingrail monitor pointing at your n8n webhook:

```bash
curl -s -X POST https://listingrail.com/v1/monitors \
  -H 'Authorization: Bearer re_YOUR_LISTINGRAIL_KEY' \
  -H 'Content-Type: application/json' \
  -d '{
    "source": "rightmove",
    "location": "Manchester",
    "filters": {"type": "sale", "maxPrice": 350000, "minBeds": 2, "limit": 100},
    "webhook_url": "https://YOUR-N8N-HOST/webhook/listingrail-monitor"
  }'
```

Listingrail runs monitors daily at 06:20 UTC and posts `{new, price_changed, removed}` directly to your n8n webhook.
