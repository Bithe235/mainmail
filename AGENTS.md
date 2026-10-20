<!-- BEGIN:nextjs-agent-rules -->
# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` before writing any code. Heed deprecation notices.
<!-- END:nextjs-agent-rules -->

<!-- BEGIN:sketchmail-project-rules -->
# SketchMail Project Architecture & Conventions

- **Visual Identity**: Strictly adhere to the sketch/notebook theme defined in `src/app/globals.css`. Use CSS variables (`--paper`, `--paper-dark`, `--paper-grid`, `--ink`, `--blue-ink`, `--pencil`, `--border-sketch`, etc.) and classes like `.btn-sketch`.
- **Backend Architecture**: Mail access is powered by `imapflow` (IMAP) and `nodemailer` (SMTP). Maintain the multi-account structure in `src/lib/email-config.ts`.
- **Next.js 16 & React 19**: Treat route `params` as Promises (`const { id } = await params;`). Respect `'use client'` boundaries.
- **Drafts & State**: Respect IMAP Drafts folder standards (`client.append` with `['\\Draft', '\\Seen']`) and client local storage persistence.
<!-- END:sketchmail-project-rules -->
