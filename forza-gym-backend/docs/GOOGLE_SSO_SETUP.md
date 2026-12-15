# Google SSO for admin login

The Google callback only signs in a Google identity when its verified email already exists in the `admins` table. It does not create admin records. After verification, the backend issues the same HttpOnly admin session cookie used by password login.

## Google Cloud setup

1. In Google Cloud Console, create or select a project and configure the OAuth consent screen. Use the external audience if admins use personal Gmail addresses. While the app is in testing mode, add each admin Google account as a test user.
2. Create an OAuth client ID with application type **Web application**.
3. Add the deployed frontend origin `https://forza-gym-frontend.vercel.app` under **Authorized JavaScript origins**.
4. Add the exact callback URI under **Authorized redirect URIs**:

   `https://<backend-production-host>/api/v1/auth/google/callback`

   Replace `<backend-production-host>` with the backend origin configured as `NEXT_PUBLIC_API_BASE_URL` in the frontend Vercel project. Do not include a trailing slash. The URI in Google Cloud must exactly match `GOOGLE_REDIRECT_URI`.

## Backend Vercel variables

Add these variables to the backend Vercel project for Production:

| Variable | Value |
| --- | --- |
| `GOOGLE_CLIENT_ID` | OAuth client ID from Google Cloud |
| `GOOGLE_CLIENT_SECRET` | OAuth client secret from Google Cloud; keep it secret |
| `GOOGLE_REDIRECT_URI` | `https://<backend-production-host>/api/v1/auth/google/callback` |
| `ADMIN_SSO_ALLOWED_EMAILS` | Comma-separated exact admin Google email addresses allowed to use SSO |

The frontend already uses `NEXT_PUBLIC_API_BASE_URL` for the backend origin. Set the backend's `FRONTEND_ORIGIN` to the deployed frontend origin so CORS and the post-login redirect both use the correct site. Redeploy both Vercel projects after changing variables or frontend code.

## Login behavior

- The login page's **Masuk dengan Google** button starts the OAuth flow at `/api/v1/auth/google`.
- Google must return a verified email.
- The email must be in `ADMIN_SSO_ALLOWED_EMAILS` and match an existing admin record, case-insensitively. Other Google accounts are denied.
- Successful sign-in creates the normal `forza_admin_session` cookie and redirects to `/admin/alat`.
- Do not put `GOOGLE_CLIENT_SECRET` in any `NEXT_PUBLIC_*` variable or send it through chat.
