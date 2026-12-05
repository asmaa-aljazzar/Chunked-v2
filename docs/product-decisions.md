# Product decisions

## Let visitors plan before signing up

**Decision.** The landing page will offer **Start your day**, which opens DAY at `/day`. Guests will use the same planner with a temporary plan kept in browser session storage. At signup, offer **Keep this plan** so guests can explicitly save it to their account.

**Why.** We want visitors to find out whether planning in chunks works for their own day before asking them to register. Keeping the plan through a refresh protects the work they have already done.

**How to check.** Observe whether first-time visitors find DAY, add a task without help, and understand when the temporary plan clears. Verify that the plan survives refresh and that retrying the signup import saves it only once.

**Delivery.** Connect signed-in accounts to DAY first. Guest planning follows the DAY tasks card so both use the same planner.

## Resume email verification after signing in

**Problem.** A user who registers in one browser and opens the verification email in another has no Chunked session in the second browser. Laravel used to redirect that browser to its own `GET /login`, which returned 405 because the backend login endpoint accepts `POST`.

**Decision.** Send signed-out visitors to React's login page. Laravel saves the original signed verification URL in the second browser's session as `url.intended`. After successful login, the backend checks that the saved URL starts with the configured Laravel verification prefix, removes it from the session, and returns it as `verification_url`. Removing it lets the verification controller's intended redirect fall back to DAY. Ordinary login still returns `204 No Content`.

**Status.** The guest redirect and login response are in place. React still needs to open `verification_url` when the login response includes it. Laravel then validates the signed link against the signed-in account and redirects to DAY.

**How to check.** Register in one browser, open the email link in a second browser while signed out, and sign in with the same account. The expected result is that DAY opens after verification and `email_verified_at` contains a timestamp. A regular login should still work without a pending link.
