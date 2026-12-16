# Poradniki

Czat, który odpowiada na pytania o zasady forum na podstawie jego poradników. Ścieżka `/tutorials`, kod
`src/apps/tutorials/`. Korzysta z [silnika czatu](../chat.md) i [bazy wiedzy](../rag.md).

## Role

| Rola     | Czat | Zarządzanie dokumentami                |
| -------- | ---- | -------------------------------------- |
| `USER`   | tak  | nie                                    |
| `EDITOR` | tak  | tak, zmiany czekają na akceptację ROOT |
| ROOT     | tak  | tak, zmiany działają od razu           |

## Asystent

Instrukcje są w `server/prompts.ts`. Najważniejsze zasady:

- Fakty wyłącznie z dołączonych fragmentów poradników. Braki asystent nazywa wprost i nie uzupełnia ich wiedzą
  o mandze, bo forum różni się od kanonu.
- Pytanie spoza forum dostaje jedno stałe zdanie. Pytanie o samego asystenta: krótkie przedstawienie się, bez
  szczegółów technicznych.
- Nagrody bazowe i uznaniowe są rozróżniane, a liczby z tabel mają pierwszeństwo przed opisem.

Dostosowanie do treści forum:

- **Synonimy** (`server/synonyms.ts`): słowa graczy są dopisywane do słów z poradników, np. „posty” i „tury” do
  „kolejek”.
- **Koszty PD** (`server/chatConfig.ts`): pytanie o rozwój postaci uruchamia dodatkowe wyszukiwanie cennika i dokłada
  do instrukcji zasady sumowania kosztów.

Obok czatu jest panel z listą dokumentów według kategorii i linkami do wątków.

## Zarządzanie dokumentami

Strona `/tutorials/docs`. Kategorie: Realia, Kompendium, Mechanika, Inne.

- **Dodanie:** link do wątku forum albo plik `.md` z podglądem w edytorze, kategoria i opcjonalny tytuł. Błędy widać
  od razu, jeszcze przed akceptacją.
- **Edycja:** tytuł, kategoria i treść. W dokumencie z forum treść można tylko pobrać ponownie z wątku.
- **Usunięcie:** z potwierdzeniem.

Zmiana od `EDITOR` wysyła [zdarzenie](../api-events.md#zdarzenia) i czeka na decyzję ROOT. Gdy zdarzenia nie da się
wysłać, redaktor dostaje błąd (502) i może spróbować ponownie. ROOT nie zatwierdza własnych zmian, bo byłby to zbędny
krok.

Dokumenty z forum są też regularnie synchronizowane z wątkami przez zewnętrzną automatyzację.

## API

| Trasa                             | Metody                   | Rola             |
| --------------------------------- | ------------------------ | ---------------- |
| `/api/tutorials/chat`             | `POST`                   | `USER`, `EDITOR` |
| `/api/tutorials/sessions`         | `GET`, `DELETE ?id=`     | `USER`, `EDITOR` |
| `/api/tutorials/rate-limit`       | `GET`                    | `USER`, `EDITOR` |
| `/api/tutorials/sources`          | `POST`                   | `EDITOR`         |
| `/api/tutorials/documents/[slug]` | `GET`, `PATCH`, `DELETE` | `EDITOR`         |

ROOT ma dostęp do wszystkich.
