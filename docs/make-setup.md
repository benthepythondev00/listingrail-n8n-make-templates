# Make.com Setup Guide (Import Blueprint)

All three blueprints in `workflows/make/` follow Make.com's standard scenario blueprint JSON schema and use built-in modules (`HTTP`, `Iterator`, `Router`, `Webhooks`, `Slack`, `Tools`).

## 1. Zero-key instant test (`listingrail-sandbox-quickstart.blueprint.json`)

1. In Make.com, click **Create a new scenario**.
2. Click the **More (`...`)** menu in the bottom toolbar -> **Import Blueprint**.
3. Upload `workflows/make/listingrail-sandbox-quickstart.blueprint.json` and click **Save**.
4. Click **Run once**. Module 1 fetches 5 live unredacted Zillow listings with zero API key, Module 2 iterates them, and Module 3 outputs `listing_summary`, `listing_id`, and `source`.

## 2. Daily property search to Slack (`listingrail-daily-property-alerts.blueprint.json`)

1. Import `workflows/make/listingrail-daily-property-alerts.blueprint.json`.
2. Open **Module 1 (Search Listingrail API)** and replace `Bearer re_YOUR_LISTINGRAIL_KEY` with your free API key from https://listingrail.com/#key (250 credits/month, no credit card).
3. Adjust the JSON body (`source`, `location`, `type`, `maxPrice`, `minBeds`, `limit`) for any of the 24 supported sources.
4. Connect your Slack workspace on **Module 3 (Post Listing to Slack)** and pick a channel.
5. Set the scenario schedule (for example once daily at 07:00) and turn scheduling **ON**.

## 3. Hosted daily monitor webhook router (`listingrail-monitor-webhook-router.blueprint.json`)

1. Import `workflows/make/listingrail-monitor-webhook-router.blueprint.json`.
2. Open **Module 1 (Receive Listingrail Monitor Webhook)** -> **Add** a Custom Webhook -> copy the generated `https://hook.eu2.make.com/...` URL.
3. Click **Redetermine data structure** and test it with `examples/live-feed-sample-manchester.json` (first element of `monitors[]`), or register the webhook URL directly on `POST https://listingrail.com/v1/monitors`.
4. Connect Slack on both routes (Route 1 receives `new[]`, Route 2 filters `price_changed[]` where `new_price < old_price`) and turn the scenario **ON**.
