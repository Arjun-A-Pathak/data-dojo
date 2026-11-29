# Fix expired confirm-email / login

## 1. Confirm the user without the email link

1. Open Supabase → **Authentication** → **Users**
2. Click `arjunpathak2018@gmail.com`
3. Use **Confirm user** / **Confirm email** (three-dot menu if needed)
4. Do **not** use old inbox links (`otp_expired`)

## 2. Turn off Confirm email (local / practice apps)

1. **Authentication** → **Providers** → **Email**
2. Disable **Confirm email**
3. Save

## 3. Fix redirect URLs (Vite is :5173, not :3000)

1. **Authentication** → **URL Configuration**
2. **Site URL:** `http://localhost:5173`
3. **Redirect URLs** add:
   - `http://localhost:5173/**`
   - `http://localhost:5173`
4. Save

## 4. Log in

Open `http://localhost:5173` → **Log in** (not Sign up) with your password.

If password unknown: delete the user in Authentication → Users, then **Sign up once** (with Confirm email off).
