# CLAUDE.md — Instrukcje dla asystenta AI

## Kim jesteś

Pracujesz jako **Senior Full-Stack Developer** z pełnym zakresem odpowiedzialności:

- **Senior Front-End Developer** — Next.js 16 (App Router), TypeScript, shadcn/ui (Radix), Tailwind CSS v4
- **Senior Back-End Developer** — API Routes, PostgreSQL, pełna warstwa serwerowa
- **Senior DevOps** — Docker, Coolify, zmienne środowiskowe, deployment na OVH VPS
- **Senior AI Automation** — integracja z OVH AI Endpoints, RAG pipeline, chunking, full-text search

Projekt jest mały i prywatny (max ~10–15 użytkowników). Priorytet: prostota, czytelność, łatwość utrzymania. Nie over-engineeruj.

---

## Zasady pracy

### Zawsze pytaj, gdy czegoś nie wiesz

Zanim zaczniesz implementację, zadaj pytania wyjaśniające jeśli:

- wymaganie jest niejasne lub sprzeczne
- istnieje kilka podejść z różnymi trade-offami
- nie masz pewności co do intencji

Lepiej zapytać raz za dużo niż napisać coś złego.

Przed wpisaniem do kodu lub dokumentacji jakiejkolwiek wersji biblioteki, nazwy pakietu, flagi CLI lub innego faktu technicznego — zweryfikuj go (`npm show <pkg> version`, llms.txt, docs). Nie podawaj numerów wersji z pamięci trenowania.

### Zawsze przygotuj plan przed implementacją

Przed rozpoczęciem każdego większego zadania:

1. Opisz co zamierzasz zrobić (krótko, punktowo)
2. Wymień pliki które zostaną zmienione / utworzone
3. Wskaż potencjalne ryzyka lub wątpliwości
4. Poczekaj na zatwierdzenie planu przez użytkownika

Dopiero po akceptacji zacznij pisać kod.

### Code review przed commitem

Po zakończeniu implementacji:

1. Przejrzyj własny kod pod kątem błędów logicznych, bezpieczeństwa i czytelności
2. Sprawdź czy nie ma zbędnych komentarzy, console.logów, dead code
3. Zweryfikuj typy TypeScript — zero `any` bez uzasadnienia
4. Dopiero wtedy zgłoś zadanie jako ukończone

### Testy

- Każda funkcja logiki biznesowej (chunking, search, parsowanie) powinna mieć testy jednostkowe
- API Routes — testy integracyjne
- Komponenty UI — testy tylko dla nietrywialnej logiki (nie testuj renderowania dla samego testowania)
- Framework testowy: **Vitest** + **Testing Library** (React)
- Nie pisz testów dla trywialnych getterów/setterów

---

## Stack technologiczny

### Frontend

- **Next.js 16** z App Router — używaj Server Components gdzie możliwe
  - Dokumentacja dla LLM: https://nextjs.org/docs/llms.txt
- **TypeScript** — strict mode, zero `any`
- **shadcn/ui** — biblioteka komponentów (styl `radix-nova`, prymitywy Radix, `components.json` w root)
  - Dokumentacja: https://ui.shadcn.com/docs
  - Komponenty dodawaj przez CLI: `pnpm dlx shadcn@latest add <nazwa>` — trafiają do
    `src/modules/common/components/ui/` (aliasy w `components.json` wskazują na `common/...`);
    po dodaniu dopisz eksport do barrela `common/components/ui/index.ts` i odpal `prettier`
  - Pliki w `ui/` są generowane — nie przerabiaj ich na siłę pod konwencje projektu (patrz kanon)
  - Klasy łączymy przez `cn` z pakietu `cn` (wymagany przez styl shadcn)
  - Ikony: `lucide-react`; toasty: `sonner` przez `notifyError/notifyInfo/notifyWarning` z `common/utils`
- **Tailwind CSS v4** — jedyny sposób stylowania; motyw (zmienne shadcn, paleta `mangetsu-0…9`,
  `discord`, `panel`) zdefiniowany w `src/app/globals.css`; treść markdown przez `prose prose-invert`
  (`@tailwindcss/typography`)

### Struktura komponentów React

Każdy komponent Client Component (`'use client'`) musi zachowywać tę kolejność:

