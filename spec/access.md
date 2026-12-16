# Logowanie i dostęp

## Logowanie

- Wyłącznie przez Discord (OAuth), bez haseł. Sesje są w bazie (`src/server/auth.ts`).
- Logowanie i wylogowanie to jedyne Server Actions w projekcie, bo wymaga tego biblioteka. Pozostałe zmiany danych
  idą przez Route Handlery.

## Role

- **Role są osobne dla każdej mini-apki.** Tabela `app_roles` przechowuje co najwyżej jedną rolę na parę
  użytkownik + apka. Zestaw ról określa manifest apki, a `USER` jest w nim zawsze.
- **ROOT jest globalny** (`users.isRoot`): ma dostęp do wszystkich włączonych apek i jako jedyny do `/admin`.
  Nadaje się go tylko bezpośrednio w bazie, żeby nie dało się go zdobyć przez interfejs.
- Rola albo apka spoza rejestru jest ignorowana, nawet gdy została w bazie.
- **Nowe konto** nie ma żadnej roli i trafia na `/pending`, dopóki ROOT nie nada mu pierwszej.

## Ochrona stron

`src/proxy.ts` sprawdza każdą stronę:

| Sytuacja                             | Wynik      |
| ------------------------------------ | ---------- |
| brak sesji                           | logowanie  |
| konto bez żadnej roli                | `/pending` |
| `/admin` bez ROOT albo apka bez roli | `/`        |
| wyłączona apka                       | 404        |

Proxy nie rozróżnia ról w obrębie apki. Strona, która wymaga konkretnej roli, sprawdza ją sama.

## Ochrona API

Dostęp sprawdza `defineFeature`, zobacz [api-events.md](api-events.md). Statusy: 401 bez sesji, 403 bez roli,
404 dla wyłączonej apki.

Każda mutacja z sesją musi mieć nagłówek `Origin` zgodny z `Host` **co do hosta** (`verifyOrigin`). Samo
`SameSite=Lax` nie chroni przed żądaniem z sąsiedniej subdomeny, bo przeglądarka uznaje ją za tę samą witrynę.

## Izolacja sesji

Hub może współdzielić domenę z obcymi aplikacjami na innych subdomenach. Dlatego:

- cookies sesji nie mają atrybutu `Domain`, więc nie trafiają do innych subdomen
- przy HTTPS mają prefiks `__Host-`, więc sąsiednia subdomena nie może podrzucić własnego cookie o tej nazwie

Nie ustawiaj `Domain` w cookies i nie luzuj `verifyOrigin`.
