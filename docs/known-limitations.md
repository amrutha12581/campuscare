# Known limitations

## Browser token storage

Campus Care keeps the JWT in memory during normal use and mirrors it to `sessionStorage` so a page reload in the same tab can restore the session. The token is cleared on logout, an API 401 response, and after a successful password change. The app never uses `localStorage`.

`sessionStorage` is readable by page JavaScript, so an XSS flaw could expose the token. React renders user-provided complaint titles, descriptions, and messages as text; the app does not use `dangerouslySetInnerHTML`. A later hardening option is an `httpOnly`, `Secure`, `SameSite` cookie, which would require coordinated backend cookie, CSRF, and CORS changes.
