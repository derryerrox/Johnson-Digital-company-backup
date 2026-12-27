# Partner Portal release

The public website links to partner.html, a static HTTPS page with animated email/password and request-access views. It calls the verified Johnson Digital Edge Function. Its access token stays in page memory, never localStorage or a URL; reloading requires sign-in. The public footer entry itself never handles credentials. New partners verify email once, sign in to lodge a pending request, and wait for the founder. Only the founder approves/revokes. Pending, revoked, unverified, anonymous and foreign-origin requests are denied.

Project: Johnson Digital nzemmkmlcpadmxlhrsie. Never substitute another customer's project. Two migrations applied after empty-project verification. Auth email confirmation was already enabled; only site URL and redirect allowlist were updated to the partner page. Server-side origin, owner enrollment address and rate limit secret were configured. The deployed jd-portal passed CORS and deny-by-default probes. No owner account created by the assistant.

## Founder enrollment and remaining launch steps
- With partnerEnrollmentOnly: true, the page allows the confirmed founder email to self-enroll and choose a private password. Other partner signup is blocked by the server until owner commissioning.
- Founder verifies the account email once. Query only the matching verified auth user UUID through the authorized project. Set JD_OWNER_USER_ID as a function secret. Do not accept a UUID from a public form or put passwords/service keys in the repo. Remove the temporary JD_OWNER_ENROLLMENT_EMAIL secret after commissioning.
- Founder logs in privately. Confirm acceptance of real owner identity and owner-only controls. Run one approved fictional partner test: pending denied, explicit founder approval, approved media access, partner cannot review, founder revocation, denied access, then cleanup. A mocked test is not a live end-to-end test.
- Flip partnerEnrollmentOnly:false only after founder commissioning and actual verified behavior. Preserve public enquiry configuration.
- If email confirmation fails because of mail provider policy, stop and configure an approved delivery path; do not disable confirmation or auto-confirm the real founder.
- Local test: node --experimental-strip-types --test supabase/functions/jd-portal/portal.test.mjs. Five mocked tests cover owner/partner/pending/anonymous, verified vs unverified login, revocation and foreign-origin/bearer behavior.
