# Mangetsu Hub

![Mangetsu Hub](https://jakubwilk.pl/images/mangetsu-hub.png)

Prywatny hub aplikacji („mini-apek”) dla forum RPG Mangetsu. Jedno logowanie przez Discord daje dostęp do wszystkich
mini-apek, do których użytkownik ma rolę.

## Mini-apki

- **Poradniki** (`/tutorials`): czat, który odpowiada na pytania o zasady forum na podstawie jego poradników. Redaktorzy
  zarządzają bazą wiedzy, a administrator zatwierdza ich zmiany.
- **Planer postaci** (`/characters-planner`): plan rozwoju postaci krok po kroku, z kosztem w Punktach Doświadczenia
  i sposobami ich zdobycia. Postacie zapisują się tylko w przeglądarce.

Hub ma też panel administracyjny z rolami osobnymi dla każdej mini-apki oraz wspólne ogłoszenia.

## Stack

| Warstwa     | Technologia                                         |
| ----------- | --------------------------------------------------- |
| Frontend    | Next.js 16 (App Router), React, TypeScript          |
| UI          | shadcn/ui (Radix), Tailwind CSS v4                  |
| Backend     | Next.js Route Handlers, Auth.js                     |
| Baza danych | PostgreSQL z `pgvector` i `pg_trgm`, Prisma ORM     |
| AI          | modele językowe i embeddingi z API zgodnym z OpenAI |
| Testy       | Vitest                                              |

## Uruchomienie lokalne

```bash
cp .env.example .env.local         # 1. Zmienne środowiskowe (opisane w pliku)
docker compose up -d postgres      # 2. Lokalna baza danych
pnpm install                       # 3. Zależności
pnpm db:migrate                    # 4. Migracje
pnpm rag:load <zrzut.json>         # 5. Baza wiedzy ze zrzutu (treści nie ma w repozytorium)
pnpm dev                           # 6. Serwer deweloperski
```

| Polecenie                                            | Działanie                                      |
| ---------------------------------------------------- | ---------------------------------------------- |
| `pnpm test`, `pnpm test:watch`                       | testy                                          |
| `pnpm lint`, `pnpm lint:fix`                         | ESLint                                         |
| `pnpm format`, `pnpm format:check`                   | Prettier                                       |
| `pnpm build`, `pnpm start`                           | wersja produkcyjna                             |
| `pnpm rag:dump`, `rag:load`, `rag:embed`, `rag:eval` | baza wiedzy, opis w [spec/rag.md](spec/rag.md) |

## Dokumentacja

Działanie aplikacji opisuje [specyfikacja](spec/README.md), podzielona na tematy:

- [hub i mini-apki](spec/hub.md), [logowanie i dostęp](spec/access.md), [API, błędy i zdarzenia](spec/api-events.md)
- [baza wiedzy](spec/rag.md), [silnik czatu](spec/chat.md)
- [Poradniki](spec/apps/tutorials.md), [Planer postaci](spec/apps/characters-planner.md)

Otwarte zadania są w [PLAN.md](PLAN.md), a zasady pracy z kodem w [CLAUDE.md](CLAUDE.md).
