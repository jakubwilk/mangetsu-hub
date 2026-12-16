# Plan refaktoru — Hub mini-apek jako klocki + zaplecze w n8n

> Status: [ ] = do zrobienia, [x] = ukończone, [~] = w toku

---

## Context

Dziś mini-apka (Poradniki) jest rozsiana po ~8 miejscach: `src/app/tutorials`, `src/app/api/tutorials/*`,
`src/modules/tutorials`, `src/server/tutorials`, wpis w `common/apps/registry.ts`, `server/apps/hooks.ts`,
`content/tutorials`, `docs/tutorials`, `scripts/*`. Dodanie lub wyłączenie apki wymaga zmian w wielu
warstwach, a granica „platforma vs apka” nie jest jawna (choć `server/rag`, `rateLimit`, `conversations`,
`ai` są już w praktyce generyczne). Treść RAG żyje w gicie i jest seedowana ręcznie.

Cel: **modularny monolit z manifestami** — każda mini-apka to jeden folder, platforma daje usługi
(auth, role, limity, historia, LLM, RAG, silnik czatu), Next.js to cienka warstwa routingu. Wszystko,
co asynchroniczne (import/sync treści, dodawanie źródeł, powiadomienia), orkiestruje **n8n**, wołając
przetestowaną logikę w kodzie przez wewnętrzne API. Ścieżka czatu (auth → limit → guardrail ∥ search →
stream) zostaje w kodzie bez zmian zachowania — zero regresu wydajności i jakości.

Decyzje: planowane apki RAG, apki z własnymi danymi + AI, narzędzia bez AI; routing przez cienkie pliki
re-export; wyłączanie flagą `enabled` w manifeście; źródło prawdy treści RAG = baza; n8n = orkiestracja
zaplecza, logika chunkingu/embeddingów w kodzie.

## Docelowa struktura

```
src/
├── app/                         # tylko routing (cienkie re-eksporty) + strony huba
│   ├── tutorials/page.tsx       # <TutorialsPage header={(slots) => <HubHeader … />} /> (HubHeader zostaje w src/app)
│   ├── api/tutorials/chat/route.ts   # export { chatPost as POST } from 'apps/tutorials/routes'
│   └── api/internal/rag/…       # API dla n8n (sekret, bez sesji)
├── apps/                        # NOWE: mini-apki
│   ├── index.ts                 # rejestr (alias `apps`): APPS, getApp, isAppEnabled, typy AppId/AppRole
│   └── tutorials/
│       ├── manifest.ts          # metadane bezpieczne dla klienta/proxy: id, path, name, tile, roles, enabled
│       ├── routes/              # handlery API (składane z platformy)
│       ├── page/                # TutorialsPage — osobno, żeby barrel handlerów nie wciągał komponentów
│       ├── server/              # config czatu: prompt, synonimy, dodatkowe wyszukiwania (PD), dailyLimit
│       └── components/          # tylko to, co specyficzne: AddSourceModal, DocsPanel…
├── modules/                     # powłoka huba + moduły platformowe UI
│   ├── common/                  # bez rejestru apek (przeniesiony do `apps`)
│   ├── chat/                    # NOWE: generyczny UI czatu RAG (ChatView, Sidebar, store, sendMessage) per appId
│   └── hub/ auth/ admin/ notices/
└── server/                      # platforma serwerowa
    ├── chat/                    # silnik czatu RAG: createRagChatRoutes(config) — context, stream, routes
    ├── rag/ingest.ts            # ingest dokumentu (z scripts/seed.ts), hash-skip; rag/routes.ts — API dla n8n
    ├── rag/sources/forum.ts     # przeniesiony scripts/forumToMarkdown.ts
    ├── events.ts                # NOWE: zdarzenia → jeden webhook n8n (zastępuje webhooks.ts + apps/hooks.ts)
    └── internal.ts              # NOWE: requireInternal() — sekret dla wywołań z n8n
```

Reguły importów (egzekwowane przez `no-restricted-imports` w `eslint.config.mjs`, bez nowych zależności):

- `apps/<id>/**` importuje z: siebie, `apps` (rejestr), `common`, `chat`, `server/*` (tylko w `server/`, `routes/` i `page/`). Nigdy z innej apki ani z `hub/auth/admin/notices`.
- `hub/auth/admin/notices` importują z: siebie, `common`, `apps` (rejestr). Nigdy z `apps/<id>/…`.
- Spotkanie wszystkiego: `src/app`.

Dodanie apki = folder `src/apps/<id>` + 1 linia w rejestrze + cienkie pliki w `src/app`.
Wyłączenie = `enabled: false` → znika z kafelków i admina, proxy i `requireAppRole` zwracają 404, dane zostają.

Każdy etap to osobny, działający stan (testy zielone, aplikacja działa). Commity robi człowiek —
po każdym etapie proponowany podział i komunikaty.

---

## Etap 0 — Weryfikacje (read-only)

- [x] Zapis tego planu do `PLAN.md` w root (zastępuje historyczne fazy 1–11, które zostają w gicie); w CLAUDE.md wzmianka „Historyczny harmonogram… fazy 1–11 ukończone” → „Aktualny plan refaktoru: `PLAN.md`”
- [x] Re-eksport z rename (`export { chatPost as POST } from '…'`) w route handlerze — docs Next 16.3.8 pokazują `export { handler as POST }`, wariant `from` potwierdzony buildem w Etapie 1. Route segment config (`runtime`, `maxDuration`…) musi zostać w pliku trasy (dziś brak)
- [x] Prisma 7.10 — wielo-plikowa schema: `schema` w `prisma.config.ts` przyjmuje folder przeszukiwany rekurencyjnie (typy `@prisma/config@7.10.0`; webowe docs opisują już Prisma 8); `output` generatora względem pliku ze schemą
- [x] n8n: brak zapisanych preferencji; 4 workflowy — `User activation` (webhook → Switch USER/EDITOR/GUEST → Discord webhook), `Add source` (placeholder: nic nie zapisuje, gałąź URL zepsuta, szkic ≠ wersja opublikowana), `Error workflow` + `Error notification`. **Brak workflowu usunięcia konta**, choć aplikacja woła `N8N_USER_DELETION_WEBHOOK_PATH`. Credentiale: Discord (webhook), Header Auth, Mistral, SMTP

## Etap 1 — Klocki w kodzie (czysty refaktor, zero zmian zachowania)

- [x] `src/apps/index.ts` — rejestr przeniesiony z `common/apps/registry.ts` (te same helpery: `getAppByPath`, `canAccessApp`, `toAppRoles`, `isValidAppRole`…), wpisy z `apps/<id>/manifest.ts` (`as const satisfies AppManifest`, typy ról nadal wyprowadzane); nowe pole `enabled` + `getEnabledApps()`
- [x] Alias `apps` / `apps/*` w `tsconfig.json`; aktualizacja importów w `admin`, `hub`, `server/auth.ts`, `server/authorize.ts`, `scripts/contentPath.ts`
- [x] `enabled` respektowane w: `server/auth.ts` (`authorized`), `requireAppRole` (404), `getAccessibleApps`, kolumny w `UsersTable` / `UserCard`, PUT ról
- [x] Przeniesienie Poradników do `src/apps/tutorials/` (`modules/tutorials` + `server/tutorials`)
- [x] `src/app/tutorials` i `src/app/api/tutorials/*` → 1-linijkowe re-eksporty
- [x] Asset kafelka → `public/apps/tutorials/bg.png`, ścieżka w manifeście
- [x] Prisma schema → folder `prisma/schema/` (`platform.prisma`, `rag.prisma`, konwencja `apps/<app>.prisma` + tabele `<app>_*` — folder powstanie z pierwszą tabelą apki) — `prisma migrate diff` z bazą dev: pusta migracja
- [x] Reguły ESLint granic modułów (`no-restricted-imports`)
- [x] Test rejestru: unikalne id/ścieżki; dla każdej apki istnieje `src/app/<path>/page.tsx`
- [x] Weryfikacja etapu: test / lint / tsc / build zielone, smoke na prod — `enabled: false` nie sprawdzany ręcznie: testy pokrywają kafelki i admin (`apps/disabled.test.ts`) oraz 404 w API (`requireAppRole`), przekierowanie stron w proxy (`server/auth.ts`) bez testu

## Etap 2 — Platforma czatu RAG (generyczna, Poradniki jako konfiguracja)

