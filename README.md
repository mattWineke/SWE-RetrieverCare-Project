# Retriever CARE — UI prototype

Independent React + TypeScript + Vite interface on the ui branch. This is not integrated with the SQL or API branches.

## Run locally

Node 20.19+ or 22.12+ is required by Vite 8.

    npm ci
    npm run dev

Open the local address printed by Vite (normally http://localhost:5173/).

Run npm run build and npm run lint to validate.

## Screens

- Demo-only login with client-side role simulation (admin/staff/leader)
- Dashboard with range filters, sample walk-in charts, screening and case statistics, Save a Swipe figures, metric explanations and CSV export
- Student Stories (in-memory only)
- Weekly Data Entry (in-memory only; NOT saved to MySQL)
- Messages placeholder

The demo credentials shown on the login screen are NOT real authentication. Do not enter real student information. All displayed dashboard numbers are invented UI samples from data/mockData.ts.

## Integration

Our SQL functions provide weekly requests, unique students, food pounds, semester summaries and latest sync status. They do not directly provide daypart walk-ins, screenings, resolved cases or Save a Swipe metrics. Those require new approved data sources and API contracts.

Lewis's FastAPI branch remains separate and is NOT connected to this UI. Do not assume its placeholder forecast gives real predictions. Integration must add authentication, loading and error handling, server-side authorization and approved hosting. Preserve branch ownership.

The Figma PDF is included as a reference; this is a prototype, not a pixel-perfect copy.
