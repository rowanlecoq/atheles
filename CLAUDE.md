# atheles — Claude Code instructions

## Git workflow

- **Push changes to the `staging` branch by default** — never push directly to `main` unless explicitly asked.
- Vercel will auto-create a preview deployment for `staging`; share the preview URL with the user to review.
- Only push to `main` when the user confirms the preview looks good.
- Commit messages should be concise and describe the why, not the what.
