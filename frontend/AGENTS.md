# Frontend rules

- Follow frontend/DESIGN.md exactly (tokens, layout, copy, states). Colours and sizes come from tokens, never hard-coded hex values in components.
- Stack: React + JavaScript, Vite, Tailwind, React Router, Axios, TanStack Query, lucide-react. No TypeScript. No new UI libraries without asking.
- Unknown or null values show 'Not available' (never 0, blank or a dash). Always show the measurement basis and the data source. Missing allergen data reads 'Allergen information not available' and never implies allergen-free or safe.
- Never use the words safe, healthy, harmful, toxic or allergen-free in the UI. No scores, stars or grades.
- API calls live only in src/services, queries in src/hooks. Mock data in src/mocks must match the API response shapes exactly.
- Handle loading, empty, not found, stale, error and partial-data states.
- Accessible and responsive: 44px touch targets, visible focus, labelled inputs, contrast at least 4.5:1, check 360, 390, 768, 1280 and 1440 px.
- Run lint, tests and build before finishing. Never run git commit or git push. Finish by listing suggested commits (type(scope): message) that fit the commit budget given in the task.