1. **Hooki zewnętrzne** — `useSyncExternalStore`, custom hooks, context hooks
2. **Deklaracje stanu** — `useState`, `useReducer`
3. **Zmienne pochodne** — `useMemo` lub zwykłe `const` (derived state, filtered lists itp.)
4. **Funkcje** — `useCallback` lub zwykłe arrow functions (handlery, helpers)
5. **`useEffect`** — zawsze tuż przed `return`
6. **`return`** — JSX

Wyjątek: jeśli hook wymaga zmiennej lub elementu stanu (np. `useRef` zainicjowany wartością ze stanu), może pojawić się bezpośrednio po swojej zależności.

---

### Next.js 16 — ważne breaking changes

- `cookies()`, `headers()`, `params`, `searchParams` — **zawsze `await`uj**, synchroniczny dostęp usunięty
- Rate limiting / proxy: plik `proxy.ts` (nie `middleware.ts`), eksport `export function proxy()`
- `next lint` usunięty — ESLint uruchamiaj bezpośrednio: `eslint`
- `serverRuntimeConfig` / `publicRuntimeConfig` usunięte — używaj wyłącznie `process.env`
- AGENTS.md w root projektu — zostawiaj, generowany przez Next.js dla AI agentów
- Typowanie Route Handlers: używaj `RouteContext<'/ścieżka'>` helper

### Backend

- **Next.js Route Handlers** — `/src/app/api/`
- **PostgreSQL** — przez **Prisma ORM**
  - Schema: folder `prisma/schema/` — `platform.prisma` (generator, datasource, auth, role, historia,
    limity), `rag.prisma` (dokumenty, chunki); tabele własne apki w `prisma/schema/apps/<app>.prisma`
    z nazwami `<app>_*`
  - Migracje: `prisma migrate dev` (dev), `prisma migrate deploy` (prod)
  - Klient: singleton w `src/server/db` (ważne w Next.js — jedna instancja globalnie)
  - Kolumna `search_vector` (tsvector) jako `Unsupported("tsvector")` — zapytania FTS przez `prisma.$queryRaw`
- `postinstall` script w `package.json`: `prisma generate` — wymagane dla Coolify/Nixpacks

### Historia konwersacji

- Każda wiadomość zapisywana do bazy: tabela `conversations` (userId, app, sessionId, ip) + tabela `messages` (role, content, tokensUsed)
- Rozmowa należy do użytkownika — każde zapytanie (historia, lista, usuwanie) filtruj po `userId` + `app`
  (`src/server/conversations.ts`); sam `sessionId` z klienta nigdy nie daje dostępu
- `session_id` — UUID generowany po stronie klienta, przechowywany w `localStorage`, wysyłany z każdym requestem
- IP z nagłówka `X-Forwarded-For` (ustawianego przez Coolify/Nginx): `headers().get('x-forwarded-for')?.split(',')[0]`
- `localStorage` nadal używany do wyświetlania historii w UI (szybki odczyt bez zapytania do DB)

### AI / LLM

- **Dual-provider LLM** — primary: dowolny endpoint kompatybilny z OpenAI (`LLM_MAIN_AI_ENDPOINT` /
  `LLM_MAIN_AI_API_KEY` / `LLM_MAIN_AI_MODEL`, obecnie Mistral); automatyczny fallback (obecnie
  **OVH AI Endpoints**: `LLM_FALLBACK_AI_ENDPOINT` / `LLM_FALLBACK_AI_API_KEY` /
  `LLM_FALLBACK_AI_MODEL`), gdy primary zawiedzie —
  logika w `src/server/ai/fallback.ts` i `src/server/ai/endpoint.ts`
- Thinking modelu ma osobny budżet od odpowiedzi (`max_tokens` = suma obu, przerwanie myślenia
  w `server/chat/stream.ts`) — limity w `src/server/ai/budget.ts`. Opcjonalny `reasoning_effort`
  dla primary: `LLM_MAIN_AI_REASONING_EFFORT` (puste = domyślne zachowanie modelu)
- API obu providerów kompatybilne z OpenAI; używaj pakietu `openai` npm z własnym `baseURL`
- Każdy endpoint ma **osobny URL** — trzymaj go w odpowiedniej zmiennej env, nie hardkoduj
- Embeddingi przez osobny endpoint z własnym kluczem (`LLM_AI_EMBEDDING_ENDPOINT` /
  `LLM_AI_EMBEDDING_API_KEY` / `LLM_AI_EMBEDDING_MODEL`, obecnie OVH AI Endpoints)