- [x] `scripts/ragEval.ts` (`pnpm rag:eval`, `--save`) — strażnik jakości: ~14 pytań (w tym koszt PD, synonim, pytanie uzupełniające) → oczekiwane tytuły dokumentów + uporządkowane `id` chunków; wynik bazowy w `scripts/.rag-eval-baseline.json` (gitignore), zapisany **przed** zmianami przez wydzielone `retrieveChunks`
- [x] `server/chat/` — z `apps/tutorials/server/chat.ts` + `routes/*`: `createRagChatRoutes(config)` → `{ chatPost, sessionsGet, sessionsDelete, rateLimitGet }`; `RagChatConfig`: `app`, `roles`, `buildSystemPrompt(query)`, `buildUserMessage`, `expandQuery?`, `extraSearches?(query)`, `dailyLimit?`
- [x] `server/rateLimit.ts` — limit z configu apki z fallbackiem do `DAILY_REQUEST_LIMIT`
- [x] `apps/tutorials/server/chatConfig.ts` — `tutorialsChat` (`STAT_ADVANCEMENT_PATTERN` → zasady PD w prompcie + dodatkowe wyszukiwanie kosztów); `routes/index.ts` składa handlery z `createRagChatRoutes`
- [x] `modules/chat/` (alias `chat`) — ChatView, MessageList, MessageBubble, ChatInput, ThinkingBlock, TypingIndicator, ChatSidebar, DeleteSessionModal, MobileNavBar, `ChatShell` (z TutorialsShell), `getChatStore(appId)`, `sendMessage` / `fetch*` sparametryzowane `appId` (endpointy `/api/${appId}/…`, klucze `mangetsu:${appId}:*` — identyczne jak dziś, lokalna historia przetrwa); teksty apki (`emptyTitle`, `loadingMessages`) z propsów
- [x] `apps/tutorials/` zostaje z: manifestem, `server/prompts.ts`, `server/synonyms.ts`, configiem, źródłami (`AddSourceModal`, edytor, `submitSource`), `DocsPanel`, stroną
- [x] ESLint: `modules/chat` bez modułów huba, wnętrza apek i `server/*`; hub, `common` i `src/server` bez `chat`
- [x] Testy przeniesione razem z kodem (`chat.test.ts`, testy tras, `chatStore.test.ts`, `sendMessage.test.ts`), asercje bez zmian merytorycznych
- [x] Weryfikacja etapu: test / lint / tsc / build zielone, `ragEval` 14/14 identyczny z bazowym (embeddingi deterministyczne — dwa przebiegi bazowe zgodne), endpointy bez sesji → 401 — smoke z zalogowanym kontem czeka na użytkownika; propozycja commitów

## Etap 3 — Treść RAG w bazie + API ingest dla n8n

Podzielony na **3a** (kod + backfill, migracja tylko dodająca kolumny) i **3b** (NOT NULL, sprzątanie) —
migracja (b) wdrożona przed backfillem na prod wywaliłaby deploy. Skrypty i migracje na prod odpalane
lokalnie z `DATABASE_URL=<prod>` w wierszu poleceń (wygrywa z `.env.local`).

### 3a

- [x] Migracja (a) `20261022120000_rag_documents_content`: `slug`, `markdown`, `contentHash`, `sourceUrl` (nullable), `updatedAt` od razu NOT NULL (`@default(now()) @updatedAt`), `@@unique([app, slug])`, `filePath` → nullable
- [x] Kategorie w manifeście (`rag.categories`: `realia`, `kompendium`, `mechanika`, `inne` + etykiety) zamiast `apps/tutorials/categories.ts` — serwer (`server/rag`) może czytać rejestr `apps`, ale nie wnętrze apki; `getRagCategories`, `isRagCategory` i `MAX_SOURCE_CHARS` (100 000) w rejestrze, bezpieczne dla klienta (modal w Etapie 4)
- [x] `server/rag/normalize.ts` — `normalizeMarkdown(markdown, title)` (BOM, CRLF, 3+ puste linie, jeden `# Tytuł` na górze) + testy, w tym idempotencja na każdym pliku `content/`
- [x] `server/rag/slug.ts` — `slugify` / `isValidSlug` + testy
- [x] Chunker: akapit > `TARGET_CHARS` cięty po liniach, potem po zdaniach, na kawałki ≤ `TARGET − OVERLAP`; kawałki tabeli powtarzają nagłówek + testy (istniejące chunki bez zmian — sprawdzone backfillem)
- [x] `server/rag/ingest.ts` — `ingestDocument` (walidacja → normalizacja → sha256 → przy niezmienionym hashu tylko metadane, bez embeddingów; inaczej embeddingi poza transakcją + upsert po `(app, slug)` i wymiana chunków), `deleteDocument`, `listDocuments`; `IngestError` ze statusem HTTP + testy
- [x] `server/rag/sources/forum.ts` (`git mv` z `scripts/forumToMarkdown.ts`) — `topicHtmlToMarkdown` zwraca `title`; `parseForumTopicUrl`, `canonicalTopicUrl`, `fetchForumTopic` (timeout 15 s; 400 / 422 / 502) + testy na wszystkich 20 wątkach bazy wiedzy; `turndown` w dependencies
- [x] `server/internal.ts` — `requireInternal` (`Authorization: Bearer`, `timingSafeEqual` na sha256, bez sekretu → 503); `api/internal/` poza matcherem `src/proxy.ts`; `INTERNAL_API_SECRET` w `.env.example`
- [x] `server/rag/routes.ts` + `src/app/api/internal/rag/documents/route.ts` — `GET ?app=`, `PUT` (`markdown` + `sourceUrl?` albo `forumUrl` + `title?`), `DELETE ?app=&slug=`; `{ changed, chunks }`, błędy 400/401/404/422/502/503 + testy integracyjne
- [x] `scripts/backfillDocuments.ts` (`pnpm rag:backfill [--dry-run]`) — tytuł z nagłówka `#` (polskie znaki), slug z nazwy pliku, `sourceUrl` z `forumTopics.ts`; zapis tylko gdy `chunkText(markdown)` = chunki w bazie; idempotentny
- [x] `DocsPanel` z `listDocuments` (grupy wg kategorii z manifestu, link do `sourceUrl`); `docs/tutorials/documents-info.md` usunięty
- [x] `pnpm rag:dump <plik>` / `pnpm rag:load <plik>` (JSON z markdownem, bez wektorów)
- [x] `ragEval`: oczekiwane tytuły z polskimi znakami. Wynik bazowy z Etapu 2 był nieaktualny już przed 3a (baza lokalna przeseedowana — żadne z jego id chunków nie istniało); nowy zapisany po backfillu, stary w kopii
- [x] Weryfikacja 3a: test / lint / tsc / build zielone; lokalnie brak driftu, backfill 20/20, id + treść + wektory chunków identyczne jak przed etapem, drugi przebieg bez zmian; API na `pnpm start` (401 bez sekretu, `GET` 20 dokumentów, `PUT` niezmienionego i z `forumUrl` → `changed: false`, zła kategoria → 400); `rag:dump` → `rag:load` bez zmian; propozycja commitów
- [x] Wdrożenie 3a na prod (potwierdzone przez użytkownika): deploy → `DATABASE_URL=<prod> pnpm db:migrate:deploy` → `DATABASE_URL=<prod> pnpm rag:backfill --dry-run` → bez `--dry-run` → `INTERNAL_API_SECRET` w Coolify

### 3b (po backfillu na prod)

