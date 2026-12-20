# Forza GYM Front End

Next.js front end for the Forza GYM workout assistant and admin equipment inventory. The member catalog, admin inventory, authentication, and workout recommendations use the Express API.

## Run locally

1. Install Node.js 20.9 or newer and npm.
2. Install dependencies with `npm install`.
3. Set `NEXT_PUBLIC_API_BASE_URL` in `.env.local` to the Express origin, normally `http://localhost:4000`.
4. Start Express in the backend repository.
5. Run `npm run dev` and open `http://localhost:3000`.

## API paths used

- `POST /api/v1/auth/register`, `POST /api/v1/auth/login`, `GET /api/v1/auth/me`, `POST /api/v1/auth/logout`
- `GET /api/v1/equipments/catalog` for the public member catalog
- `GET /api/v1/equipments`, `POST /api/v1/equipments`, `PUT /api/v1/equipments/:id`, `DELETE /api/v1/equipments/:id` for admin inventory
- `POST /api/v1/equipments/import/preview` and `POST /api/v1/equipments/import` for admin CSV import
- `POST /api/v1/workouts/recommend`

The browser calls Express only. Express handles database access and workout-service requests.

Admin CSV import is available in **Inventaris alat → Impor CSV**. Select a CSV, preview validation, then import valid rows. See `backend/docs/CSV_IMPORT.md` for headers and constraints. State-changing API calls use a signed double-submit CSRF token; the Axios client requests it automatically.

The backend OpenAPI contract is in `backend/docs/openapi.yaml` and can be loaded into Swagger Editor or another OpenAPI viewer.