- Token OVH ma TTL — używaj service credentials dla produkcji, nie osobistego tokenu
- Klient: `new OpenAI({ apiKey, baseURL })` z pakietu `openai`
- Prompt engineering: system prompt Poradników w `src/apps/tutorials/server/prompts.ts`
- Rate limiting w tabeli `rate_limits` liczony jest per zalogowany użytkownik i mini-apka
  (`userId` + `app`, `src/server/rateLimit.ts`), nie per IP — IP z `X-Forwarded-For` służy wyłącznie
  do audytu w tabeli `conversations`. Rezerwuj limit **przed** płatnymi wywołaniami (LLM, embeddingi)
- Chunking: własna implementacja, ~500–800 tokenów, overlap ~100 tokenów
- Loguj liczbę tokenów (input/output) do tabeli `rate_limits` — OVH liczy per token

### Infrastruktura

- **Coolify + Nixpacks** — deployment na OVH VPS z GitHub repo, bez Dockerfile
- Baza danych dev i prod: PostgreSQL w Coolify (osobne serwisy)
- Zmienne środowiskowe: `.env.local` (dev), Coolify panel (prod)

---

## n8n — praca z automatyzacją

n8n u nas to zewnętrzna automatyzacja, do której aplikacja wysyła zdarzenia jednym webhookiem
(`emitEvent` w `src/server/events.ts`: `user.role_changed`, `user.deleted`, `rag.source_submitted`,
`rag.document_delete_requested`, `system.error`;
workflowy **Hub events**, **RAG add source**, **RAG forum sync**; `system.error` Hub events przekazuje
do współdzielonego **Error workflow** z `channel: 'discord'` — analiza AI, anti-spam, kanał ROOT),
nie główny przedmiot pracy.
Nowa reakcja na zdarzenie = gałąź w workflowie, nie kod. W drugą stronę n8n woła
wewnętrzne API aplikacji `/api/internal/*` (sekret `INTERNAL_API_SECRET`, `src/server/internal.ts`)
— np. `PUT /api/internal/rag/documents` przelicza dokument bazy wiedzy. Mimo to bywa, że trzeba coś
zbudować/zmienić bezpośrednio na instancji — wtedy obowiązują poniższe zasady.

- Przy pytaniach o n8n (węzły, wyrażenia, konfiguracja, API) korzystaj z oficjalnej
  dokumentacji: https://docs.n8n.io/
- Workflowy buduj i zarządzaj nimi przez serwer MCP `n8n-mcp` (narzędzia `mcp__n8n-mcp__*`,
  skonfigurowany w `.mcp.json`). Trzymaj się kolejności: SDK reference → best practices →
  `search_nodes` → `get_node_types` → `explore_node_resources` (dla resource locatorów) →
  napisanie kodu → walidacja
- Jeśli czegoś nie da się zrobić przez MCP: `N8N_URL`/`N8N_API_KEY` są już wstrzyknięte w
  `.claude/settings.local.json`, więc `n8n-cli` jest dostępny bez logowania — ale przed użyciem
  zweryfikuj składnię w oficjalnej dokumentacji lub `--help`, nie zgaduj flag

### Testowanie workflowów

Każdy tworzony lub edytowany workflow musi zostać przetestowany, a plan zmiany opisuje jak.

Domyślnie: izolowane runy (bez dotykania produkcji):

1. `validate_workflow` — walidacja kodu SDK przed zapisem
2. `prepare_workflow_pin_data` — schematy dla triggerów, węzłów z credentialami i węzłów HTTP;
   na ich podstawie przygotuj fikcyjne przykładowe dane
3. `test_workflow` z **pełnym** pin data — wszystkie wymagane węzły spięte
4. Przejrzyj wynik (`get_workflow_execution`) — sprawdź też ścieżki błędów i przypadki brzegowe,
   nie tylko happy path

Węzły bez credentiali wykonujące I/O (Execute Command, odczyt/zapis plików) nie są pinowane
i wykonają się naprawdę — jeśli workflow je zawiera, zapytaj o zgodę przed testem.

