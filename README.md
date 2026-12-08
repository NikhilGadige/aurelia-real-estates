# Aurelia Private Residences

A fictional twin-tower residential development with an interactive residence finder. The Next.js frontend uses React Three Fiber and Three.js. A separate Bun and Elysia API sends viewing requests via Nodemailer over SMTP.

[Live demo](https://frontend-one-fawn-72.vercel.app/) · [Booking API health](https://aurelia-booking-api.vercel.app/health)

## Run locally

Install Node.js 22 or later and Bun. Open two terminals from the project root.

```sh
cd backend
cp .env.example .env
bun install --frozen-lockfile
bun run dev
```

```sh
cd frontend
cp .env.example .env.local
npm ci
npm run dev
```

PowerShell users can use `Copy-Item` in place of `cp`. Open [the frontend](http://localhost:3000) and check [API health](http://localhost:3001/health).

## Environment variables

| Project | Variable | Value |
| --- | --- | --- |
| Frontend | `NEXT_PUBLIC_API_URL` | Public API origin, such as `http://localhost:3001` |
| Backend | `PORT` | Local default `3001`, or the port supplied by the host |
| Backend | `FRONTEND_ORIGIN` | Comma-separated exact frontend origins, with no trailing slash |
| Backend | `SMTP_HOST` | SMTP provider hostname, such as `smtp.gmail.com` |
| Backend | `SMTP_PORT` | SMTP provider port, defaults to `465` |
| Backend | `SMTP_USER` | Sending mailbox address |
| Backend | `SMTP_PASS` | SMTP app password for the sending mailbox |
| Backend | `BOOKING_TO` | Mailbox that receives viewing requests |
| Backend | `SEND_CONFIRMATION` | Set to `true` to email visitors a receipt. Off by default |

For Gmail, enable two-step verification and create an app password in [Google Account settings](https://myaccount.google.com/apppasswords). Store it in the backend environment. Real environment files are ignored by Git and excluded from the backend Docker build context. Only the public API origin is exposed in the frontend.

## Experience and assets

- The architectural rendering in `frontend/public/aurelia-dusk.webp` was generated with OpenAI image generation for this project and compressed to WebP. It loads as the opening view.
- **Explore in 3D**, the floor picker, and the lighting controls open the live model. The towers, grounds, landscaping, and highlighted floors use original procedural Three.js geometry. Instancing batches repeated facade and landscape geometry.
- The floor overview and labeled apartment plans are original HTML and CSS diagrams. Unit details and availability are illustrative. The bedroom and living/kitchen tours are original furnished Three.js scenes, with drag or arrow-key look-around from a fixed viewpoint.
- The site uses system fonts. There are no third-party model, photograph, texture, or font downloads.

The booking form submits JSON to Elysia at `POST /booking`. The API validates the request, limits submissions in memory, and forwards it from the authenticated mailbox with the visitor's email as the reply-to. The selected residence is included when the request starts from an apartment plan or tour. A successful request means the SMTP relay accepted the message. The team still needs to confirm the appointment.

## Publish and deploy

1. Create a **Vercel backend project** with root directory `backend`. The Elysia app is exported from `index.js`, and `vercel.json` selects the Elysia preset and the Bun runtime. The Hobby plan supports this personal demo within its free usage limits and allows Gmail SMTP on port 465. [Elysia on Vercel](https://vercel.com/docs/frameworks/backend/elysia) · [Vercel SMTP rules](https://vercel.com/kb/guide/serverless-functions-and-smtp) · [Hobby limits](https://vercel.com/docs/plans/hobby)
2. In the backend project's Production environment, set `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=465`, `SMTP_USER`, `SMTP_PASS`, `BOOKING_TO`, and the desired `SEND_CONFIRMATION` setting. Store the Gmail app password as a secret. Deploy the backend and check `/health` for `{"ok":true}`.
3. In a separate **Vercel frontend project**, select the Next.js preset and root directory `frontend`. Set its Production `NEXT_PUBLIC_API_URL` to the backend's HTTPS origin, without `/health` or a trailing slash, then deploy. Redeploy the frontend whenever this variable changes. [Vercel root directories](https://vercel.com/docs/monorepos) · [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
4. Set the backend's `FRONTEND_ORIGIN` to the exact live frontend origin, such as `https://<project>.vercel.app`, without a trailing slash. Deploy it again if this variable changed. Submit a viewing request from the live site and check the `BOOKING_TO` inbox.

For container hosting, build the Dockerfile with `backend` as the build context and configure the same backend environment variables. The container listens on `PORT`. Use a host that allows outbound SMTP on port 465. [Render SMTP rules](https://render.com/articles/can-i-send-email-over-smtp-from-render)

## Submission checks

- Orbit and zoom the building, select a floor from each tower, and confirm the matching slab is highlighted. Try all three lighting presets.
- Open a floor, select a residence by hover or tap, check its availability and dimensions, then open its apartment plan.
- Switch between the two rooms and drag or use the arrow keys in the tour.
- Run `npm run build` in the frontend. Check both viewport sizes and the booking form's success and error states.
- Record the public repository and live frontend URLs after publishing. Verify real delivery from the live site before handing it in.
