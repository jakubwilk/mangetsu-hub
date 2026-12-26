# Silnik czatu

Wspólny dla mini-apek z bazą wiedzy. Serwer: `src/server/chat/`, interfejs: `src/modules/chat/`. Wyszukiwanie opisuje
[rag.md](rag.md).

## Przebieg zapytania

```
rezerwacja limitu → [klasyfikator wiadomości ∥ wyszukiwanie w bazie wiedzy] → prompt → model → strumień → zapis
```

- Limit jest rezerwowany **przed** płatnymi wywołaniami. Odrzucenie i błąd go zwalniają.
- Wiadomość jest przycinana do 1000 znaków.
- Klasyfikator działa równolegle z wyszukiwaniem, żeby nie wydłużać czekania.
- Awaria klasyfikatora (błąd, 5 s bez odpowiedzi, nierozpoznany werdykt) przepuszcza wiadomość, żeby nie blokować
  czatu, ale powstaje raport `guardrail`. Awaria wyszukiwania wektorowego daje raport `search`.

| Werdykt klasyfikatora      | Odpowiedź                                      | Limit     | Historia |
| -------------------------- | ---------------------------------------------- | --------- | -------- |
| zwykła wiadomość           | odpowiedź modelu                               | zużyty    | zapis    |
| język inny niż polski      | stały komunikat, bez wywołania głównego modelu | zwolniony | brak     |
| próba przejęcia instrukcji | 400                                            | zwolniony | brak     |

## Kontekst dla modelu

- Fragmenty bazy wiedzy idą razem z pytaniem, a nie w instrukcji systemowej. Dzięki temu model nie myli
  wcześniejszego pytania z bieżącym.
- Z historii trafia 6 ostatnich wiadomości, a odpowiedzi asystenta są skracane do 400 znaków. Długie odpowiedzi
  skłaniały model do powtarzania własnych błędów.
- Poprzednie pytanie dostaje osobne, mniejsze wyszukiwanie (2 chunki, bez rozszerzania), bo „a skąd je wziąć?” nie
  zawiera tematu. Tak samo działają dodatkowe wyszukiwania apki (`extraSearches`).

## Modele

- Model główny i zapasowy mają zgodny interfejs. Zapasowy włącza się sam, gdy główny zawiedzie **przed pierwszym
  znakiem odpowiedzi**. Później zmiana dałaby zlepek dwóch odpowiedzi, więc użytkownik widzi błąd.
- Model zapasowy jest też klasyfikatorem, więc musi przyjmować `temperature` i odpowiadać **bez myślenia**: werdykt ma
  limit 5 tokenów.
- Bez skonfigurowanego modelu głównego czat od razu używa zapasowego.
- Brak nazwy modelu to błąd konfiguracji: użytkownik go widzi, zamiast dostać po cichu gorszy wynik.
- Myślenie i odpowiedź mają osobne budżety (`src/server/ai/budget.ts`). Model, który myśli za długo bez odpowiedzi,
  jest przerywany. To ograniczenie modelu, nie awaria, więc nie powstaje raport.
- Odpowiedź ucięta limitem dostaje dopisek z zachętą do dopytania.

## Strumień

Odpowiedź to Server-Sent Events:

| Zdarzenie  | Treść                                                     |
| ---------- | --------------------------------------------------------- |
| `thinking` | fragment myślenia; widoczny na żywo, nigdzie nie zapisany |
| `token`    | fragment odpowiedzi                                       |
| `done`     | koniec, z liczbą zużytych zapytań                         |
| `error`    | komunikat z kodem błędu                                   |

Rozłączenie klienta przerywa wywołanie modelu. Strumień bez `done` i `error` przeglądarka uznaje za zerwany. Przy
każdym błędzie usuwa pytanie i częściową odpowiedź, bo serwer zapisuje tylko pełną wymianę.

## Limit dzienny

- Liczony na użytkownika i mini-apkę, nie na adres IP (tabela `rate_limits`).
- Domyślnie 20 zapytań, z konfiguracji albo z `dailyLimit` apki. Zeruje się o północy UTC. Po przekroczeniu: 429.
- Licznik rośnie atomowo, więc równoległe zapytania go nie ominą.
- Usunięcie rozmowy nie oddaje limitu.

## Historia rozmów

- `conversations` przechowuje właściciela, apkę, `sessionId` i adres IP do audytu. `messages` przechowuje treść, liczbę
  tokenów i model.
- **Rozmowa należy do użytkownika.** Odczyt, lista i usuwanie zawsze filtrują po użytkowniku i apce
  (`src/server/conversations.ts`). Sam `sessionId` powstaje w przeglądarce i nie daje dostępu.
- Przeglądarka trzyma kopię w localStorage (`mangetsu:<apka>:chat-sessions`), żeby pokazać historię od razu. Przy
  starcie usuwa rozmowy, których serwer nie zna.

## Nowy czat

1. W manifeście: `rag.categories` i `...RAG_CHAT_FEATURES` w `features`.
2. `RagChatConfig` w `server/` apki: role, instrukcja systemowa, wiadomość z fragmentami, opcjonalnie synonimy,
   dodatkowe wyszukiwania i limit.
3. `createRagChatRoutes(config)` w `routes/` i cienkie trasy `chat`, `sessions`, `rate-limit` w `src/app/api/<id>/`.
4. Strona z `ChatShell`, `ChatView` i `ChatSidebar` z modułu `chat`.