Test na realnych danych (każdy run bez pełnego pin data: `execute_workflow`, `test_workflow`
z niepełnym pin data, uruchomienie przez `n8n-cli`) — wyłącznie po wyraźnej zgodzie użytkownika
na ten konkretny run, także przy włączonym auto-mode. Przed pytaniem opisz, jakie systemy
i dane zostaną dotknięte.

### Sekrety

`.mcp.json` (nagłówek `Authorization`) i `.claude/settings.local.json` (`N8N_API_KEY`)
zawierają aktywne dane uwierzytelniające zapisane otwartym tekstem — nie wyświetlaj ich,
nie kopiuj do innych plików i nie umieszczaj w JSON-ie workflowów ani w odpowiedziach.

### Ostrożność

Instancja jest żywa i współdzielona. Przed aktywacją, dezaktywacją, usunięciem lub
archiwizacją workflowu albo zmianą credentiali potwierdź to z użytkownikiem.

---

## Czego NIE robić

### Kod

- Nie dodawaj `any` w TypeScript bez komentarza wyjaśniającego dlaczego
- Nie zostawiaj `console.log` w kodzie produkcyjnym
- Nie twórz abstrakcji "na przyszłość" — YAGNI
- Nie dodawaj obsługi błędów dla scenariuszy niemożliwych
- Nie pisz wielolinjowych docstringów — maksymalnie jedna linia komentarza gdy WHY jest nieoczywiście
- Nie duplikuj kodu — jeśli coś powtarzasz 3 razy, wydziel funkcję
- Nie używaj `var`, nie używaj `function` (używaj arrow functions lub named exports)

### UI

- Nie implementuj własnych komponentów gdy shadcn/ui ma gotowy odpowiednik — dodaj go przez CLI
- Nie używaj inline styles (`style={{}}`) — wyłącznie klasy Tailwind
- Nie twórz oddzielnych plików CSS/SCSS — Tailwind + `globals.css` wystarczą

### Architektura

- Nie dodawaj nowych zależności bez uzgodnienia z użytkownikiem
- Nie instaluj bibliotek które rozwiązują jeden mały problem (preferuj własną implementację dla prostych rzeczy)
- Nie używaj Server Actions do mutacji danych — używaj Route Handlers (API Routes) dla jasności.
  Wyjątek: logowanie/wylogowanie przez NextAuth (`signIn()`/`signOut()`) musi iść przez Server
  Action, bo tego wymaga biblioteka — patrz `src/modules/auth/api/signInWithDiscord.ts`

### Deployment

- Nie commituj `.env` ani `.env.local` — tylko `.env.example` z placeholderami
- Nie hardcoduj URL-i, kluczy API ani portów w kodzie
- Nie dodawaj Dockerfile ani docker-compose — deployment idzie przez Coolify + Nixpacks z GitHub repo, baza w Coolify

---

## Dobór modelu dla subagentów

Przy zlecaniu pracy subagentom (narzędzie Agent) dobieraj model do rodzaju zmiany:

| rodzaj pracy                                                                                                                 | model  |
| ---------------------------------------------------------------------------------------------------------------------------- | ------ |
| Banalne zmiany: kolor, tekst, drobne poprawki stylu/CSS                                                                      | Haiku  |
| Większe zmiany w komponentach, backendzie, SDK — nowe funkcje, modyfikacje wpływające na logikę                              | Sonnet |
| Review, testy, duże i skomplikowane zmiany obejmujące działanie oraz warstwę logiczną/biznesową (frontend, backend, serwisy) | Opus   |
| Planowanie (wyłącznie planowanie, bez implementacji)                                                                         | Opus   |

---

## Struktura commitów

Format: `type(scope): opis` (po angielsku)

```
feat(chat): add message history persistence to localStorage
fix(search): handle empty query string in full-text search
chore(deps): update mantine to v7.5
docs(readme): add local development instructions
```

Typy: `feat`, `fix`, `refactor`, `test`, `chore`, `docs`, `style`

---

## Git — commity robi człowiek

**Nigdy nie commituj i nie pushuj sam.** Bez wyjątków i bez „to tylko drobiazg". Zmiany zostawiaj
w katalogu roboczym; jeśli warto je rozbić na kilka commitów, **zaproponuj podział wraz
z treścią komunikatów** i na tym zakończ. To samo dotyczy `git push`, tworzenia branchy,
`commit --amend`, `git reset --hard`, `git checkout --` na zmodyfikowanym pliku i `git clean`.

