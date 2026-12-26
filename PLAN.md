# Plan

> Oznaczenia: [ ] do zrobienia, [~] w toku, [x] ukończone

Tylko otwarte punkty i bieżący plan. Nowy plan dostaje własną sekcję z checkboxami. Po ukończeniu i commicie sekcja
znika, trwałe decyzje przechodzą do [spec/](spec/README.md), a przebieg prac zostaje w historii gita.

## Otwarte punkty

### Obsługa błędów

- [~] Ręczny test w dev: zatrzymana baza → 500 albo 503 z kodem i linia `tutorials › documents › <krok>` w logu;
  do tego `pnpm rag:eval`
- [ ] Po wdrożeniu: kontrolowany albo pierwszy prawdziwy błąd dociera do administratora, a powtórzenia są tłumione.
      Test wysyła prawdziwą wiadomość, więc wymaga zgody
- [ ] Opcjonalnie: jeden `traceId` w całym przepływie. Zewnętrzna automatyzacja oddaje go w wywołaniu wewnętrznego API,
      a `defineFeature` przejmuje go zamiast tworzyć nowy, więc błąd przy akceptacji ma ten sam kod co zgłoszenie

### Interfejs

- [~] Planer w `/admin` jako ROOT: kolumna ról i filtr
- [ ] Przy otwartym oknie modalnym kliknięcie „X” w powiadomieniu zamyka okno, a powiadomienie zostaje. Radix traktuje
      je jako kliknięcie w tło

## Odłożone

- Framework agentowy (z podglądem kroków agenta) dopiero przy pierwszej mini-apce, która będzie agentem. Wymaga zgody na
  nową zależność.

---

## Specyfikacja w `spec/` (2026-12-16)

Wiedza o projekcie była w trzech długich plikach, a `CLAUDE.md` ładuje się do każdej rozmowy. Decyzje: szczegóły
zaplecza zostają w `CLAUDE.md`, `spec/` i `README.md` są neutralne.

- [x] `spec/`: hub, dostęp, API i zdarzenia, baza wiedzy, czat, Poradniki, Planer postaci
- [x] `CLAUDE.md`: tabela odwołań do `spec/` zamiast opisów działania
- [x] `README.md`: krótka wizytówka
- [x] `PLAN.md`: tylko otwarte punkty
- [x] `.env.example` i komentarze w kodzie bez nazw dostawców i hostingu
