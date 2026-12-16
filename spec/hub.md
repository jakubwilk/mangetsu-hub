# Hub i mini-apki

Hub to jedna aplikacja z jednym logowaniem, która udostępnia niezależne mini-apki. Skala: kilkanaście osób,
dlatego prostota jest ważniejsza niż skalowanie.

## Strony

| Ścieżka    | Co pokazuje                                                                 |
| ---------- | --------------------------------------------------------------------------- |
| `/`        | bez sesji logowanie, po zalogowaniu kafelki apek dostępnych dla użytkownika |
| `/pending` | konto czeka na nadanie pierwszej roli                                       |
| `/admin`   | zarządzanie użytkownikami, tylko ROOT                                       |
| `/<apka>`  | mini-apka pod własną ścieżką                                                |

Interfejs jest po polsku i tylko w ciemnym motywie. `src/app/robots.ts` prosi wyszukiwarki, żeby nie indeksowały
żadnej strony.

## Rejestr i manifest

Każda mini-apka to jeden folder `src/apps/<id>/` z plikiem `manifest.ts`. Rejestr `APPS` w `src/apps/index.ts`
składa manifesty w jedną listę. Korzystają z niej kafelki, ochrona ścieżek, kolumny w panelu admina, walidacja ról
i raporty błędów.

Pola manifestu (`src/apps/types.ts`):

| Pole                                        | Znaczenie                                                                 |
| ------------------------------------------- | ------------------------------------------------------------------------- |
| `id`, `path`                                | identyfikator i ścieżka                                                   |
| `name`, `description`, `icon`, `background` | treść i obrazek kafelka (`public/apps/<id>/`)                             |
| `roles`                                     | role apki z etykietami, `USER` zawsze w zestawie                          |
| `enabled`                                   | czy apka działa                                                           |
| `features`                                  | funkcjonalności z API, zobacz [api-events.md](api-events.md)              |
| `rag.categories`                            | tylko dla apek z bazą wiedzy: kategorie dokumentów w kolejności na liście |

Manifest trafia też do przeglądarki i do proxy, więc nie może importować kodu serwerowego ani komponentów.

**Wyłączenie apki** (`enabled: false`): znika z kafelków i panelu admina, a jej strony i API zwracają 404. Role
i dane zostają w bazie. Wewnętrzne API bazy wiedzy dalej ją obsługuje, żeby dało się utrzymywać treść.

## Nowa mini-apka

1. Folder `src/apps/<id>/` z `manifest.ts` i wpis w `APPS`.
2. Cienkie pliki tras w `src/app/<id>/` i, jeśli ma API, w `src/app/api/<id>/`. Tylko re-eksportują `page/`
   i `routes/` apki.
3. Każda trasa API przez `defineFeature`, z funkcjonalnością z manifestu.
4. Tabele własne apki w `prisma/schema/apps/<id>.prisma`, z nazwami `<id>_*`.
5. Czat z bazą wiedzy: zobacz [chat.md](chat.md#nowy-czat).
6. Plik `spec/apps/<id>.md`.

Po dodaniu kafelek widzi tylko ROOT, dopóki nie nada komuś roli.

## Warstwy i granice importów

| Warstwa         | Folder                                   | Może importować                                      |
| --------------- | ---------------------------------------- | ---------------------------------------------------- |
| Routing         | `src/app`                                | wszystko; to jedyne miejsce spotkania apek i modułów |
| Mini-apka       | `src/apps/<id>`                          | siebie, rejestr `apps`, `common`, `chat`             |
| – część serwera | `server/`, `routes/` i `page/` mini-apki | dodatkowo `server/*`                                 |
| Moduły huba     | `src/modules/{hub,auth,admin,notices}`   | siebie, `common`, rejestr `apps`                     |
| Klocek UI czatu | `src/modules/chat`                       | siebie, `common`, rejestr `apps`                     |
| Wspólne UI      | `src/modules/common`                     | tylko siebie                                         |
| Platforma       | `src/server`                             | siebie, rejestr `apps`, z modułów UI tylko typy      |

Granic pilnuje ESLint (`no-restricted-imports` w `eslint.config.mjs`). Wyjątek: Server Action logowania w module
`auth` importuje `server/auth`. Nagłówek `HubHeader` składa kilka modułów,
dlatego leży w `src/app/_components/`, a apki wypełniają tylko jego miejsca na akcje.

Moduły: `common` (powłoka, komponenty `ui/`, `requestJson`, powiadomienia), `hub` (kafelki), `auth` (logowanie, menu
użytkownika), `admin` (użytkownicy i role), `notices` (ogłoszenia), `chat` (interfejs czatu).

## Panel admina

- Lista użytkowników z rolą w każdej włączonej apce. Zmiana roli działa od razu, brak roli oznacza brak dostępu.
- Kont ROOT nie da się tu zmienić ani usunąć.
- Usunięcie konta kasuje też jego sesje, role, rozmowy i liczniki limitów. ROOT wybiera, czy wysłać powiadomienie.
- Zmiana roli i usunięcie konta wysyłają zdarzenie. Nieudana wysyłka **nie cofa zmiany**, a panel pokazuje
  ostrzeżenie (`webhookOk: false`).

## Ogłoszenia i powiadomienia

- Ogłoszenia są wspólne dla huba i leżą w `docs/notices.json` (`id`, `type`: `info` albo `warning`, `message`).
  Otwiera je ikona dzwonka. Odrzucone ogłoszenia pamięta przeglądarka, po `id`, więc nowa treść wymaga nowego `id`.
- Okno ogłoszeń pokazuje wersję z `package.json`. Podbijaj ją przy wydaniu.
- Krótkie komunikaty idą przez `notifyError`, `notifyInfo` i `notifyWarning`. Treść jest ich identyfikatorem,
  więc powtórzony błąd odświeża widoczny komunikat zamiast dokładać kopię.