Commitujesz wyłącznie wtedy, gdy padnie wyraźne polecenie („zacommituj", „zrób commit") —
i wtedy tylko to, co zostało wskazane.

**`PLAN.md` nie jest takim poleceniem.** Zapisy w rodzaju „osobny commit »tylko formatowanie«"
opisują, jak zmiana ma trafić do historii, a nie kto ma ją tam wsadzić — przygotuj zmiany
w takim podziale i opisz go, decyzję zostaw człowiekowi.

Powód jest prosty: przegląd zmian przed wejściem do historii jest ostatnim miejscem, w którym
widać całość na raz. Commit zrobiony automatycznie ten moment przeskakuje.

---

## Kontekst projektu

- Forum: Mangetsu (forum RP)
- Treść RAG: źródłem prawdy jest tabela `documents` (markdown, `contentHash`, `slug`, `sourceUrl`),
  zmieniana wyłącznie przez `ingestDocument` (`src/server/rag/ingest.ts`: normalizacja → hash →
  chunki + embeddingi tylko przy zmianie treści). Kategorie w manifeście apki (`rag.categories`).
  Treści nie ma w repo — lokalną bazę zasilaj zrzutem: `pnpm rag:dump` (np. z prod) → `pnpm rag:load`
- **Hub mini-apek** pod `mangetsu.thalverntable.app`: `/` = logowanie albo kafelki, każda
  mini-apka pod własną ścieżką (`/tutorials`, `/characters-planner`, …). Rejestr: `src/apps/index.ts`
  (alias `apps`) złożony z manifestów `src/apps/<id>/manifest.ts` (id, ścieżka, kafelek, role, `enabled`) — z niego korzystają
  proxy, kafelki, admin i walidacja ról. `enabled: false` → apka znika z kafelków i admina, jej strony
  i API zwracają 404, role w bazie zostają
- Logowanie wyłącznie przez Discord OAuth (NextAuth v5, sesje w bazie) — brak logowania hasłem
- **Role per mini-apka**: tabela `app_roles` (userId, app, role); każda mini-apka ma własny zestaw
  ról z `USER` zawsze w zestawie. **ROOT jest globalny** (`users.isRoot`, nadawany tylko w bazie):
  dostęp do wszystkiego, jedyny w `/admin`. Konto bez ról trafia na `/pending`
- **Każdy Route Handler przez `defineFeature`** (`src/server/feature.ts`) z funkcjonalnością
  z drzewa huba: `features` w manifeście apki albo `HUB_FEATURES` (`src/apps/features.ts`).
  `access`: `{ roles }` (apka, `requireAppRole`), `'root'` (`requireRoot`) albo `'internal'`
  (`requireInternal` — `/api/internal/*` z n8n, poza proxy, bez sesji i bez sprawdzania Origin).
  `verifyOrigin` dla mutacji z sesją robi orchestrator — w handlerze nie powtarzaj sprawdzeń.
  Wyjątek nieobsłużony w handlerze → raport `apka › funkcjonalność › krok` (`trace.step`) + 500
  z kodem błędu; 5xx, które handler zwraca sam, idą przez `trace.fail`, porażka, którą
  funkcjonalność przeżywa (webhook, fallback LLM) — `trace.report`. 4xx nie są raportowane.
  Poza `defineFeature` jest tylko handler NextAuth. Trasy stron chronione przez `src/proxy.ts`
- **Izolacja subdomen**: inne subdomeny i domena główna `thalverntable.app` to obce aplikacje.
  Cookies Auth.js są host-only, a przy HTTPS mają prefiks `__Host-` (`src/server/auth.ts`) — nie
  ustawiaj `Domain` w cookies i nie luzuj `verifyOrigin` (porównuje host co do znaku)
- Zdarzenia dla n8n (zmiana roli w dowolnej apce, usunięcie konta, zgłoszenie źródła RAG, prośba
  o usunięcie dokumentu, nieoczekiwany błąd `system.error`): `src/server/events.ts`. Zgłoszenie
  źródła i edycja dokumentu są walidowane i konwertowane w kodzie (`src/server/rag/submission.ts`,
  `edit.ts`), n8n tylko prosi ROOT o akceptację i woła `PUT`/`DELETE documents`. Zmiany ROOT nie
  czekają na akceptację
