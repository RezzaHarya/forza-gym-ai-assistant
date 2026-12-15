# Deploy Forza GYM frontend to Vercel

The Next.js frontend deploys to Vercel. The Express API remains a separate service (for example Render); Vercel does not host this API from the current frontend folder.

## Before connecting Vercel

1. Push the frontend folder to a GitHub repository. This folder currently has no `.git`, so create/choose the intended repository first; never commit `.env.local`.
2. Deploy the backend from `forza-gym-backend` to a Node web-service host and wait for `GET /health` to return `{"status":"ok"}`.
3. In the backend host, set `FRONTEND_ORIGIN` to the exact Vercel origin, e.g. `https://your-project.vercel.app` (no trailing slash). If using Vercel preview URLs, add those exact origins too or use a stable custom domain.
4. In Vercel → Project → Settings → Environment Variables, add:
   - `NEXT_PUBLIC_API_BASE_URL` = the public Express API origin, e.g. `https://forza-gym-api.onrender.com` (no trailing slash)
5. Set the variable for Production (and Preview if needed), then redeploy. The API origin is public configuration; do not put database, JWT, or GenAI secrets in a `NEXT_PUBLIC_` variable.

## Import the Next.js project

1. In Vercel, choose **Add New → Project**, connect the frontend GitHub repository.
2. Set **Root Directory** to the repository root if the repository contains only the frontend. If using one monorepo, set it to `forza-gym-frontend`.
3. Framework preset: **Next.js**. Build command: `npm run build`. Install command: `npm install` (or the detected default). Output directory: leave the default.
4. Add the environment variable above and deploy.
5. Test member catalog and recommendation, then admin registration/login, inventory changes, logout, and refresh. Verify browser cookies are set with secure settings and API CORS allows the production frontend origin.

## Current prerequisites / limits

- Frontend and backend directories currently have no Git metadata. Vercel's Git integration requires a repository; initialize/push the intended code before this step.
- Keep the backend's `.env` local and set production values in the backend host dashboard. Required values include `DATABASE_URL`, `FRONTEND_ORIGIN`, `JWT_SECRET`, and `GEN_AI_SERVICE_URL`; set `GEN_AI_API_KEY` only if the GenAI endpoint requires it.
- The backend currently configures cookie/CORS/CSRF security. Production must use HTTPS and exact deployed origins. Verify `SameSite=None; Secure` for cross-site cookies; if the API cookie configuration does not support this, frontend login across Vercel/API domains will fail and needs a custom shared parent domain or same-origin proxy.
- The free Render service sleeps after inactivity; the first request may be delayed. Check the host's current free-plan limits before relying on it for a live business.
- Do not run seed scripts against production until their effects and credentials have been reviewed.
