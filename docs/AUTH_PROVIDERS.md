# Hosted authentication preparation

Production uses privately issued reviewer accounts. Vercel Preview for v1.2 is disconnected from Supabase. Local and CI stacks use the disposable Supabase mail catcher. The browser-only `/demo` uses fictional data, one active simulation at a time, and no cookies or server-side mutations.

## Zero-cost options

| Option | Fit and limitations |
| --- | --- |
| Supabase built-in SMTP | Useful for team testing. It delivers to project team addresses, with a default limit of two emails per hour. [SMTP restrictions](https://supabase.com/docs/guides/auth/auth-smtp) |
| Resend Free with Supabase custom SMTP | The free tier offers the SMTP relay and a 100-message daily limit. Production delivery needs a verified sender domain. Use an already-owned domain with DNS access to stay at zero cost. [Pricing](https://resend.com/pricing) · [Domain requirements](https://resend.com/docs/dashboard/domains/introduction) |
| Google OAuth through Supabase | Supports web sign-in with server-side PKCE. Configure a Google consent screen, a dedicated web client and the exact Supabase callback URL. Review identity linking and account creation with an explicit redirect allowlist. Email-password recovery still depends on SMTP. [Supabase Google provider](https://supabase.com/docs/guides/auth/social-sign-in/auth-google) |
| Cloudflare Turnstile Free | The app renders a public site key when configured. Supabase Auth validates challenge tokens using a server-side provider secret. [Turnstile plans](https://developers.cloudflare.com/turnstile/plans/) · [Supabase CAPTCHA](https://supabase.com/docs/guides/auth/auth-captcha) |

## Approval gate

1. Verify custom SMTP and DNS sender authentication on a separate non-production stack. Send signup and recovery mail to addresses outside the project team. Check delivery, expiry, reuse and redirects. Keep credentials in the provider settings.
2. Install the Turnstile secret in Supabase Auth and restrict the site key to the verification hostname. Check missing, invalid, expired and reused tokens at both the app and Supabase Auth endpoints. Test sign-in, registration and recovery. Verify [Auth rate limits](https://supabase.com/docs/guides/auth/rate-limits) against provider quotas and the existing booking abuse limits.
3. After verification and owner approval, set `EXPERTHUB_PUBLIC_EMAIL_VERIFIED=true` and `EXPERTHUB_TURNSTILE_SITE_KEY`, remove the reviewer-only app restriction and enable signup in the authorized Supabase Auth project. Supabase must enforce signup and CAPTCHA policy for direct API clients. Use a separate stack for provider verification.
4. On abuse, provider failure or quota exhaustion, disable Supabase public signup and restore `EXPERTHUB_REVIEWER_ONLY=true`. Keep the CAPTCHA site key configured when Supabase still requires CAPTCHA for reviewer sign-in. Verify that register and recovery forms are inaccessible.

Google OAuth remains inactive. Validate a dedicated server-side PKCE callback, provider cancellation, duplicate email handling, redirects and the default customer role before adding it. Keep privileged account provisioning separate.