- [x] Backup bazy prod w Coolify przed migracją (b) — użytkownik, przed wdrożeniem 3b
- [x] Migracja (b) `20261023120000_rag_documents_required`: NOT NULL na `slug`, `markdown`, `contentHash` + drop `filePath` w jednym `ALTER` (przy dokumencie bez backfillu migracja pada, zanim cokolwiek usunie); `rag:dump` bez filtrów na `null`
- [x] Usunięcie `content/`, `scripts/seed.ts`, `importForum.ts`, `forumTopics.ts`, `contentPath.ts`, `backfillDocuments.ts` (+ skrypty `db:seed`, `content:import`, `rag:backfill`, test idempotencji na `content/` zastąpiony testem na przekonwertowanym wątku) — potwierdzone przez użytkownika
- [x] Weryfikacja 3b: lokalnie brak driftu, test / lint / tsc / build zielone, `ragEval` 14/14; na prod (#31) `db:migrate:deploy` → „No pending migrations” (12/12, migracja (b) już zastosowana)

## Etap 4 — n8n jako zaplecze

Zgodnie z zasadami CLAUDE.md (SDK reference → best practices → nodes → walidacja → `test_workflow`
z pełnym pin data; aktywacja tylko po potwierdzeniu).

Podział przy dodawaniu źródeł: **kod** waliduje link / plik, konwertuje i normalizuje treść już przy
zgłoszeniu (EDITOR od razu widzi błąd, ROOT zatwierdza dokładnie to, co trafi do bazy), liczy chunki
i embeddingi; **n8n** tylko prosi ROOT o akceptację, woła `PUT documents` i powiadamia.

Decyzje (2026-10-22): akceptacja przez **Discord Bot** (credential `discordBotApi`, kanał tylko dla
ROOT); `user.deleted` z `notify` → wiadomość na kanale aktywacji (credential webhook); zdarzenie
`user.role_changed` wysyłane dla każdej apki (n8n filtruje po `app`).

### 4a — kod

- [x] `server/events.ts` — `emitEvent({ type, data })` → `POST N8N_EVENTS_WEBHOOK_URL` (`{ type, data, occurredAt }`, `X-Webhook-Authorization`); `user.role_changed` (rola `null` → `GUEST`), `user.deleted`, `rag.source_submitted` + testy
- [x] `server/rag/submission.ts` — `prepareSourceSubmission(app, body, submittedBy)`: kategoria z manifestu, konwersja forum / plik `.md`, tytuł (pole > tytuł wątku albo zapisany tytuł przy aktualizacji / pierwszy `#` / nazwa pliku), slug + `mode` (wątek: dedup po `sourceUrl`, kolizja sluga → `-<topicId>`; plik: slug z nazwy pliku, istniejący = aktualizacja, dokument z forum → 409), `normalizeMarkdown`, limity; `MAX_TITLE_LENGTH` w rejestrze `apps` + testy
- [x] `POST /api/tutorials/sources` (EDITOR + `verifyOrigin`) → `prepareSourceSubmission` → `emitEvent` → „… czeka na akceptację”; `IngestError` ze statusem, n8n niedostępne → 502 + testy integracyjne
- [x] `AddSourceModal`: zakładki „Link do forum” / „Plik Markdown” (przycisk + ukryty input, podgląd w edytorze z remountem przez `key`), `Select` kategorii, opcjonalny tytuł, licznik znaków; flaga `ENABLED` usunięta
- [x] Admin (zmiana roli, usunięcie konta) na `emitEvent`; `server/webhooks.ts`, `server/apps/hooks.ts`, `apps/tutorials/server/sources.ts` usunięte; stare workflowy n8n aktywne do potwierdzenia
- [x] `.env.example` (`N8N_EVENTS_WEBHOOK_URL`; bez `N8N_WEBHOOK_BASE_URL`, `*_WEBHOOK_PATH`, `SOURCES_WEBHOOK_URL`), CLAUDE.md, README
- [x] Weryfikacja 4a: test / lint / tsc / build zielone — smoke modalu czeka na użytkownika; propozycja commitów

### 4b — n8n

- [x] Przygotowanie (użytkownik): aplikacja-bot Discord na serwerze + credential `discordBotApi` „Mangetsu-HUB: Discord Bot account”, prywatny kanał ROOT; credential `httpBearerAuth` „Mangetsu-HUB: Internal API” (token = `INTERNAL_API_SECRET` prod); credentiale i kanał przypięte w węzłach (RAG add source, RAG forum sync)
- [x] Workflow **Hub events** (`l3v9e6RStjWOd7u6`, webhook `mangetsu-hub/events`) — webhook (header auth) → Switch po `type`: `user.role_changed` (logika z `User activation`), `user.deleted` (`notify` → Discord), `rag.source_submitted` (odpowiedź 202 **przed** wywołaniem sub-workflowu), nieznany → 400
- [x] Workflow **RAG add source** (`6tuC3poWgKUyXWDQ`, sub-workflow) — Discord _Send and wait_ (bot, approval Zatwierdź / Odrzuć, limit 7 dni): tytuł, kategoria, nowy / aktualizacja, link, liczba znaków, autor, początek treści (< 2000 znaków) → zatwierdzono: `PUT documents` → „Dodano X (n fragmentów)” z `<@discordId>`; odrzucono / wygasło → komunikat do autora; błąd HTTP → Error workflow
- [x] Workflow **RAG forum sync** (`9vJLov1uMeXFfwN5`) — cron 04:00 → `GET documents` → `PUT` z `forumUrl` + zapisany `title` dla dokumentów z forum (błąd jednego nie przerywa pętli) → wiadomość na Discord tylko przy zmianach albo błędach
- [x] Każdy workflow: `validate_workflow` + `test_workflow` z pełnym pin data — Hub events: 4 gałęzie (rola, usunięcie z / bez `notify`, zgłoszenie → 202, nieznany → 400); add source: zatwierdzono / odrzucono / wygasło; forum sync: bez zmian (bez raportu) / zmiana + błąd. Pin data nie sprawdza wyrażeń w przypiętych węzłach (treść wiadomości Discord, body `PUT`) ani błędu Discorda / `PUT` — to zostaje na smoke po aktywacji

### 4c — wdrożenie (po zgodzie, kolejno)

- [x] Aktywacja Hub events + RAG add source + forum sync (użytkownik); `User activation` i `Add source` wyłączone
- [x] Poprawka „Report to ROOT” w forum sync (bot + treść), opublikowana
- [x] `N8N_EVENTS_WEBHOOK_URL` w Coolify → deploy #31 (zrobione) → smoke: zmiana roli, usunięcie konta z `notify`, zgłoszenie linku i pliku → zatwierdzenie / odrzucenie → dokument w DocsPanel
- [x] Sprzątanie po potwierdzeniu: archiwizacja `User activation` i `Add source`, usunięcie starych zmiennych z Coolify

## Etap 5 — Zarządzanie dokumentami bazy wiedzy

Decyzje (2026-10-23): **EDITOR przez akceptację, ROOT od razu** — edycja EDITORA idzie zdarzeniem
`rag.source_submitted` (`mode: 'update'` + `changes`), usunięcie nowym `rag.document_delete_requested`;
ROOT zapisuje, dodaje i usuwa bez akceptacji. **Dokument z forum: treść tylko na forum** — w aplikacji
tytuł, kategoria i „Pobierz aktualną treść z forum”. **Osobna strona `/tutorials/docs`**.

### 5a — kod

- [x] `server/rag/edit.ts` — `prepareDocumentEdit(app, slug, body, submittedBy)`: 404, kategoria, tytuł, treść pliku albo (forum) zapisana / `refresh` z wątku, `changes` (tytuł / kategoria / treść — sam tytuł nie liczy się jako treść), bez zmian → 400; wspólne `requireCategory` / `requiredText` / `normalizeSource` w `submission.ts`; `getDocument` w `ingest.ts`; zdarzenie `rag.document_delete_requested` + testy
- [x] `GET` / `PATCH` / `DELETE /api/tutorials/documents/[slug]` (EDITOR + `verifyOrigin`; ROOT → `ingestDocument` / `deleteDocument`, EDITOR → zdarzenie, n8n niedostępne → 502); `sourcesPost`: ROOT dodaje od razu; wspólne `routes/submit.ts` + testy integracyjne
- [x] `/tutorials/docs` (`DocumentsPage`, przekierowanie bez EDITOR/ROOT): `DocumentsTable` (grupy kategorii), `EditDocumentModal` (Milkdown dla pliku, przełącznik odświeżenia dla forum), `DeleteDocumentModal`, `CategorySelect` wydzielony z `AddSourceModal`; wejście „Zarządzaj bazą wiedzy” w nagłówku czatu
- [x] CLAUDE.md, README
- [x] Weryfikacja 5a: test / lint / tsc / build zielone — ręczny przegląd UI w dev czeka; propozycja commitów

### 5b — n8n

- [x] **RAG add source**: nagłówek „Zmiana dokumentu” i linia „Zmiany: …” w wiadomości do ROOT, gdy jest `changes`; ogłoszenie „Zaktualizowano w bazie wiedzy” przy `mode: 'update'`
- [x] Nowy sub-workflow **RAG remove document** (`LhFmgeOW58yxspEq`): Send and wait (bot, kanał ROOT, Usuń / Odrzuć, 7 dni) → `DELETE documents` → ogłoszenie / komunikat do autora; error workflow jak w pozostałych
- [x] **Hub events**: wyjście `rag.document_delete_requested` → 202 → RAG remove document (fallback „Unknown” przesunięty na wyjście 4)
- [x] Testy z pełnym pin data: Hub events — usunięcie / nieznany typ / zgłoszenie z `changes`; add source — wiadomość z „Zmiany”; remove document — zatwierdzono / odrzucono / wygasło (bez autora). Publikacja zmian Hub events i RAG add source oraz nowego workflowu — użytkownik

### 5c — wdrożenie

- [x] Publikacja zmian n8n **przed** deployem kodu (stary Hub events odpowie 400 → EDITOR dostanie 502)
- [x] Deploy → smoke: EDITOR edycja → akceptacja, usunięcie → odrzucenie; ROOT edycja od razu; odświeżenie z forum

---

## Ryzyka

- Etapy 1–2 dotykają prawie wszystkich importów — robione mechanicznie, krokami, z testami po każdym
- Backfill i drop `filePath` — backup bazy prod przed migracją (b)
- Live n8n — nowe workflowy obok starych; przełączenie i aktywacja po testach i zgodzie
- Konwerter forum zależy od szablonu wersji do druku jcink — po jego zmianie rzuca błąd (celowo: zgłoszenie odrzucone od razu, sync zgłasza błąd na Discordzie)
- Przycisk „Zatwierdź” z Discorda działa dla każdego, kto widzi kanał — kanał tylko dla ROOT
- Dokumentacja (CLAUDE.md, README) musi nadążyć za nową strukturą

## Weryfikacja (każdy etap)

- `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- `scripts/ragEval.ts` — identyczny zestaw dokumentów w kontekście przed/po Etapach 2 i 3
- Smoke (dev): logowanie Discord, kafelki, czat ze streamem i thinkingiem, limit, usuwanie sesji, `/admin` zmiana roli; `enabled: false` → apka znika, `/tutorials` i `/api/tutorials/*` → 404

---

# Plan orkiestracji

> Status: zaplanowane (2026-12-01), realizacja później. Oznaczenia jak wyżej: [ ] / [x] / [~]

## Context

Po refaktorze „mini-apki jako klocki” sterowanie jest rozproszone: każda trasa sama robi
`verifyOrigin` + `requireAppRole`/`requireRoot`/`requireInternal`, a błędy kończą się różnie —
nieobsłużony wyjątek (np. awaria bazy w `documentDelete`) to goły 500 bez śladu, fallback LLM i błąd
w trakcie streamu to tylko `console.error` w logach Coolify. Widać wyłącznie błędy z n8n.

Rozważone: orchestrator w LangGraph (Python + FastAPI) i przeniesienie wszystkiego do n8n. Decyzja
(2026-12-01): **orchestrator = centrum sterowania (ops) w kodzie TS**, nie silnik wykonawczy.
Logika zostaje w przetestowanym TypeScripcie; drzewo hub → apki → funkcjonalności staje się jawne
(manifesty), każda trasa przechodzi przez jeden punkt (`defineFeature`), a każdy nieoczekiwany błąd
trafia z adresem `apka › funkcjonalność › krok` do istniejącego **Error workflow** w n8n
(mail domyślnie, Discord dla huba). LangGraph.js (nie Python) wraca na stół przy pierwszej apce-agencie.

Decyzje użytkownika: orchestrator = ops; planowane apki: RAG, z własnymi danymi, agenci, narzędzia bez
AI; błędy na Discord; zostajemy przy TS; drzewo funkcjonalności jawnie w manifeście; Error workflow
dostaje gałąź Discord wybieraną parametrem, domyślnie mail jak dziś.

## Docelowy kształt

```
apps/index.ts        HUB_FEATURES (admin, rag-internal) + APPS → manifest.features   ← drzewo
server/feature.ts    defineFeature({ app, feature, access }, handler)                 ← orchestrator
                       trace id → origin (mutacje) → auth/rola/internal → handler
                       → nieoczekiwany wyjątek: reportError + 500 { error, traceId }
server/errors.ts     reportError() → log w Coolify + emitEvent('system.error')  (nigdy nie rzuca)
n8n Hub events       system.error → 202 → Error workflow (channel: 'discord')
n8n Error workflow   input `channel` (puste = email) → Switch → mail | Discord (kanał ROOT)
```

Oczekiwane błędy (4xx, `IngestError`, brak uprawnień) nie są raportowane — tylko 5xx i wyjątki.

## Etap A — Drzewo i orchestrator w kodzie (bez zmian zachowania dla użytkownika)

Doprecyzowania przy realizacji (2026-12-13):

- Istniejące 503 z `catch` (sesje, limit, kontekst czatu, `ingestNow`, `documentsPut`) zostają, ale
  idą przez `trace.fail` — raport + komunikat z kodem; statusy bez zmian
- Kod błędu jest w treści `error` / `message` (`… (kod: abcd1234).`) — front pokazuje `err.message`,
  więc `requestJson`, `ChatView` i typ zdarzenia SSE bez zmian
- `server/ai` nie zna orchestratora: `streamWithFallback(…, onFallback)` (domyślnie log), `stream.ts`
  przekazuje `trace.report('llm-primary', …)`
- **Bez `after()`**: działa tylko w zakresie requestu (w testach i w streamie po zwróceniu odpowiedzi
  rzuca), a `next start` na Coolify to długo żyjący proces — raport to `void reportError(…)`, które
  nigdy nie rzuca
- `RAG_CHAT_FEATURES` / `HUB_FEATURES` w `apps/features.ts` (eksport przez rejestr); test rejestru
  pilnuje, że apka z `rag` deklaruje funkcjonalności silnika czatu
- Limit myślenia modelu (`ThinkingLimitError`) nie jest raportowany — to ograniczenie modelu, nie awaria

- [x] `apps/types.ts`: `features: readonly { id; label }[]` w `AppManifest`; `tutorials/manifest.ts`:
      `chat`, `sessions`, `rate-limit`, `sources`, `documents` (etykiety PL)
- [x] `apps/index.ts`: `HUB_FEATURES` (`admin`, `rag-internal`), typy `FeatureOwner = AppId | 'hub'`,
      `FeatureId<O>`, `getFeatureLabel`; test rejestru: unikalne id funkcjonalności
- [x] `server/errors.ts`: `reportError(context, err)` — jedna linia `console.error` + `emitEvent`
      (bez `after()`, patrz wyżej), błąd wysyłki tylko logowany (bez pętli); stack ≤ 3000 znaków, bez
      treści requestu (PII); `withErrorCode` + testy
- [x] `server/events.ts`: zdarzenie `system.error`; koperta dostaje `traceId?` + test
- [x] `server/feature.ts`: `defineFeature(options, handler)` → handler Route Handlera `(request, ctx)`;
      `access`: `{ roles }` | `'root'` | `'internal'`; `verifyOrigin` dla metod ≠ GET/HEAD przy dostępie
      sesyjnym; kontekst `{ request, ctx, session, trace }`; `trace.step` / `report` / `fail`;
      500 → `{ error: 'Wystąpił nieoczekiwany błąd (kod: <8 znaków>).', traceId }` + testy
- [x] Migracja tras na `defineFeature`: `server/chat/routes.ts` (4 handlery, `trace` do
      `createChatStream`), `apps/tutorials/routes/{sources,documents,submit}.ts`
      (`requireTutorialsEditor` → `EDITOR_ACCESS`), `server/rag/routes.ts` (`internal`), admin (`root`)
- [x] Błędy poza handlerem: `server/chat/stream.ts` (raport kroku `stream`, rozłączenie klienta
      pomijane, kod w zdarzeniu SSE `error`), `server/ai/fallback.ts` (`onFallback` → `llm-primary`)
- [x] Testy istniejących tras dostosowane (asercje statusów bez zmian merytorycznych) + nowe asercje
      raportów i 500 z krokiem
- [x] Front: bez zmian — kod błędu w komunikacie z serwera
- [x] CLAUDE.md: reguła „każdy Route Handler przez `defineFeature`, funkcjonalność z manifestu”,
      wiersze `server/feature.ts`, `server/errors.ts`; README
- [~] Weryfikacja: test / lint / tsc / build zielone — ręczny test w dev (zatrzymana baza → 500/503
  z kodem, linia w logu `tutorials › documents › <krok>`) i `pnpm rag:eval` czekają na użytkownika

## Etap B — n8n (zgodnie z zasadami CLAUDE.md: SDK → best practices → walidacja → test z pin data)

Doprecyzowania przy realizacji (2026-12-13):

- Jeden węzeł `Build notification` (dawny `Build email`) liczy mail **i** `discordContent`, Switch
  `Route by channel` stoi za nim — `Save error and notification` czyta jedno źródło
  (`$('Build notification')`), niezależnie od gałęzi
- Błąd Discorda (wyjście błędu `Send Discord message`) → `Send email`, raport nie ginie
- Treść Discorda: `@` neutralizowane zero-width space (komunikat błędu to dane niezaufane, bez
  pingów `@everyone`), stos w bloku kodu tylko w pozostałym budżecie 2000 znaków
- `executionUrl` do wykonania n8n nie jest budowany dla `source: 'mangetsu-hub'` (trace ≠ wykonanie)
- `inputData` z Hub events: `path`, `method`, `userId`, `owner`, `feature`, `step`, `traceId`,
  `occurredAt`; `description`: `<featureLabel> · <METHOD> <path>`

- [x] **Error workflow** (wspólny, tag `Common`): nowe wejście `channel` (puste/`email` = jak dziś);
      po „AI error analysis” `Build notification` → Switch → `Send email` | `Send Discord message`
      (≤ 2000 znaków: waga, `node` = ścieżka w drzewie, komunikat, przyczyna, kroki, kod/trace;
      bot „Mangetsu-HUB: Discord Bot account”, kanał ROOT); obie gałęzie → `Save error and notification`;
      prompt i schemat analizy rozróżniają `source: 'mangetsu-hub'` (błąd aplikacji, nie węzła n8n)
- [x] **Hub events**: wyjście `system.error` (4, fallback „Unknown” → 5) → 202 → `Report to Error
      workflow` (`source: 'mangetsu-hub'`, `workflowId: 'mangetsu-hub'`, `workflowName: 'Mangetsu HUB'`,
      `node`, `executionId: traceId`, `message`, `stack`, `inputData`, `channel: 'discord'`, bez czekania)
- [x] Testy z pełnym pin data (Data table, AI, Execute Workflow i sub-workflowy też przypięte — zero
      zapisów i wywołań na zewnątrz): Error workflow — bez `channel` → mail (#852), `Discord` +
      `mangetsu-hub` → Discord, pusty link wykonania, `@everyone` zneutralizowany (#853), anti-spam →
      tylko licznik (#854), bez analizy AI + długi stos → surowe dane, blok kodu domknięty (#855);
      Hub events — `system.error` → 202 (#856), nieznany → 400 (#857), zmiana roli (#858),
      zgłoszenie źródła → 202 (#859). **Niesprawdzone pin data** (smoke w Etapie C): wyrażenia
      w przypiętych węzłach (mapowanie `Report to Error workflow`, zapis do `n8n_errors`, temat/treść
      maila, wysyłka na Discord), fallback Discord → mail, `callerPolicy` Error workflow
      (`workflowsFromSameOwner`) dla Hub events
- [x] Publikacja zmian n8n **przed** deployem kodu (za zgodą użytkownika, 2026-12-13) — najpierw
      Error workflow (`76b9f347`), potem Hub events (`1d80daff`)

## Etap C — Wdrożenie

- [ ] Deploy → smoke za zgodą: kontrolowany błąd z dev wskazującego na prod Hub events
      (prawdziwa wiadomość na kanale ROOT) albo pierwszy prawdziwy błąd na prod; sprawdzenie
      anti-spamu i wpisu w `n8n_errors`

## Etap D (opcjonalny) — Korelacja przepływów app → n8n → app

- [ ] `traceId` w kopercie każdego zdarzenia; RAG add source / remove document / forum sync
      przekazują `X-Trace-Id` w `PUT`/`DELETE documents`; `defineFeature` z `internal` przejmuje go
      zamiast generować nowy — błąd przy akceptacji ma ten sam kod co zgłoszenie

## Poza zakresem (zapis decyzji)

- LangGraph.js (`@langchain/langgraph`, dziś 1.7.5) — przy pierwszej apce-agencie: graf wewnątrz
  handlera funkcjonalności, nazwy węzłów → `trace.step`; nowa zależność do akceptacji wtedy.
  Wtedy też ocena Langfuse do śledzenia kroków agenta
- Python/FastAPI, przeniesienie logiki do n8n — odrzucone (przepisanie `server/`, utrata testów,
  streaming, wspólna instancja n8n)

## Ryzyka

- Error workflow jest współdzielony (Jobs, mail, support) — zmiana wsteczna zgodna (brak `channel` =
  mail), sprawdzona testem ścieżki bez `channel`
- Pętla raportowania — błąd wysyłki zdarzenia tylko logowany; Hub events niedostępny = tylko log
- Kanał ROOT dostaje i akceptacje, i błędy — w razie szumu osobny kanał (zmiana w Config workflowu)
- Etap A dotyka wszystkich tras — migracja mechaniczna, testy tras po każdej
- PII — w raporcie tylko `userId`, ścieżka i metoda; bez treści wiadomości i body

## Weryfikacja

- `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- Nowe testy: `server/feature.test.ts`, `server/errors.test.ts`, rejestr funkcjonalności
- n8n: `validate_workflow` + `test_workflow` z pełnym pin data, przegląd `get_workflow_execution`
- Smoke po wdrożeniu (Etap C) za zgodą

---

# Planer postaci — druga mini-apka (szkielet)

> Status: w toku (2026-12-15). Oznaczenia jak wyżej: [ ] / [x] / [~]

## Context

Hub ma dziś jedną mini-apkę (Poradniki). Dochodzi druga, **Planer postaci**. Na razie powstaje tylko
routing z pustą stroną; funkcje i obrazek kafelka przyjdą później. Rejestr apek załatwia resztę:
kafelek, dostęp w proxy, kolumnę i filtr w `/admin` oraz walidację ról.

Decyzje użytkownika:

- id i ścieżka: `characters-planner`, `/characters-planner`
- role: tylko `USER` („Użytkownik”); ROOT ma dostęp zawsze
- ogłoszenie zmiany roli na Discordzie dostaje nazwę apki
- plan dopisany na końcu `PLAN.md`

## A. Apka i routing

- [x] `src/apps/characters-planner/manifest.ts`: `charactersPlannerManifest` (`as const satisfies AppManifest`):
  - nazwa „Planer postaci”, ikona `UserPen` (jest w zainstalowanym `lucide-react`)
  - opis (propozycja): „Zaplanuj rozwój swojej postaci na forum.”
  - `roles: [USER]`, `enabled: true`, `features: []` (brak API), bez `rag` i bez `background`
- [x] `src/apps/characters-planner/page/CharactersPlannerPage.tsx` + `index.ts`: układ jak w
      `TutorialsPage`, z `header: ReactNode` (bez slotów, bo nie ma akcji) i pustym `<main>`
- [x] `src/app/characters-planner/page.tsx`: cienki plik z `<HubHeader appId="characters-planner" />`,
      wzór: `src/app/tutorials/page.tsx`
- [x] `src/apps/index.ts`: manifest w `APPS`, po Poradnikach

Bez tras API, tabel Prisma i migracji (`app_roles.app` przyjmuje dowolne id z rejestru).

## B. Kafelek bez obrazka

- [x] `src/apps/types.ts`: `background` opcjonalne
- [x] `src/modules/hub/components/AppTiles/AppTiles.tsx`: `<Image>` tylko gdy jest `background`;
      props `apps: readonly AppManifest[]` (w unii `App` jedna z apek nie ma tego pola)

Bez obrazka kafelek ma tło `bg-card` z istniejącym gradientem. Gdy obrazek przyjdzie: plik do
`public/apps/characters-planner/bg.png`, jedna linia w manifeście, a `background` znów wymagane.

## C. Nazwa apki w ogłoszeniu roli

- [x] `src/server/events.ts`: `appName: string` w danych `user.role_changed`
- [x] `src/app/api/admin/users/[id]/apps/[app]/route.ts`: `appName: getApp(app).name`
- [x] n8n **Hub events** (`l3v9e6RStjWOd7u6`):
  - `Map role change` składa gotowe pole `content`, a `Announce role change` tylko je wysyła
    (dzięki temu treść widać w teście mimo przypiętego Discorda)
  - treść: „Użytkownik <@id> dostał rangę **Użytkownik** w aplikacji **Planer postaci**”
  - brak `appName` (stara wersja huba) → wiadomość jak dziś, więc kolejność wdrożenia jest dowolna
- [x] Test n8n: walidacja, potem `test_workflow` z pełnym pin data: nadanie roli, odebranie (`GUEST`),
      zdarzenie bez `appName`
- [x] **Publikacja workflowu dopiero po osobnej zgodzie** — opublikowany 2026-12-15 (`ccb89087`) (instancja żywa; do tego czasu szkic)

## D. Testy i dokumentacja

- [x] `src/apps/index.test.ts`: ROOT widzi obie apki; `/characters-planner` i podścieżki trafiają do
      nowej apki; użytkownik z rolą tylko w Poradnikach nie ma do niej dostępu; `EDITOR` w niej odrzucony
- [x] `src/apps/disabled.test.ts`: dziś zakłada, że Poradniki to jedyna apka (`toEqual([])`); zmiana na
      „nie zawiera `tutorials`”
- [x] `src/app/api/admin/users/[id]/apps/[app]/route.test.ts`: `appName` w emitowanym zdarzeniu
- [x] `README.md` i `CLAUDE.md`: krótka wzmianka o drugiej apce (opis huba, drzewo katalogów, `appName`)
- [x] `PLAN.md`: ten plan jako sekcja „Planer postaci” na końcu, odhaczany w trakcie

## Ryzyka

- `App` staje się prawdziwą unią dwóch manifestów, więc `tsc` może wskazać miejsca zakładające kształt
  Poradników (np. `app.roles.find` w `HubHeader` i `UsersTable`). Poprawki typów bez `any`.
- Po wdrożeniu kafelek widzi tylko ROOT, dopóki nie nada komuś roli w `/admin`.

## Weryfikacja

- `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm format:check`, `pnpm build`
- `pnpm dev`, bez sesji: `/characters-planner` odsyła do logowania
- `pnpm dev`, jako ROOT (wymaga Twojego logowania przez Discord): dwa kafelki na `/`, pusta strona
  z nagłówkiem „Planer postaci”, nowa kolumna i filtr w `/admin`. Bez zmieniania ról przy okazji, bo
  zapis roli wysyła prawdziwe zdarzenie do n8n

Na koniec proponuję podział na commity z komunikatami; commituje człowiek.

Przebieg (2026-12-15):

- [x] `pnpm test`, `pnpm lint`, `tsc`, `pnpm build` zielone; bez sesji `/characters-planner` → logowanie
- [x] Typ `RagAppId` (apki z `rag` w manifeście) w `RagChatConfig` — z drugą apką w rejestrze
      konfiguracja czatu Poradników przestała pasować do `AppId`
- [x] n8n, pełne pin data: nadanie (#939), odebranie (#940), bez `appName` (#941) — treści zgodne z planem
- [~] Sprawdzenie jako ROOT: kafelki sprawdzone; strona, kolumna i filtr w `/admin` czekają
- [x] Obrazek kafelka: `public/apps/characters-planner/bg.jpg` + `background` w manifeście (znów wymagane)

---

# Toasty: podwójne błędy i przycisk zamknięcia

> Status: zrobione (2026-12-15). Oznaczenia jak wyżej: [ ] / [x] / [~]

## Context

Zgłoszenie: toasty błędów wyglądają na renderowane podwójnie, a ikona zamknięcia odstaje od shadcn.
Oba objawy odtworzone na dev (`/?error=AccessDenied` bez sesji):

- **Podwójny toast.** To dwa osobne toasty o tej samej treści, jeden pod drugim (`<Toaster>` jest jeden).
  `AuthErrorNotice` wywołuje `notifyError` w `useEffect`, a React StrictMode na dev odpala efekt dwa razy.
  Z kodu wynika, że na produkcji ten toast pojawia się raz. Ten sam stos powstaje jednak wszędzie, gdy
  błąd się powtórzy w ciągu 10 s (np. drugie kliknięcie „Zapisz” albo ponowna wysyłka w czacie),
  bo `notify*` nie nadaje toastom id.
- **Ikona zamknięcia.** `layout.tsx` włącza `closeButton`, a domyślny wygląd z biblioteki `sonner` to kółko
  z ramką wystające poza lewy górny róg. shadcn go nie stylizuje (w jego przykładach przycisku nie ma).

Cel: jedna treść = jeden toast, a zamykanie wygląda jak „X” w naszych oknach `Dialog`.

## Zmiany

- [x] `src/modules/common/utils/notifications.ts`: `notifyError/Info/Warning` przekazują `{ id: message }`.
      Sonner aktualizuje wtedy widoczny toast zamiast dokładać kopię. Różne komunikaty dalej się układają
      w stos. Jedno miejsce naprawia wszystkie wywołania, więc `AuthErrorNotice` i reszta bez zmian
- [x] `src/modules/common/components/ui/sonner.tsx` (plik już dziś ma nasze style błędu):
  - `icons.close`: `XIcon` z `lucide-react`, jak w `ui/dialog.tsx`
  - `toastOptions.classNames.closeButton`: przycisk wewnątrz toasta, po prawej, bez kółka, ramki i tła;
    przygaszony, pełny kolor po najechaniu, widoczny fokus. Klasy z `!`, bo CSS sonnera jest poza
    warstwami Tailwinda i inaczej wygrywa
  - `toastOptions.closeButtonAriaLabel: 'Zamknij'` (dziś czytniki dostają angielskie „Close toast”)
- [x] `PLAN.md`: krótka sekcja z tym planem na końcu

`layout.tsx` zostaje bez zmian: przy 10 s wyświetlania przycisk zamknięcia się przydaje.

## Poza zakresem

- Tekst toastów używa czcionki systemowej zamiast Inter (sonner narzuca własną). To jedna klasa;
  dorobię, jeśli chcesz.

## Weryfikacja

- `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `prettier --check` na zmienionych plikach
- W przeglądarce na Twoim dev serverze:
  - `http://toast.localhost:3000/?error=AccessDenied` (bez sesji): jeden toast, „X” po prawej, zamyka się;
    sprawdzenie też przy dwuliniowym tekście i wąskim oknie
  - modal „Dodaj źródło” w Poradnikach ze zbyt dużym plikiem `.md`: wybór dwa razy → jeden toast, a po
    zamknięciu i ponownym wyborze toast pojawia się znowu. Plik jest odrzucany w przeglądarce, nic nie
    trafia na serwer

Proponowany commit: `fix(common): dedupe toasts and restyle their close button`

Przebieg (2026-12-15):

- [x] Testy, lint i tsc zielone; w przeglądarce: jeden toast przy StrictMode i przy powtórzonym błędzie,
      po zamknięciu pojawia się znowu, „X” po prawej, także przy 375 px
- [ ] Znalezione przy okazji (błąd sprzed zmiany): przy otwartym modalu kliknięcie „X” toasta zamyka modal,
      a toast zostaje — Radix wyłącza kliknięcia poza oknem i traktuje je jako kliknięcie w tło

---

# Planer postaci: zasady rozwoju i planowanie kroków

> Status: zrobione (2026-12-15). Oznaczenia jak wyżej: [ ] / [x] / [~]

## Context

Planer ma pokazać graczowi, ile PD kosztuje zaplanowany rozwój i jak te PD zdobyć. Gracz ma wiele
postaci; każda zaczyna od kroku 0 (stan wyjściowy i ciąg aktywności), a kolejne kroki liczą koszt od stanu
po poprzednim kroku. Wszystko deterministycznie, bez AI. Najpierw spisujemy zasady, potem kod.

**Źródło zasad.** Baza z `.env.local` nie odpowiada (timeout), więc poradniki
przeczytałem z lokalnego Postgresa w Dockerze, tylko do odczytu. Dzisiejsza treść ośmiu wątków z kosztami
i limitami na forum ma identyczne hashe, czyli dane są aktualne. Wątek „Treningi” (t=141) nie jest w bazie
wiedzy; przeczytałem go z forum.

Wątki źródłowe (`https://mangetsu.jcink.net/index.php?showtopic=<nr>`): Statystyki 15, Style Walki 37,
Profesje 38, Sklep Jujutsu 39, Waluty 41, Techniki 43, Misje i Wyzwania 44, Treningi 141. Na stałe zasady
żyją w `rules/constants.ts` z numerem wątku przy każdej tabeli.

Decyzje użytkownika: wyzwanie = 10–25 PD; v1 obejmuje statystyki, techniki, profesje i style; krok łamiący
zasady się nie zapisze (w kroku 0 tylko ostrzeżenie); notka PD w trzech wariantach.

**Zapis: localStorage przeglądarki, nie baza danych** (celowa decyzja użytkownika, 2026-12-15). Bez tabel,
migracji i API. Skutki: plany widać tylko w tej przeglądarce, znikają po wyczyszczeniu jej danych, a osoby
korzystające z jednej przeglądarki widzą te same postacie.

## Etap 1 — Spisanie zasad (potem stop na Twoje sprawdzenie liczb)

- [x] Spisać zasady z poradników. Pełna wersja jest w tymczasowym `CHARACTERS-PLANNER-REFERENCE.md`, który
      użytkownik skasuje po zakończeniu zadania; kod i dokumentacja nie mogą się do niego odwoływać.
      Zasady potrzebne planerowi:

**Start:** 4 statystyki na E i jedna na D; 1 profesja i 1 styl walki na Nowicjuszu za darmo; o darmowych
technikach poradniki nie wspominają, więc 0.

| Poziom | Statystyka | Technika | | Ranga | Styl | Profesja |
| --- | --- | --- | --- | --- | --- | --- |
| E | start | 5 | | Nowicjusz | 20 | 20 |
| D | 15 | 10 | | Wojownik / Znawca | 30 | 30 |
| C | 25 | 15 | | Mistrz / Specjalista | 45 | 45 |
| B | 40 | 25 | | Arcymistrz / Mistrz | 65 | 65 |
| A | 60 | 35 | | — / Arcymistrz | — | 95 |
| S | 90 | 55 | | | | |
| S+ | 135 | 75 | | | | |

(PD; w statystykach, stylach i profesjach płaci się za każdy poziom po kolei, technikę kupuje się od razu
na danym poziomie)

**Ograniczenia:**
- różnica między najwyższą a najniższą statystyką: maks. 2 poziomy
- Opanowanie → najwyższa technika: E→D, D→C, C→B, B→A, A→S, S→S+
- styl → technika stylu: Nowicjusz D, Wojownik B, Mistrz S, Arcymistrz S+; maks. 3 style, 1 Arcymistrz
- profesja → technika profesji: Medyk i Egzorcysta D / B / S / S+, Tropiciel D / B / A / S+;
  dla Kowala i Wynalazcy poradnik nie podaje limitu

**Dochód PD:**
- 3 posty fabularne w miesiącu, zależnie od ciągu: 10, 11, 12 … 20 PD (miesiąc 1–11), od 12. miesiąca 25 PD
- trening: do 10 PD, jeden w miesiącu; wyzwanie: 10–25 PD, jedno w miesiącu
- misje: D 20–30, C 25–40, B 35–50, A 45–70, S 65–90, S+ 85–120; eventy; zespół forum do 10 miesięcznie
- wymiana SK V → 1 PD

**Wydatki:** cztery grupy z tabeli, a poza v1 planera: przeklęte bronie (zakup, ulepszanie, techniki,
pojemność PE, ×3 u NPC), przeklęte przedmioty i lalki (wycena indywidualna). Osobno domeny: wymagają
treningów na 30/40/60 PD.

**Sprzeczności i luki** (z przyjętą interpretacją):
- wyzwanie „do 10 PD” w „Walutach” kontra 10–25 w „Misjach i Wyzwaniach” → 10–25
- „Kręgi” mówią, że krąg podnosi miesięczne wynagrodzenie, a „Waluty” liczą je tylko z ciągu → „Waluty”
- przerwa w aktywności: przyjmujemy powrót do 10 PD (poradnik mówi tylko o „nieprzerwanym ciągu”)
- brak limitu liczby profesji → planer nie ogranicza
- shikigami wymagają też Serca Klątwy, ale bez podanej ilości → planer liczy samo PD
- nie wiadomo, czy PD z treningów do domeny można równocześnie wydać → poza v1

## Etap 2 — `src/apps/characters-planner/rules/`

Bez Reacta, localStorage i `server/*`. Zasady i liczby: etap 1 wyżej. Nic nie odwołuje się do
tymczasowego `CHARACTERS-PLANNER-REFERENCE.md`.

- [x] `types.ts`: `CharacterState` (statystyki, style, profesje, techniki), `Step`, `Character`
      (nazwa, stan startowy, ciąg miesięcy, posiadane PD, stawki, kroki)
  - Krok zapisuje **poziomy docelowe** („Siła → B”), nie „+1”. Po zmianie wcześniejszego kroku cel zostaje
    ten sam, a przelicza się tylko koszt. Cel już osiągnięty kosztuje 0 i niczego nie obniża
  - Technika: nazwa, poziom i źródło (własna, styl albo profesja). Shikigami i bariery to „własna”
- [x] `constants.ts`: kolejność poziomów, polskie nazwy, ceny, limity i nagrody; przy każdej tabeli numer
      wątku forum w komentarzu
- [x] `applyStep.ts`: stan po kroku i lista zakupów z cenami (awans o kilka poziomów = suma)
- [x] `violations.ts`: naruszenia z polskim komunikatem i wielkością przekroczenia:
  - rozpiętość statystyk powyżej 2 poziomów
  - technika ponad Opanowanie
  - technika ponad poziom swojego stylu lub profesji, albo bez tego stylu lub profesji
  - ponad 3 style, ponad 1 Arcymistrz stylu
- [x] `planEarnings.ts`: trzy warianty. Najmniejsza liczba miesięcy, która wystarcza, potem odjęcie zbędnych
      wyzwań, a po nich treningów. Ciąg liczy się dalej od posiadanego
- [x] `evaluateCharacter.ts`: dla każdego kroku stan, zakupy, koszt, brakujące PD, trzy warianty, PD i ciąg
      po kroku. Nadwyżka i ciąg z wybranego wariantu (domyślnie posty + treningi) przechodzą dalej
  - Krok 0: naruszenia to tylko ostrzeżenia
  - Kolejne kroki: blokuje naruszenie nowe lub większe niż krok wcześniej, reszta to ostrzeżenia.
    Sprawdzany jest stan na końcu kroku, więc Opanowanie i technikę można kupić razem
- [x] `index.ts`: barrel

Testy (Vitest, obok plików):

- koszty: E→B = 80 PD; druga profesja od zera do Znawcy = 50 PD; cel już osiągnięty = 0 PD
- przykład z etapu 1, 85 PD od zerowego ciągu: 7 miesięcy samych postów (91); 4 miesiące i 4 treningi (86);
  3 miesiące, 3 treningi i 3 wyzwania (93)
- 60 PD przy ciągu 12 miesięcy: same posty 3 miesiące (75); z treningami 2 miesiące i 1 trening (60)
- nadwyżka i ciąg przechodzą do następnego kroku; brak kosztu = 0 miesięcy
- każde ograniczenie na granicy i tuż za nią; wyjątek z kroku 0 nie blokuje, jego pogłębienie blokuje

## Jak to będzie działać

**`/characters-planner`:** karty postaci (nazwa, liczba kroków, łączny koszt i czas planu), „Nowa postać”
(modal z nazwą, potem od razu strona postaci) i usuwanie z potwierdzeniem. Bez postaci: zachęta do utworzenia
pierwszej. Przy liście informacja, że postacie zapisują się tylko w tej przeglądarce.

**`/characters-planner/[id]`:** kroki jeden pod drugim:

```
Yuji                                   cały plan: 110 PD, 5 miesięcy

Krok 0 · Stan startowy                                      [Edytuj]
  statystyki, style, profesje, techniki · ciąg 0 mies. · 0 PD

Krok 1                                              [Edytuj] [Usuń]
  Siła D → C                  25 PD
  Opanowanie E → D            15 PD
  Technika „Cios” (C)         15 PD
  Walka wręcz → Wojownik      30 PD
  Razem 85 PD · masz 0 PD · brakuje 85 PD
  ▸ Stan po kroku
  Jak zdobyć 85 PD:
   ( ) Same posty           7 miesięcy po 3 posty                     91 PD
   (•) Posty i treningi     4 miesiące po 3 posty, 4 treningi         86 PD
   ( ) Posty, treningi      3 miesiące po 3 posty, 3 treningi,
       i wyzwania           3 wyzwania                                93 PD
  Po kroku zostaje 1 PD, ciąg 4 miesiące

[+ Dodaj krok]
```

- **Krok 0:** nazwa, statystyki, style, profesje, techniki, ciąg miesięcy, posiadane PD oraz przyjmowane PD za
  trening (1–10) i wyzwanie (10–25). Nowa postać ma wszystkie statystyki na E, bez stylu i profesji;
  podpowiedź przypomina, co forum daje na start (jedna statystyka na D, jeden styl i jedna profesja na
  Nowicjuszu). Dopóki nie ma kroków, krok 0 otwiera się od razu do edycji
- **Edycja kroku** w karcie, nie w modalu. Listy pokazują tylko wyższe poziomy, każdy z ceną („B, +65 PD”).
  Koszt, warianty i naruszenia liczą się na żywo
- **„Zapisz” jest zablokowane**, gdy zmiana łamie zasady w tym lub późniejszym kroku; komunikat podaje numer
  kroku. Tak samo usuwanie kroku. Nie blokują naruszenia, które były w planie już przed zmianą, żeby dało się
  go naprawiać po kolei
- **Wybór wariantu PD** zapisuje się od razu i przelicza następne kroki
- Nieznane id → „Nie ma takiej postaci w tej przeglądarce” i powrót do listy

## Etap 3 — Zapis

- [x] `store/charactersStore.ts`, wzór `src/modules/notices/store/dismissedNoticesStore.ts`, klucz
      `mangetsu:characters-planner:characters`: `create(name)`, `update(id, zmiana)`, `remove(id)`
  - Przed każdą zmianą odczytuje aktualny zapis, a zdarzenie `storage` odświeża widok, więc dwie karty nie
    kasują sobie nawzajem danych
  - Stan „jeszcze nie wczytano” oddzielony od „brak postaci”
  - Uszkodzony zapis nie wywraca strony. Gdy zapis się nie uda, `notifyError`, a formularz zostaje otwarty
- [x] `rules/findNewBlocking.ts`: naruszenia dodane przez zmianę, z numerem kroku
- [x] Testy obu: zapis i odczyt, zmiana z innej karty, uszkodzony i nieudany zapis; nowe i wcześniejsze
      naruszenia, naruszenie w późniejszym kroku

## Etap 4 — Interfejs

- [x] `pnpm dlx shadcn@latest add radio-group` (wybór wariantu PD) + eksport w `common/components/ui/index.ts`.
      Bez nowej zależności, bo `radix-ui` już jest
- [x] `utils/`: polska odmiana („1 trening, 2 treningi, 5 treningów”) i opis wariantu PD, z testami
- [x] `components/` (jeden folder na komponent, barrel):
  - lista: `CharactersList`, `CreateCharacterModal`
  - strona postaci: `CharacterPlanner`, `StartCard` + `StartForm`, `PlanTimeline`,
    `StepCard` + `StepForm`
  - wspólne: `RankSelect`, `RanksField` (style i profesje), `TechniquesField`, `NumberField`,
    `StepCosts`, `EarningOptions`, `StateSummary`, `ViolationsAlert`, `ConfirmDeleteModal` (jeden dla postaci i kroku)
- [x] `page/CharactersPlannerPage.tsx` z listą, nowe `page/CharacterPage.tsx` i cienkie
      `src/app/characters-planner/[id]/page.tsx` (`await params`). Link „Wszystkie postacie”
      jest w treści strony, nie w nagłówku

## Etap 5 — Dokumentacja

- [x] `README.md`, opis struktury w `CLAUDE.md`, `PLAN.md` (te szczegóły dopisane na początku, odhaczane
      w trakcie). Potem `CHARACTERS-PLANNER-REFERENCE.md` można skasować

## Ryzyka

- Ceny są w kodzie. Gdy forum zmieni cennik, trzeba poprawić `constants.ts`.

## Poza zakresem v1

Przeklęte bronie i Serca Klątw, domeny, kręgi, licznik PE, udostępnianie planów innym.

## Weryfikacja

- Etap 1: ponowne porównanie każdej tabeli z dokumentami w bazie
- `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- W przeglądarce (od etapu 4): dwie postacie, krok 0, dwa kroki, próba złamania zasady, edycja
  wcześniejszego kroku, odświeżenie strony, szerokość telefonu

---

# Planer postaci: poprawki po przeglądzie

> Status: zrobione (2026-12-16). Oznaczenia jak wyżej: [ ] / [x] / [~]

- [x] `store/charactersStore.ts`: rekord, którego zasady nie umieją policzyć, nadal się nie wyświetla, ale
      `create`, `update` i `remove` zostawiają go w localStorage. Wcześniej kasował go następny zapis
- [x] `rules/violations.ts`: osobne naruszenie rozpiętości dla każdej statystyki ponad limitem
      (`stat-spread:<stat>`). Wcześniej przy wyjątku w kroku 0 dało się dokupić drugą taką statystykę
- [x] `CreateCharacterModal`: podwójne kliknięcie „Utwórz” nie tworzy dwóch postaci
- [x] `PlanTimeline`: usunięcie edytowanego kroku w innej karcie nie blokuje planu
- [x] `pnpm test`, `pnpm lint`, `pnpm exec tsc --noEmit`, `pnpm build`
- [x] Test w przeglądarce: lista z „Weryfikacji” planera wyżej, podwójne „Utwórz”, usunięcie edytowanego
      kroku w drugiej karcie, szerokość telefonu

Przebieg (2026-12-16): testy (375), lint, typy i build przechodzą. W przeglądarce przeszły wszystkie punkty;
szerokość telefonu sprawdzona w ramce 390 px, bez poziomego przewijania. Dane testowe usunięte.

---

# Planer postaci: szerokość, limity, techniki i układ kroków

> Status: zrobione (2026-12-16). Oznaczenia jak wyżej: [ ] / [x] / [~]

Poprawki po pierwszym użyciu planera. Decyzje użytkownika (2026-12-16): **jedna profesja** (poradniki nie podają
limitu, więc to nasza zasada), technika bez informacji, na czym bazuje, krok 0 na pełną szerokość nad siatką
kroków. Zastępuje to wcześniejsze „planer nie ogranicza” liczby profesji i limity technik stylów i profesji.

- [x] Pełna szerokość: lista i strona postaci bez `max-w-4xl`, `p-4` jak w nagłówku
- [x] Kursor globalnie w `src/app/globals.css`: Tailwind v4 nie ustawia go na przyciskach, a shadcn daje opcjom
      selectów i menu `cursor-default`
- [x] `rules/`: `MAX_PROFESSIONS = 1` i naruszenie `profession-count`; usunięte źródło techniki i jego limity.
      Zapisane postacie działają bez migracji
- [x] `RanksField`: licznik w legendzie („Style walki (2/3)”), a po osiągnięciu limitu „Dodaj…” znika.
      Wcześniej w kroku 0 dało się dodać wszystkie style i profesje, z samym ostrzeżeniem
- [x] `TechniquesField`: tylko nazwa i ranga, z nagłówkami kolumn
- [x] Kroki obok siebie (`PlanTimeline`, `StepCard` na `grid-rows-subgrid`): „Razem”, „Jak zdobyć” i „Po kroku”
      w jednej linii. Edytowany krok zajmuje cały rząd
- [x] `README.md`: limity stylów i profesji

Skutek: rangę techniki ogranicza tylko Opanowanie. Planer nie wykryje techniki stylu na B przy Nowicjuszu.

Poza zakresem: `/admin` i `/tutorials/docs` mają dalej `md:p-8`, czyli szerszy margines niż nagłówek.

Przebieg (2026-12-16): testy (367), lint, typy i build przechodzą. W przeglądarce sprawdzone przy 390, 1280
i 1920 px: wyrównanie sekcji, limity w kroku 0 i w kolejnych, edycja środkowego kroku, postać zapisana przed
zmianą i postać z dwiema profesjami. Dane testowe usunięte.

---

# Planer postaci: formularze w oknie modalnym i kafelek „Dodaj krok”

> Status: zrobione (2026-12-16). Oznaczenia jak wyżej: [ ] / [x] / [~]

Formularz rozwijany w siatce przesuwał kafelki, a „Dodaj krok” na pełną szerokość słabo wyglądał. Decyzje
użytkownika (2026-12-16): w oknie modalnym otwiera się nowy krok, edycja kroku i krok 0, a „Dodaj krok” to kafelek
w siatce po ostatnim kroku. Zastępuje to edycję na cały rząd z poprzedniej sekcji.

- [x] `PlanFormModal`: wspólne okno z przewijanym środkiem i stałą wysokością (48rem, najwyżej wysokość ekranu),
      żeby nie skakało, gdy pojawią się koszty. Kliknięcie w tło go nie zamyka, bo skasowałoby wpisane dane
- [x] `StepForm` → `StepFormModal`, `StartForm` → `StartFormModal`, pola w dwóch kolumnach od `md`
- [x] `PlanTimeline`: kafelek „Dodaj krok”; `StartCard` i `StepCard` bez `editing` i `locked`
- [x] Okno kroku 0 otwiera się samo, dopóki postać nie ma kroków i brakuje jej stylu albo profesji
- [x] Krok 0 wymaga co najmniej jednego stylu walki i profesji (`describeMissingStart`); bez nich nie da się go
      zapisać ani dodać kolejnego kroku
- [x] Limit 3 stylów walki i jednego Arcymistrza zostaje, zgodnie z poradnikiem „Style Walki”. Na chwilę był
      zdjęty (2026-12-16) po odpowiedzi admina gry, ale admin nie był pewien

Przebieg (2026-12-16): testy (369), lint, typy i build przechodzą. W przeglądarce sprawdzone: nowa postać, dodanie
i edycja kroku bez przesuwania kafelków, stała wysokość okna, tło i Escape, usunięcie edytowanego kroku w innej
karcie, szerokości 390, 1280 i 1920 px oraz niskie okno 700 px. Dane testowe usunięte.
