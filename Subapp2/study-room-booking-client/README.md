# Study Room Booking — React client

The client communicates with the independent ASP.NET Core API via the `/api` Vite proxy. See the [repository README](../../README.md) for setup, credentials and both applications.

```powershell
npm ci
npm run dev:all
npm run lint
npm run build
```

`npm run dev:all` starts the API and Vite. `npm run dev` starts only Vite; the API must already be running on port 5270.

## Source structure

- `api/`: HTTP client and resource-specific API services.
- `components/`: reusable presentation and form components.
- `context/`: authentication and session state.
- `hooks/`: shared React state and asynchronous behavior.
- `pages/`: route-level components and page styles.
- `styles/`: common component, layout and state styles; `index.css` holds base styles and design tokens.
- `types/`: API contracts and shared types.
- `utils/`: validation, date formatting, navigation and other pure helpers.

No backend project or database is bundled into the built client. The production build emits static files in `dist/`.
