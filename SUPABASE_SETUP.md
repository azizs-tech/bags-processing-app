# Supabase setup for BagFlow

Complete these steps after the T-07 code is merged.

## 1. Get the two browser-safe values

In your Supabase project, open **Project Settings → API** (or the project's API keys page) and copy:
- **Project URL**
- **Publishable key** (the key intended for use in browser applications)

Do not use or expose a secret key or the `service_role` key. BagFlow does not need either.

## 2. Create the orders table and security policies

Open **SQL Editor → New query** in Supabase. Copy the complete contents of:

`supabase/migrations/20261226000100_create_orders.sql`

Run it once in the intended project. It creates the orders table, indexes, and owner-only Row Level Security policies. It does not import any old browser-local orders.

## 3. Add environment variables in Render

Open the `bags-processing-app` web service → **Environment** and add:

| Key | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase Project URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Your Supabase publishable key |

Save changes and let Render redeploy the service. These are public client configuration values; never add a database password, secret API key, or service-role key.

## 4. Create your BagFlow account

Open the Render website. Choose **Create an account**, register with your email and a password of at least 8 characters, and confirm the email if Supabase requests it. Then sign in.

If email confirmation is enabled, make sure the Supabase Auth URL configuration allows your Render site URL:
`https://bags-processing-app.onrender.com`

## 5. Verify cross-device sync

Create a test order on your PC, then sign in with the same account on your phone. The order should appear there. Changes and returns should sync because both devices read and write the same Supabase table under the same authenticated user.

## Notes

- Each order is tied to the signed-in Supabase user. Row Level Security is the database authorization boundary.
- Profile display name, workspace name, and theme remain browser-local preferences in this release.
- The previous localStorage orders are intentionally not migrated.
- Supabase Free projects may have platform-specific inactivity/usage limits; check your Supabase dashboard for current project status.