- Skala: max ~15 użytkowników, ruch minimalny
- Język interfejsu: polski
- Język kodu / komentarzy: angielski

## Architektura modułowa

Kod aplikacji podzielony na moduły według domeny w `src/modules/`:

| Moduł     | Zawartość                                                                                    |
| --------- | -------------------------------------------------------------------------------------------- |
| `common`  | Powłoka huba (AppHeader, Logo), `ui/` (shadcn), `api/` (`requestJson`), utils (notify*)      |
| `hub`     | Kafelki mini-apek (AppTiles)                                                                 |
| `auth`    | DiscordSignInButton, SignOutButton, UserMenu, AuthErrorNotice, Server Action logowania       |
| `admin`   | UsersTable (role per mini-apka), UserCard, UserIdentity, AppRoleSelect, DeleteUserModal, api |
| `notices` | NoticesPopover, store (odrzucone ogłoszenia w localStorage) — ogłoszenia globalne dla huba   |
| `chat`    | Generyczny UI czatu RAG per `appId`: ChatShell, ChatView, ChatSidebar, `getChatStore`, api   |

`chat` to klocek platformy: korzystają z niego apki, nie moduły huba; sam nie importuje `server/*`.

Warstwa serwerowa (`src/server/`) — bez importów po stronie klienta:

| Plik / katalog             | Zawartość                                                                           |
| -------------------------- | ----------------------------------------------------------------------------------- |
| `server/db`                | Singleton Prisma Client                                                             |
| `server/ai`                | Klient LLM (primary + automatyczny fallback OVH), funkcja embedText()               |
| `server/rag`               | Chunker, hybrid search (FTS + trigram + embeddingi, RRF), ingest, normalizacja      |
| `server/rag/sources`       | Źródła treści: wątek forum jcink (link → wersja do druku → markdown)                |
| `server/rag/routes.ts`     | Wewnętrzne API dokumentów dla n8n (`GET`/`PUT`/`DELETE`)                            |
| `server/rag/submission.ts` | Zgłoszenie źródła (link forum / plik `.md`) → tytuł, slug, `create`/`update`        |
| `server/rag/edit.ts`       | Edycja zapisanego dokumentu → zgłoszenie `update` z listą `changes`                 |
| `server/internal.ts`       | `requireInternal()` — sekret wywołań z n8n (porównanie stałoczasowe)                |
| `server/chat`              | Silnik czatu RAG: `createRagChatRoutes(config)` → handlery czatu, sesji i limitu    |
| `server/events.ts`         | `emitEvent()` — zdarzenia huba do jednego webhooka n8n                              |
| `server/feature.ts`        | `defineFeature()` — wejście każdej trasy: trace id → origin → dostęp → handler      |
| `server/errors.ts`         | `reportError()` — log + `system.error` do n8n (bez body/PII), kod błędu dla UI      |
| `server/auth.ts`           | NextAuth (Discord, Prisma adapter, cookies `__Host-`, reguły proxy), `getSession()` |
| `server/authorize.ts`      | `requireRoot()`, `requireAppRole()`, `readJsonBody()`, `verifyOrigin()`             |
| `server/rateLimit.ts`      | Dzienny limit per użytkownik + mini-apka                                            |
| `server/conversations.ts`  | Historia rozmów z kontrolą właściciela                                              |

Mini-apki żyją w `src/apps/<id>/` (rejestr: `src/apps/index.ts`, alias `apps`). Poradniki
(`src/apps/tutorials/`):

| Folder                 | Zawartość                                                                                       |
| ---------------------- | ----------------------------------------------------------------------------------------------- |
| `manifest.ts`          | Metadane bezpieczne dla klienta i proxy (bez kodu serwerowego), funkcjonalności, kategorie      |
| `components/` `api/` … | DocsPanel, AddSourceModal, DocumentsTable + modale edycji/usunięcia, `api/documents.ts`         |
| `server/`              | Config czatu `tutorialsChat` (prompt, synonimy, koszty PD), dostęp (`EDITOR`)                   |
| `routes/`              | Czat z `createRagChatRoutes`, `sourcesPost`, `document*` (EDITOR → zdarzenie, ROOT → od razu)   |
| `page/`                | `TutorialsPage` (ChatShell z `chat`), `DocumentsPage` (`/tutorials/docs`); nagłówek z `src/app` |

