# Admin password recovery

The admin login uses the existing `admins` table and its `email` and `password_hash` columns. Password recovery does not use Supabase Auth and does not require a database migration.

Before enabling recovery on the backend host, configure these environment variables:

- `RESEND_API_KEY`: API key for the Resend account that sends recovery email.
- `RESEND_FROM_EMAIL`: sender address on a domain verified in Resend, for example `Forza GYM <akun@mailer.example.com>`.
- `FRONTEND_ORIGIN`: the frontend origin already used for CORS, such as `https://forza-gym-frontend.vercel.app`.
- `JWT_SECRET`: the existing production signing secret. Do not rotate it as part of this feature.

The reset URL is valid for 20 minutes and can only be used once. The API updates only the matching admin row's `password_hash`; no account, exercise, inventory, or other database rows are changed. The request endpoint uses a generic response for both registered and unregistered email addresses.

If the email provider is not configured, the request endpoint returns a configuration error instead of pretending that it sent a recovery email.
