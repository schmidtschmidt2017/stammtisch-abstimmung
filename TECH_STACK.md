# Tech Stack

| Stack Layer | My Choice | Why This Choice? | Complexity Level | Status |
| --- | --- | --- | --- | --- |
| Frontend Framework | Next.js | React-basiert, dateibasiertes Routing, SSR/SSG, riesiges Ökosystem, sehr gut dokumentiert und KI-freundlich (Claude Code kennt den Stack gut), einfaches Deployment z. B. auf Vercel. | Medium | Decided |
| Frontend Styling | shadcn | Fertige, aber frei anpassbare Komponenten auf Basis von Radix UI + Tailwind CSS. Spart Entwicklungszeit im MVP, ohne dass man auf ein Design-Team angewiesen ist. Kostenlos, kein Lizenzaufwand. | Low | Decided |
| Backend | Next.js fullstack | Ein Repo, ein Deployment – API Routes/Server Actions statt separatem Backend-Service. Reduziert Komplexität für ein Hobby-Projekt mit begrenzter Zeit, reicht für die erwartete Nutzerzahl (~130) locker aus. | Medium | |
| Database Type | Supabase/PostgreSQL | Relationale DB passt zu strukturierten Daten (Vorschläge, Argumente, Bewertungen, Beziehungen dazwischen). PostgreSQL ist bewährt, Open Source und unterstützt komplexe Abfragen fürs Voting-Feature. | Medium | |
| Database Hosting | Supabase | Kostenloser Tier reicht für ein nicht-kommerzielles Hobby-Projekt mit ~130 Mitgliedern völlig aus. Kein eigenes Server-Management, dafür Dashboard, automatische Backups und Realtime-Funktionen inklusive. | Low | |
| Auth Solution | Supabase / Next auth | Supabase Auth deckt E-Mail/Passwort und OAuth ab und ist direkt an die Datenbank angebunden (Row Level Security). Minimaler Zusatzaufwand für Rollen-/Session-Verwaltung, kostenlos im MVP-Rahmen. | Low | |
| IDE / AI Tool | Claude Code Desktop | KI-gestützte Entwicklung direkt in der IDE beschleunigt Prototyping, Debugging und Refactoring. Passend für einen Einzelentwickler ohne Team, deckt den gesamten Next.js/Supabase-Stack ab. | Low | |
| Additional Tool | Docker, Jest | Docker sorgt für eine reproduzierbare Entwicklungs- und Testumgebung und erleichtert später das Deployment. Jest liefert automatisierte Unit-/Integrationstests – wichtig für Produktionsreife trotz Hobby-Charakter des Projekts. | Medium | |
