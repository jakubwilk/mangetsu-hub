# API, błędy i zdarzenia

## Jedno wejście dla każdej trasy

Każdy Route Handler powstaje przez `defineFeature` (`src/server/feature.ts`). Wyjątkiem jest handler biblioteki
logowania.

```
identyfikator żądania → Origin (mutacje z sesją) → dostęp → handler → wyjątek: raport + 500 z kodem
```

Handler dostaje sprawdzoną sesję i nie powtarza kontroli. Rodzaje dostępu (`access`):

| `access`     | Kto                                           | Sprawdzanie Origin |
| ------------ | --------------------------------------------- | ------------------ |
| `{ roles }`  | wskazane role apki; ROOT zawsze               | mutacje            |
| `'root'`     | tylko ROOT                                    | mutacje            |
| `'internal'` | zewnętrzna automatyzacja ze wspólnym sekretem | nie, brak sesji    |

## Drzewo funkcjonalności

Każda trasa należy do węzła `właściciel › funkcjonalność`. Właścicielem jest mini-apka (`features` w manifeście)
albo hub (`HUB_FEATURES` w `src/apps/features.ts`). Apka z czatem dodaje `RAG_CHAT_FEATURES`. Krok w handlerze
dopisuje trzeci poziom, np. `tutorials › documents › delete`.

## Błędy

| Sytuacja                                                        | Narzędzie            | Odpowiedź                |
| --------------------------------------------------------------- | -------------------- | ------------------------ |
| błędne dane, brak uprawnień (4xx)                               | zwykła odpowiedź     | komunikat, bez raportu   |
| nieobsłużony wyjątek                                            | `trace.step(nazwa)`  | raport i 500 z kodem     |
| handler sam zwraca 5xx                                          | `trace.fail(krok)`   | raport i status z kodem  |
| porażka, którą funkcja przeżywa (powiadomienie, model zapasowy) | `trace.report(krok)` | raport, odpowiedź zwykła |

- Użytkownik widzi kod błędu, np. „(kod: abcd1234)”. To początek identyfikatora żądania, który jest też w logu
  i raporcie.
- Raport zawiera miejsce w drzewie, komunikat, skrócony stos, ścieżkę, metodę i id użytkownika. **Nigdy nie zawiera
  treści żądania.**
- Raportowanie nie rzuca wyjątków. Nieudana wysyłka trafia tylko do logu, więc nie powstaje pętla.

Orkiestracja żądań i błędów jest celowo zwykłym kodem TypeScript w aplikacji, a nie osobnym silnikiem.

## Zdarzenia

`emitEvent` (`src/server/events.ts`) wysyła wszystkie zdarzenia jednym kanałem do zewnętrznej automatyzacji:
`{ type, data, traceId?, occurredAt }`.

| Zdarzenie                       | Kiedy                                            | Najważniejsze dane                                 |
| ------------------------------- | ------------------------------------------------ | -------------------------------------------------- |
| `user.role_changed`             | zmiana roli w dowolnej apce                      | użytkownik, apka, rola (`GUEST` = brak dostępu)    |
| `user.deleted`                  | usunięcie konta                                  | użytkownik, `notify`                               |
| `rag.source_submitted`          | nowe źródło albo edycja dokumentu czeka na zgodę | gotowa treść, `mode`, `changes` przy edycji, autor |
| `rag.document_delete_requested` | prośba o usunięcie dokumentu                     | dokument, liczba chunków, autor                    |
| `system.error`                  | nieoczekiwany błąd                               | miejsce w drzewie, komunikat, skrócony stos        |

Podział pracy: **kod waliduje i przygotowuje dane, automatyzacja powiadamia, pyta o zgodę i woła wewnętrzne API.**
Nowa reakcja na zdarzenie powstaje po stronie automatyzacji, nie w kodzie.

## Wewnętrzne API bazy wiedzy

`/api/internal/rag/documents`, dostęp `'internal'`. Bez skonfigurowanego sekretu całe API jest wyłączone (503).

| Metoda   | Dane                                                                    | Wynik                           |
| -------- | ----------------------------------------------------------------------- | ------------------------------- |
| `GET`    | `?app=`                                                                 | lista dokumentów bez treści     |
| `PUT`    | `app`, `slug`, `category`, `title`, `markdown`, opcjonalnie `sourceUrl` | `{ changed, chunks }`           |
| `PUT`    | `app`, `slug`, `category`, `forumUrl`, opcjonalnie `title`              | jak wyżej, treść pobiera serwer |
| `DELETE` | `?app=&slug=`                                                           | `{ deleted: true }`             |

Zasady zapisu opisuje [rag.md](rag.md).
