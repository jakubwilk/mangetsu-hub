# Specyfikacja Mangetsu Hub

Opis tego, jak aplikacja działa i dlaczego tak. Każdy temat ma osobny plik, żeby dało się przeczytać tylko ten,
którego dotyczy zmiana.

| Plik                                                     | Przeczytaj, gdy zmieniasz                                                        |
| -------------------------------------------------------- | -------------------------------------------------------------------------------- |
| [hub.md](hub.md)                                         | kafelki, rejestr mini-apek, granice modułów, panel admina, ogłoszenia, nową apkę |
| [access.md](access.md)                                   | logowanie, role, ochronę stron i API, cookies sesji                              |
| [api-events.md](api-events.md)                           | Route Handlery, obsługę błędów, zdarzenia, wewnętrzne API                        |
| [rag.md](rag.md)                                         | dokumenty bazy wiedzy, import z forum, chunking, wyszukiwanie                    |
| [chat.md](chat.md)                                       | silnik czatu, strumień odpowiedzi, modele, limity, historię rozmów               |
| [apps/tutorials.md](apps/tutorials.md)                   | Poradniki                                                                        |
| [apps/characters-planner.md](apps/characters-planner.md) | Planer postaci i zasady rozwoju z forum                                          |

Plik `apps/<id>.md` odpowiada folderowi `src/apps/<id>/`. Nowa mini-apka dostaje własny plik i wiersz w tabeli.

## Zasady pisania

- **Neutralnie.** Bez nazw dostawców, modeli i hostingu, bez adresów serwerów, domen, identyfikatorów
  i sekretów. Piszemy „model główny”, „model zapasowy”, „zewnętrzna automatyzacja”. Wyjątkiem są linki do
  publicznych poradników forum, gdy są źródłem zasad.
- **Stan obecny i powód decyzji**, bez przebiegu prac. Bieżące plany są w `PLAN.md`.
- **Jeden temat w jednym miejscu**, reszta przez link.
- **Kod jest źródłem prawdy.** Zmiana zachowania obejmuje zmianę specyfikacji.
