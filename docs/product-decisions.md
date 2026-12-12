# Product decisions

## Let visitors plan before signing up

**Decision.** The landing page will offer **Start your day**, which opens DAY at `/day`. Guests will use the same planner with a temporary plan kept in browser session storage. At signup, offer **Keep this plan** so guests can explicitly save it to their account.

**Why.** We want visitors to find out whether planning in chunks works for their own day before asking them to register. Keeping the plan through a refresh protects the work they have already done.

**How to check.** Observe whether first-time visitors find DAY, add a task without help, and understand when the temporary plan clears. Verify that the plan survives refresh and that retrying the signup import saves it only once.

**Delivery.** Connect signed-in accounts to DAY first. Guest planning follows the DAY tasks card so both use the same planner.

## Verify email before signing in

**Problem.** The old verification link required a signed-in session. Opening it in another browser could send the user to Laravel's login endpoint and show a 405.

**Decision.** Signup shows **Check your inbox** and leaves the user signed out. Laravel rejects sign-in attempts until the account's email is verified. A valid signed link verifies the email in either browser. If the browser has a matching, unexpired registration session, Laravel signs the user in and opens DAY. Otherwise it opens React's sign-in page.

**Error handling.** Expired or invalid links and links for deleted accounts open a page explaining that the verification link is invalid or has expired. Users can request a fresh link while signed out from the error page or the inbox page. The resend request returns the same confirmation for unknown, verified, and unverified addresses and limits repeated requests. Visual polish is deferred to the frontend phase.

**How to check.** Register with a fresh account and confirm that sign-in is blocked before verification. Open the email link in the registration browser and confirm DAY opens automatically. Repeat with a new account and open the link in a second browser. Confirm it goes to sign-in and that signing in opens DAY.
