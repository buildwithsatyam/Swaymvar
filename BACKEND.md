# Backend Setup

The app uses a Node.js/Express API with PostgreSQL.

## Local development

1. Start PostgreSQL:
   ```powershell
   docker compose up -d postgres
   ```

2. Copy the environment template and replace secrets:
   ```powershell
   Copy-Item .env.example .env
   ```

3. Start the API:
   ```powershell
   npm run api
   ```

4. Start the Expo app:
   ```powershell
   npm run web
   ```

The API runs at `http://localhost:4000`. Its health check is `GET /api/health`.

## Demo OTP

For local development, `DEV_OTP` defaults to `123456`. Production must set `NODE_ENV=production` and replace the OTP delivery implementation with an SMS or email provider before accepting real users.

## Environment

- `DATABASE_URL`: PostgreSQL connection string
- `DATABASE_SSL`: set to `true` for hosted PostgreSQL SSL
- `JWT_SECRET`: long random token signing secret
- `API_PORT`: API port, default `4000`
- `CORS_ORIGIN`: comma-separated allowed frontend origins
- `DEV_OTP`: local development OTP