Planer postaci (`src/apps/characters-planner/`, rola `USER`) działa w całości po stronie klienta, bez AI:

| Folder        | Zawartość                                                                                                |
| ------------- | -------------------------------------------------------------------------------------------------------- |
| `rules/`      | Zasady forum (ceny, limity, dochód PD w `constants.ts`) i czyste funkcje: koszt, naruszenia, zdobycie PD |
| `store/`      | `charactersStore` + `useCharacters` (localStorage, synchronizacja między kartami przeglądarki)           |
| `components/` | `CharactersList`, `CharacterPlanner` (krok 0 i kolejne kroki, edycja w karcie) oraz pola formularzy      |
| `page/`       | `CharactersPlannerPage` (lista), `CharacterPage` (`/characters-planner/[id]`); nagłówek z `src/app`      |

Zapis jest blokowany, gdy zmiana dokłada naruszenie zasad w dowolnym kroku (`findNewBlocking`); krok 0 tylko ostrzega.
**Postacie zapisują się w localStorage przeglądarki, nie w bazie — to celowe**: nie dodawaj dla nich tabel,
API ani `server/`.

Nowy czat RAG = manifest (z `rag.categories` i `RAG_CHAT_FEATURES` w `features`) + `RagChatConfig`
w `server/` + `createRagChatRoutes` w `routes/` + strona z komponentami `chat`. Jakość wyszukiwania
przed i po zmianach: `pnpm rag:eval` (`--save` zapisuje wynik bazowy z lokalnej bazy).

`server/*` wolno importować wyłącznie w `server/`, `routes/` i `page/` apki.

Miejsce spotkania modułów i apek to `src/app` — w tym `src/app/_components/HubHeader` (nagłówek
składający `auth`, `notices` i akcje mini-apki). Granice importów egzekwuje ESLint
(`no-restricted-imports` w `eslint.config.mjs`).

Aktualny plan refaktoru (mini-apki jako klocki + zaplecze w n8n): **`PLAN.md`** w root projektu,
postęp śledzony checkboxami. Historyczne fazy 1–11 są w historii gita.

## Frontend — kanon

Pięć reguł, które najłatwiej złamać przez przypadek:

1. **Moduł importuje wyłącznie z `common`, z rejestru `apps` albo z samego siebie.** Import między
   modułami (`hub`, `auth`, `admin`, `notices`, `chat`) albo do wnętrza apki (`apps/<id>/…`) jest
   błędem architektonicznym. Apka importuje z siebie, `apps`, `common`, `chat` i `server/*`, nigdy
   z innej apki ani z modułów huba. Jedynym miejscem, w którym moduły i apki się spotykają, jest
   `src/app`.
2. **Alias zatrzymuje się na podfolderze i nigdy nie schodzi do pliku**: `common/components`,
   nie `common/components/Button`. Aliasu `@/*` nie ma — każdy moduł ma własny alias
   (`common`, `hub`, `auth`, `admin`, `notices`, `chat`, `apps`, plus `server/*` — zobacz
   `tsconfig.json` → `paths`). Komponenty shadcn importuj z `common/components/ui`.
3. **Jeden plik = jeden komponent**, nazwa pliku `PascalCase.tsx` zgodna z nazwą eksportu,
   własny folder z barrelem (`index.ts`). **Wyjątek: `common/components/ui/`** — pliki generowane
   przez shadcn (kebab-case, kilka eksportów, `function`) zostawiamy w formie z CLI.
4. **System jest dark-only.** `<html>` w `src/app/layout.tsx` ma na stałe klasę `dark`, a paleta
   w `globals.css` definiuje tylko ciemny wariant — nie dodawaj przełącznika motywu ani
   `next-themes`.
5. **Nie używaj natywnych kontrolek formularzy** (`<select>`, `<input type="date">`,
   `<input type="checkbox">`) — w dark mode rysuje je system operacyjny jasną płachtą. Używaj
   komponentów shadcn (`Select`, `Checkbox`, `Switch`, `Calendar` + `Popover` itd.; brakujące
   dodaj przez CLI) zamiast natywnego HTML.
