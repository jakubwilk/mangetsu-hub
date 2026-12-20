# Planer postaci

Plan rozwoju postaci krok po kroku: ile Punktów Doświadczenia (PD) kosztuje i jak je zdobyć. Ścieżka
`/characters-planner`, kod `src/apps/characters-planner/`, jedyna rola to `USER`.

Pierwsza część opisuje aplikację, druga [zasady forum](#zasady-forum), z których liczy. Wszystko powstaje ze stałych
w kodzie, bez AI.

## Jak działa aplikacja

### Zapis tylko w przeglądarce

Postacie są w localStorage (`mangetsu:characters-planner:characters`), **celowo bez tabel i API**. Plan widać więc tylko
w tej przeglądarce i znika razem z jej danymi.

- Każda zmiana zaczyna się od odczytu aktualnego zapisu, a druga karta odświeża widok. Karty nie kasują sobie danych.
- Zapis, którego nie da się policzyć, jest niewidoczny, ale zostaje nienaruszony.

### Kroki

- **Krok 0** to stan startowy: nazwa, statystyki, style walki, profesja, techniki, ciąg aktywnych miesięcy, posiadane PD,
  przyjmowane PD za trening i wyzwanie, liczba ukończonych wyzwań oraz posiadane Serca Klątw w każdym kręgu.
- **Krok 0 wymaga co najmniej jednego stylu walki i profesji.** Bez nich nie da się go zapisać ani dodać kolejnego
  kroku. Dopóki postać nie ma kroków i czegoś brakuje, jego okno otwiera się samo.
- **Kolejny krok zapisuje poziomy docelowe** („Siła → B”), nie przyrosty. Po zmianie wcześniejszego kroku cel zostaje,
  a przelicza się cena. Cel już osiągnięty kosztuje 0.
- **Techniki przechodzą do kolejnych kroków.** Formularz kroku pokazuje techniki posiadane przed nim (poza tymi na S+)
  i pozwala podnieść ich poziom. Nazwę zmienia się w kroku, w którym technikę kupiono. Podniesienie też jest celem:
  gdy wcześniejszy krok już go osiągnął, kosztuje 0, a gdy technika zniknęła z planu, staje się zwykłym zakupem.
- Wybrany sposób zdobycia PD zapisuje się od razu i przelicza następne kroki.
- **Zrealizowany:** checkbox w rogu karty kroku zaznacza krok jako rozegrany. Tylko wyróżnia kartę, niczego nie blokuje
  i nie zmienia wyliczeń.

### Co blokuje zapis

Sprawdzane są: rozpiętość statystyk, poziom technik względem Opanowania, liczba stylów, liczba Arcymistrzów i liczba
profesji (`rules/violations.ts`).

| Miejsce             | Naruszenie zasad                                                           |
| ------------------- | -------------------------------------------------------------------------- |
| krok 0              | tylko ostrzega, bo postać mogła dostać na forum wyjątek                    |
| kolejne kroki       | blokuje zapis, także gdy zmiana albo usunięcie kroku psuje krok późniejszy |
| odziedziczone       | nie blokuje, dopóki się nie pogłębia                                       |
| obecne przed zmianą | nie blokuje, żeby zepsuty plan dało się naprawiać po kolei                 |

Liczy się stan na końcu kroku, więc Opanowanie i technikę, która go wymaga, można kupić razem. Formularz i tak nie
pozwala dodać czwartego stylu ani drugiej profesji, również w kroku 0.

### Interfejs

- Krok 0 zajmuje całą szerokość, a pod nim kroki stoją obok siebie. „Razem”, „Jak zdobyć” i „Po kroku” są we wszystkich
  kafelkach na tej samej wysokości. Za ostatnim krokiem jest kafelek „Dodaj krok”.
- Formularze otwierają się w oknie o stałej wysokości, żeby kafelki i okno nie skakały. Kliknięcie w tło nie zamyka okna,
  bo skasowałoby wpisane dane.

### Poza zakresem

Przeklęte bronie, wydatki Serc Klątw i ich wymiana, domeny, kręgi, pojemność energii i udostępnianie planów. Zasady
dla części z nich są spisane niżej na przyszłość.

---

## Zasady forum

- **Źródło:** poradniki forum i wątek „Treningi”, którego nie ma w bazie wiedzy.
- **Stan na:** 2026-12-15.
- **W kodzie:** `src/apps/characters-planner/rules/constants.ts`. Gdy forum zmieni cennik, popraw oba miejsca.
- Miejsca, w których poradniki milczą albo sobie przeczą, zbiera sekcja [Sprzeczności i luki](#sprzeczności-i-luki).

### Stan startowy postaci

| Element         | Na start, za darmo                          | Źródło                                                                 |
| --------------- | ------------------------------------------- | ---------------------------------------------------------------------- |
| Statystyki      | 4 na poziomie E i 1 wybrana na poziomie D   | [Sklep Jujutsu](https://mangetsu.jcink.net/index.php?showtopic=39)     |
| Profesja        | 1 wybrana na poziomie Nowicjusz             | [Sklep Jujutsu](https://mangetsu.jcink.net/index.php?showtopic=39)     |
| Styl walki      | 1 wybrany na poziomie Nowicjusz             | [Style Walki](https://mangetsu.jcink.net/index.php?showtopic=37)       |
| Techniki        | brak (poradniki nie wspominają o darmowych) | [Sklep Jujutsu](https://mangetsu.jcink.net/index.php?showtopic=39)     |
| Krąg czarownika | VII                                         | [Kręgi Czarowników](https://mangetsu.jcink.net/index.php?showtopic=50) |

**Statystyki:** Siła, Wytrzymałość, Szybkość, Zręczność, Opanowanie.

**Poziomy statystyk i technik**, od najniższego: E, D, C, B, A, S, S+.

**Profesje:** Medyk, Wynalazca, Kowal, Tropiciel, Egzorcysta.

**Style walki:** walka wręcz, bronią sieczną, bronią obuchową, bronią drzewcową, bronią łańcuchową, bronią
dystansową, bronią egzotyczną, bronią palną.

### Na co wydaje się PD

Ceny pochodzą ze [Sklepu Jujutsu](https://mangetsu.jcink.net/index.php?showtopic=39).

#### Statystyki

Każdy poziom trzeba wykupić po kolei, a koszty się sumują.

| Awans na | Koszt  | Łącznie od E |
| -------- | ------ | ------------ |
| D        | 15 PD  | 15 PD        |
| C        | 25 PD  | 40 PD        |
| B        | 40 PD  | 80 PD        |
| A        | 60 PD  | 140 PD       |
| S        | 90 PD  | 230 PD       |
| S+       | 135 PD | 365 PD       |

Przykład: awans z E na B to D + C + B = 15 + 25 + 40 = **80 PD**.

#### Techniki

Technikę kupuje się od razu na wybranym poziomie, bez wykupywania niższych. Podniesienie posiadanej techniki planer
wycenia na pełną cenę nowego poziomu (C → B = 25 PD).

| Poziom | Koszt |
| ------ | ----- |
| E      | 5 PD  |
| D      | 10 PD |
| C      | 15 PD |
| B      | 25 PD |
| A      | 35 PD |
| S      | 55 PD |
| S+     | 75 PD |

- Ceny są takie same dla technik własnych, stylów walki, profesji, shikigami i barier.
- Shikigami i inne chowańce wymagają dodatkowo Serca Klątwy (SK), ale poradniki nie podają którego.
- Poradniki mówią, że technik się nie ulepsza (planer i tak pozwala, patrz
  [Sprzeczności i luki](#sprzeczności-i-luki)). Zamiast tego działa
  [gradacja](https://mangetsu.jcink.net/index.php?showtopic=43): przy tworzeniu techniki np. poziomu A gracz
  może dostać zgodę na używanie jej słabszych wersji, np. C i D.

#### Profesje

Każdy poziom trzeba wykupić po kolei. Kolumna „od darmowego Nowicjusza” dotyczy pierwszej profesji,
a „od zera” każdej następnej.

| Poziom      | Koszt | Łącznie od darmowego Nowicjusza | Łącznie od zera |
| ----------- | ----- | ------------------------------- | --------------- |
| Nowicjusz   | 20 PD | 0 PD                            | 20 PD           |
| Znawca      | 30 PD | 30 PD                           | 50 PD           |
| Specjalista | 45 PD | 75 PD                           | 95 PD           |
| Mistrz      | 65 PD | 140 PD                          | 160 PD          |
| Arcymistrz  | 95 PD | 235 PD                          | 255 PD          |

#### Style walki

Każdy poziom trzeba wykupić po kolei.

| Poziom     | Koszt | Łącznie od darmowego Nowicjusza | Łącznie od zera |
| ---------- | ----- | ------------------------------- | --------------- |
| Nowicjusz  | 20 PD | 0 PD                            | 20 PD           |
| Wojownik   | 30 PD | 30 PD                           | 50 PD           |
| Mistrz     | 45 PD | 75 PD                           | 95 PD           |
| Arcymistrz | 65 PD | 140 PD                          | 160 PD          |

#### Przeklęte bronie (poza planerem)

| Krąg broni | Koszt | Najsłabszy kowal, który ją wykuje |
| ---------- | ----- | --------------------------------- |
| VII        | 5 PD  | Nowicjusz                         |
| VI         | 10 PD | Znawca                            |
| V          | 15 PD | Znawca                            |
| IV         | 25 PD | Specjalista                       |
| III        | 35 PD | Specjalista                       |
| II         | 55 PD | Mistrz                            |
| I          | 75 PD | Arcymistrz                        |

- Broń wykonana lub ulepszona „za kulisami” przez NPC kosztuje **trzy razy więcej**.
- Ulepszenie kosztuje różnicę między ceną docelowego i obecnego kręgu.
- Zwykłą broń można doprowadzić do VII kręgu bez PD: po pięciu zgłoszeniach nasycenia albo u kowala
  na poziomie co najmniej Znawcy.
- Pojemność Przeklętej Energii (PE) broni: 1 PD za każde 5 PE.
- Techniki broni kosztują tyle PD, co zwykłe techniki. Wcześniej trzeba odblokować zdolność za Serca Klątw (SK):

| Zdolność broni         | Odblokowanie | Minimalny krąg broni |
| ---------------------- | ------------ | -------------------- |
| Fabularna pasywka      | SK VII       | VI                   |
| Użytkowa pasywka       | SK VI        | V                    |
| Technika maks. B       | SK IV        | IV                   |
| Technika maks. A       | SK III       | III                  |
| Mała zdolność wrodzona | SK II        | II                   |
| Duża zdolność wrodzona | SK I         | I                    |

Szczegóły: [Rzeczy Przeklęte](https://mangetsu.jcink.net/index.php?showtopic=472).

#### Pozostałe (poza planerem)

- **Przeklęte przedmioty i przeklęte ciała (lalki):** wyceniane indywidualnie w „Warsztacie”, stałego
  cennika nie ma. Oprócz PD wymagają Serc Klątw. Wynalazca ma zniżki: 25% na przedmioty ze swojego poziomu, 50% na niższe, a jako
  Arcymistrz 50% na wszystkie. Jego przedmioty VII kręgu nic nie kosztują.
- **[Domeny](https://mangetsu.jcink.net/index.php?showtopic=35):** nie mają ceny w sklepie. Wymagają treningów
  o łącznej wartości:

| Domena       | Treningi na łącznie | Minimalny krąg | Minimalne Opanowanie | Dodatkowo           |
| ------------ | ------------------- | -------------- | -------------------- | ------------------- |
| Prosta       | 30 PD               | IV             | B                    | —                   |
| Niekompletna | 40 PD               | III            | A                    | —                   |
| Kompletna    | 60 PD               | II             | S                    | Niekompletna Domena |

### Ograniczenia rozwoju

#### Statystyki

Różnica między najwyższą a najniższą statystyką może wynosić **maksymalnie 2 poziomy**. Jeśli choć jedna
jest na E, żadna inna nie może przekroczyć C.

#### Opanowanie a poziom technik

| Opanowanie | Najwyższa dostępna technika |
| ---------- | --------------------------- |
| E          | D                           |
| D          | C                           |
| C          | B                           |
| B          | A                           |
| A          | S                           |
| S          | S+                          |
| S+         | S+                          |

Źródło: [Statystyki](https://mangetsu.jcink.net/index.php?showtopic=15), sekcja „Opanowanie”.

#### Style walki

- Postać może rozwijać najwyżej **3 style**.
- **Arcymistrzem** może zostać tylko w jednym.
- Poziom stylu ogranicza techniki, które na nim bazują. **Planer tego nie sprawdza**, bo nie pyta, na czym bazuje
  technika:

| Poziom stylu | Najwyższa technika stylu |
| ------------ | ------------------------ |
| Nowicjusz    | D                        |
| Wojownik     | B                        |
| Mistrz       | S                        |
| Arcymistrz   | S+                       |

#### Profesje

Postać może mieć **jedną profesję**. To nasza decyzja (2026-12-16), poradniki nie podają limitu.

Poziom profesji ogranicza jej techniki. **Planer tego nie sprawdza**, tak jak przy stylach:

| Poziom profesji | Medyk | Egzorcysta | Tropiciel | Kowal, Wynalazca |
| --------------- | ----- | ---------- | --------- | ---------------- |
| Nowicjusz       | D     | D          | D         | nie podano       |
| Znawca          | B     | B          | B         | nie podano       |
| Specjalista     | S     | S          | A         | nie podano       |
| Mistrz          | S+    | S+         | S+        | nie podano       |
| Arcymistrz      | S+    | S+         | S+        | nie podano       |

Źródło: [Profesje](https://mangetsu.jcink.net/index.php?showtopic=38). Opisy Medyka, Wynalazcy, Tropiciela
i Egzorcysty mają na forum dopisek „w budowie”, więc mogą się zmienić.

### Skąd bierze się PD

#### Co miesiąc

| Źródło                       | Nagroda         | Limit                   | Źródło zasady                                                         |
| ---------------------------- | --------------- | ----------------------- | --------------------------------------------------------------------- |
| Aktywność: 3 posty fabularne | 10–25 PD, niżej | 1 raz w miesiącu        | [Waluty](https://mangetsu.jcink.net/index.php?showtopic=41)           |
| Trening                      | do 10 PD        | 1 w miesiącu            | [Treningi](https://mangetsu.jcink.net/index.php?showtopic=141)        |
| Wyzwanie                     | 10–25 PD        | 1 rozliczone w miesiącu | [Misje i Wyzwania](https://mangetsu.jcink.net/index.php?showtopic=44) |
| Praca w zespole forum        | do 10 PD        | miesięcznie             | [Waluty](https://mangetsu.jcink.net/index.php?showtopic=41)           |

#### Aktywność: ciąg miesięcy

Nagroda rośnie z każdym kolejnym miesiącem nieprzerwanej aktywności.

| Miesiąc ciągu | Nagroda | Łącznie od początku ciągu |
| ------------- | ------- | ------------------------- |
| 1             | 10 PD   | 10 PD                     |
| 2             | 11 PD   | 21 PD                     |
| 3             | 12 PD   | 33 PD                     |
| 4             | 13 PD   | 46 PD                     |
| 5             | 14 PD   | 60 PD                     |
| 6             | 15 PD   | 75 PD                     |
| 7             | 16 PD   | 91 PD                     |
| 8             | 17 PD   | 108 PD                    |
| 9             | 18 PD   | 126 PD                    |
| 10            | 19 PD   | 145 PD                    |
| 11            | 20 PD   | 165 PD                    |
| 12 i dalej    | 25 PD   | 190 PD, potem +25 PD      |

Liczą się odpisy w luźnych wątkach, wyzwaniach, misjach i eventach, także jako Mistrz Gry. **Posty
treningowe się nie liczą.**

#### Wyzwanie

| Minimalna liczba kolejek | Nagroda bazowa | Z maksymalnym dodatkiem uznaniowym (+10 PD) |
| ------------------------ | -------------- | ------------------------------------------- |
| 10                       | 10 PD          | 20 PD                                       |
| 12                       | 12 PD          | 22 PD                                       |
| 15                       | 15 PD          | 25 PD                                       |

#### Nieregularne

| Ranga misji | Nagroda   |
| ----------- | --------- |
| D           | 20–30 PD  |
| C           | 25–40 PD  |
| B           | 35–50 PD  |
| A           | 45–70 PD  |
| S           | 65–90 PD  |
| S+          | 85–120 PD |

- **Eventy i duże wydarzenia fabularne:** PD ustalane osobno dla każdego.
- **Wymiana Serca Klątwy:** SK V → 1 PD. W drugą stronę, z PD na SK, wymienić się nie da.

Misji i eventów planer nie wlicza, bo zależą od ogłoszeń i Mistrza Gry.

### Serca Klątw (SK)

Druga waluta, potrzebna do przeklętych broni, przedmiotów i ciał oraz shikigami. Najniższy krąg to VII,
najwyższy I. Źródło: [Waluty](https://mangetsu.jcink.net/index.php?showtopic=41).

Planer liczy tylko bilans: serca z kroku 0 plus te z treningów i wyzwań planowanych w kolejnych krokach. Wydatków nie
liczy, bo stałe ceny w SK mają tylko zdolności przeklętej broni (tabela wyżej), a przedmioty, lalki i shikigami ceny
nie mają.

| Misja | Nagroda |
| ----- | ------- |
| D     | SK VI   |
| C     | SK V    |
| B     | SK IV   |
| A     | SK III  |
| S     | SK II   |
| S+    | SK I    |

| Które wyzwanie postaci | Nagroda |
| ---------------------- | ------- |
| 1–10                   | SK VII  |
| 11–20                  | SK VI   |
| 21–30                  | SK V    |
| 31 i dalej             | SK IV   |

**Trening** oceniony na co najmniej 6 PD daje dodatkowo SK VII. Planer daje je za każdy planowany trening, gdy
przyjęte PD za trening wynoszą co najmniej 6. Numer wyzwania liczy od ukończonych wyzwań z kroku 0.

Wymiana działa w obie strony:

| Niższe serca | Wyższe serce |
| ------------ | ------------ |
| 7 × SK VII   | 1 × SK VI    |
| 6 × SK VI    | 1 × SK V     |
| 5 × SK V     | 1 × SK IV    |
| 4 × SK IV    | 1 × SK III   |
| 3 × SK III   | 1 × SK II    |
| 2 × SK II    | 1 × SK I     |

### Jak planer liczy PD

1. Koszt kroku to suma wszystkich zakupów w tym kroku, liczona od stanu po poprzednim kroku.
2. Od kosztu odejmowane są posiadane PD. Resztę trzeba zdobyć.
3. Planer pokazuje trzy warianty: same posty, posty i treningi oraz posty, treningi i wyzwania.
4. W każdym wariancie szuka najmniejszej liczby miesięcy, która wystarczy. Potem odejmuje zbędne wyzwania,
   a po nich zbędne treningi.
5. Domyślnie przyjmuje 10 PD za trening (maksimum) i 10 PD za wyzwanie (pewne minimum). Gracz może zmienić
   obie wartości.
6. Nadwyżka PD, wydłużony ciąg aktywności, zdobyte Serca Klątw i liczba wyzwań przechodzą do następnego kroku.

**Przykład.** Postać bez ciągu i bez PD chce podnieść Siłę z D na C (25), Opanowanie z E na D (15), kupić
technikę poziomu C (15) i awansować styl z Nowicjusza na Wojownika (30). Razem **85 PD**.

| Wariant                    | Miesiące | Rozbicie                                     | Razem |
| -------------------------- | -------- | -------------------------------------------- | ----- |
| Same posty                 | 7        | posty 91                                     | 91 PD |
| Posty i treningi           | 4        | posty 46 + 4 treningi × 10                   | 86 PD |
| Posty, treningi i wyzwania | 3        | posty 33 + 3 treningi × 10 + 3 wyzwania × 10 | 93 PD |

### Sprzeczności i luki

| Temat                           | Co mówią poradniki                                                                                      | Co przyjmuje planer                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| Nagroda za wyzwanie             | „Waluty”: do 10 PD. „Misje i Wyzwania”: 10/12/15 PD bazowo i do 10 PD uznaniowo                         | 10–25 PD (decyzja z 2026-12-15)                           |
| Krąg a miesięczne wynagrodzenie | „Kręgi Czarowników”: wyższy krąg zwiększa wynagrodzenie. „Waluty”: zależy ono tylko od ciągu aktywności | tabela z „Walut”                                          |
| Przerwa w aktywności            | Mowa tylko o „nieprzerwanym ciągu”, bez opisu skutków przerwy                                           | po przerwie ciąg zaczyna się od nowa, czyli od 10 PD      |
| Darmowe techniki na start       | Brak informacji                                                                                         | brak darmowych technik                                    |
| Liczba profesji                 | Brak limitu; cena Nowicjusza sugeruje, że można mieć więcej niż jedną                                   | jedna profesja (decyzja z 2026-12-16)                     |
| Techniki Kowala i Wynalazcy     | Brak limitu poziomu zależnego od rangi profesji                                                         | ogranicza tylko Opanowanie                                |
| Serca Klątw za shikigami        | „Waluty” mówią, że są wymagane, ale żaden cennik nie podaje kręgu ani liczby                            | technika shikigami kosztuje tylko PD                      |
| Podnoszenie technik             | Technik się nie ulepsza, kupuje się je od razu na danym poziomie                                        | podniesienie za pełną cenę poziomu (decyzja z 2026-12-20) |
| Wydatki Serc Klątw              | Cennik tylko dla zdolności przeklętej broni; przedmioty, ciała i summony bez ceny („w budowie”)         | planer liczy tylko zdobyte SK, bez wydatków               |
| Treningi do domeny              | Nie wiadomo, czy zdobyte na nich PD można jednocześnie wydać na rozwój                                  | domeny poza planerem                                      |
