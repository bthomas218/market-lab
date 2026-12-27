# Operating MarketLab

## First release

1. In Cloudflare confirm that the account has a workers.dev subdomain and that the Worker name `marketlab` is available or belongs to this project. Stop on a name conflict.
2. In GitHub Settings → Environments → production restrict deployments to branch `main`. Set variables `CLOUDFLARE_ACCOUNT_ID` and `PRODUCTION_ORIGIN` (https://marketlab.SUBDOMAIN.workers.dev without a trailing slash). Add `CLOUDFLARE_API_TOKEN` as an environment secret with Workers Scripts Edit scoped to the target account. Keep credentials out of repository variables.
3. Create a dedicated OpenAI project. Choose a monthly budget, enable hard enforcement and spending alerts, and verify the model is available. Alerts alone do not stop requests. Allow for enforcement delays. If enforcement is unavailable, keep public AI offline until spending is controlled.
4. With Wrangler authenticated to the same account, run `npm ci` and `npm run build` from the root. From worker/ run `npx wrangler secret put OPENAI_API_KEY --env production` and enter the dedicated project key at the prompt. If Wrangler needs to create the new Worker, verify the account and name before confirming. Never reuse a personal development key.
5. Require pull requests and the GitHub Actions check `verify` on main. Merge after CI passes. Follow the release steps below and add the verified public URL to the README. Check off deployment in the roadmap only after acceptance.

## Release and recovery

- Run `npm test`, `npm run build` and `bash scripts/check-production.sh` from the root with Node 24. The last command uses port 8799. CI repeats these checks without provider credentials.
- Record the current healthy version in Cloudflare Workers → marketlab → Deployments. In GitHub Actions select Release → Run workflow → main. Inspect the revision, URL and version ID in the run summary. A failed public check can occur after publication.
- Confirm the three market modes, graph interactions, import/export round trip, mobile layout and both themes. Check the public health endpoint and review Worker errors. Only the owner should run optional paid AI checks. Automated smoke requests use invalid inputs.
- For a regression, roll back to the recorded healthy version in Deployments. Check bindings and secrets again and run `node scripts/smoke.mjs https://marketlab.SUBDOMAIN.workers.dev`. For a failed first launch disable the workers.dev route until fixed. Submit a corrective PR before releasing again.
- For abuse or unexpected costs revoke the provider key immediately and run `npx wrangler secret delete OPENAI_API_KEY --env production` from worker/. The simulator stays available. Review usage and limits before restoring a replacement key using step 4. For routine rotation install and verify replacement credentials before revoking old ones. Replace Cloudflare tokens in the production environment only.

## Maintainer schedule

| When | Owner tasks |
| --- | --- |
| Every PR and release | Review CI and release checks. Add a regression test for each fixed bug. |
| Weekly | Triage GitHub Issues, review Dependabot PRs, Worker traffic, errors, CPU time and OpenAI usage. Merge updates manually after CI. |
| Monthly | Review dependency health, latency, rate limits, spending alerts and test coverage. |
| Quarterly | Review historical sources, economic assumptions, model availability, permissions, credentials and recovery instructions. |
| Immediately | Contain outages, credential exposure and spending spikes. Handle security reports privately. |

Track reproducible bugs in GitHub Issues with impact and priority. Keep credentials, request bodies, conversation text and simulations out of logs and reports.
