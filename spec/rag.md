# Baza wiedzy (RAG)

Kod: `src/server/rag/`. Baza wiedzy należy do mini-apki z `rag.categories` w manifeście. Jedyną taką apką są dziś
[Poradniki](apps/tutorials.md).

## Dokument

Źródłem prawdy jest tabela `documents`. Treści nie ma w repozytorium.

| Pole          | Znaczenie                                                            |
| ------------- | -------------------------------------------------------------------- |
| `app`, `slug` | razem jednoznacznie wskazują dokument; slug zachowuje polskie litery |
| `title`       | do 200 znaków                                                        |
| `category`    | jedna z kategorii w manifeście apki                                  |
| `markdown`    | znormalizowana treść, do 100 000 znaków                              |
| `contentHash` | skrót treści, rozstrzyga, czy coś się zmieniło                       |
| `sourceUrl`   | link do wątku; jest = dokument z forum, brak = dokument z pliku      |

Dokument dzieli się na chunki (tabela `chunks`) z tekstem, ścieżkami sekcji, indeksem pełnotekstowym i embeddingiem.

## Zapis

Treść zmienia wyłącznie `ingestDocument` (`ingest.ts`):

```
walidacja → normalizacja → skrót
  bez zmian: co najwyżej zapis metadanych, bez embeddingów
  zmiana:    chunking → embeddingi → wymiana dokumentu i chunków w jednej transakcji
```

- Normalizacja ujednolica końce linii i puste wiersze oraz zostawia dokładnie jeden nagłówek `#` na górze. Ta sama
  treść zawsze daje ten sam skrót.
- Embeddingi powstają **przed** transakcją, żeby awaria usługi nie zostawiła dokumentu zapisanego w połowie.
- **Zmiana modelu embeddingów wymaga przeliczenia wszystkich wektorów**, bo wektorów dwóch modeli nie da się porównać.
  Migracja je czyści i w razie potrzeby zmienia wymiar kolumny, a `pnpm rag:embed` liczy od nowa. `rag:load` tego nie
  zrobi, bo pomija niezmienione dokumenty.
- `updatedAt` mówi o ostatniej zmianie dokumentu, nie o ostatniej synchronizacji.

## Wątki forum

`sources/forum.ts` przyjmuje tylko link do wątku skonfigurowanego forum (`…/index.php?showtopic=N`), pobiera jego
wersję do druku i zamienia ją na markdown **bez AI**, więc wynik jest powtarzalny.

- Post staje się sekcją `##`, sekcja posta `###`, a przykład cytatem, żeby jego nagłówki nie udawały sekcji.
- Parametry linku są ignorowane, więc ten sam wątek to zawsze ten sam dokument.
- Zmiana szablonu forum kończy się błędem, a nie cichym zapisem złej treści.
- Statusy: 400 zły link, 422 nierozpoznany wątek, 502 forum nie odpowiada.

## Zgłoszenia i edycja

`submission.ts` przygotowuje nowe źródło, a `edit.ts` zmianę istniejącego. Obie ścieżki walidują i konwertują treść
od razu, więc osoba zatwierdzająca widzi dokładnie to, co trafi do bazy.

| Przypadek                                      | Wynik                                                          |
| ---------------------------------------------- | -------------------------------------------------------------- |
| wątek już jest w bazie                         | aktualizacja tego dokumentu; bez podanego tytułu zostaje stary |
| nowy wątek, slug z tytułu zajęty               | slug z dopisanym numerem wątku                                 |
| plik o tej samej nazwie co istniejący dokument | aktualizacja                                                   |
| plik, który nadpisałby dokument z forum        | 409, trzeba zgłosić link do wątku                              |
| edycja bez żadnej zmiany                       | 400                                                            |

Tytuł pliku: podany w formularzu, potem pierwszy nagłówek `#`, na końcu nazwa pliku.

**Treść dokumentu z forum zmienia się tylko na forum.** W aplikacji można zmienić jego tytuł i kategorię albo pobrać
aktualną treść. Inaczej najbliższa synchronizacja skasowałaby poprawki.

## Chunking

`chunker.ts`: ok. 650 tokenów na chunk, zakładka ok. 100 tokenów (liczone jako 4 znaki na token).

- Każdy chunk zna ścieżki sekcji, przez które przechodzi. Chunk ucięty w środku sekcji dostaje jej nazwę na
  początku, bo inaczej model przypisuje treść do złego tematu.
- Za długi akapit jest dzielony po liniach, potem po zdaniach. Każdy kawałek tabeli powtarza jej nagłówek.

## Wyszukiwanie

`searchChunks` (`search.ts`) łączy trzy metody i zwraca 5 najlepszych chunków, a potem rozszerza kontekst.

1. **Pełny tekst:** wszystkie słowa, a przy zbyt małej liczbie trafień dowolne z nich. Synonimy apki dotyczą tylko
   tej metody.
2. **Podobieństwo znaków** (trigramy): literówki i odmiana, z połową wagi pełnego tekstu.
3. **Embeddingi:** z podwójną wagą, bo pytania rzadko powtarzają słowa poradnika. Po błędzie albo
   8 s bez odpowiedzi wynik powstaje bez nich, a awaria jest zgłaszana (`onError`), bo inaczej byłaby niewidoczna.

Listy łączy Reciprocal Rank Fusion, czyli pozycje zamiast nieporównywalnych wyników.

**Rozszerzenie kontekstu:** każde trafienie, w kolejności rankingu, dociąga najszerszą grupę, która mieści się we
wspólnym budżecie 12 000 znaków: cały dokument, sekcję albo podsekcję. Pojedynczy chunk często pokazuje tylko
część odpowiedzi, a bez budżetu szerokie pytanie zalałoby model tekstem.

## Skrypty

| Polecenie                   | Działanie                                                                     |
| --------------------------- | ----------------------------------------------------------------------------- |
| `pnpm rag:dump <plik.json>` | zrzut dokumentów bez wektorów                                                 |
| `pnpm rag:load <plik.json>` | wczytanie zrzutu; niezmienione dokumenty są pomijane                          |
| `pnpm rag:embed`            | embeddingi dla chunków, które ich nie mają; można przerwać i wznowić          |
| `pnpm rag:eval --save`      | zapis wyniku bazowego wyszukiwania                                            |
| `pnpm rag:eval`             | porównanie z wynikiem bazowym; zgłasza różnice i brak oczekiwanych dokumentów |

`rag:eval` kończy się błędem, gdy zawiedzie wyszukiwanie wektorowe, i nie zapisuje wtedy wyniku bazowego.

Przed zmianą chunkingu, wyszukiwania albo synonimów zapisz wynik bazowy, a po zmianie go porównaj.
