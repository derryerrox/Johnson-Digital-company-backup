# Partner Portal release checklist

The public site opens its own animated entry dialog. It only links to a secure portal after the endpoint is configured. It never collects or stores a password. The Edge Function admin page provides sign-in and request-access UI; a new partner verifies email once, then signs in to lodge a pending request. Only the authenticated founder approves or revokes requests; a partner cannot manage other accounts. Pending, revoked, unverified and anonymous accounts cannot use private media routes.

Do not launch until the dedicated Johnson Digital Supabase project is identified and the project owner agrees to a migration/deployment. Do not use Nayela, FOCUS or another client's project.
- Apply the existing JD migration if not already applied, then 20261227082100_jd_partner_requests.sql. Confirm RLS, restricted Grants and service-only table access.
- Verify email confirmation is enabled in Auth and owner account identity is independently confirmed. Set JD_OWNER_USER_ID to the founder's actual Auth user UUID in function secrets (never source-control credentials or set it from a partner's unverified request).
- Preserve existing contact form settings. The portal additionally needs Supabase-provided URL/anon/service role keys and RATE_LIMIT_SECRET as server-side configuration. Do not put service role keys in config.js.
- Deploy jd-portal only after review. Check whether the Edge Function host serves its HTML as a document; if it does not, use an approved custom secure HTML host and review cookie/origin handling before releasing. Never bypass browser security restrictions.
- With owner permission, run an isolated test with a fictional pending account; verify login, denial before approval, owner approval, partner media access, denial of partner review, and immediate revocation. Remove test records. Verify existing public enquiry and publication remain intact.
- After the exact HTTPS endpoint and end-to-end test are verified, configure mediaAdminUrl in config.js and publish. A blank value keeps the site fail-closed.
- Local mock only: node --experimental-strip-types --test supabase/functions/jd-portal/portal.test.mjs. No production data or credentials are used. Local tests do not substitute for real deployment validation.
