# gsheets-supplier-autoformat

Google Apps Script utrzymujący czytelność długich arkuszy zamówień u dostawców
płyt meblowych — naprzemienne kolorowanie wierszy przy każdej edycji i skok do
ostatniego wypełnionego wiersza przy otwarciu pliku.

Wdrożone w małej firmie produkcyjnej po migracji czterech plików LibreOffice
(`.ods`) do jednego arkusza Google z zakładkami per dostawca.

## Problem

Zamówienia u dostawców prowadzone były w czterech osobnych plikach `.ods` na
dysku sieciowym. Skutki:

- brak pracy równoległej — plik blokowany przez pierwszą osobę, która go otworzy,
- brak historii zmian i realnego backupu poza kopią całego udziału,
- ręczne kolorowanie wierszy, które rozjeżdżało się po każdym wklejeniu danych,
- arkusze urosły do setek wierszy — po otwarciu trzeba było zjeżdżać na sam dół.

## Rozwiązanie

Jeden arkusz Google, cztery zakładki (jedna na dostawcę), plus skrypt:

| Funkcja | Wyzwalacz | Efekt |
|---|---|---|
| Kolorowanie wiersza | `onEdit` | edytowany wiersz (lub wklejony zakres) dostaje kolor zgodny z parzystością |
| Skok do końca | `onOpen` | widok ustawia się na ostatnim wypełnionym wierszu |
| Menu „Arkusze dostawców" | `onOpen` | ręczne odświeżenie kolorów, formatowanie pojedynczego wiersza, czyszczenie tła |

Oba wyzwalacze to *simple triggers* — nie wymagają instalowania wyzwalaczy
projektowych ani dodatkowych uprawnień poza jednorazową zgodą przy pierwszym
uruchomieniu menu.

## Struktura arkusza

```
Wiersze 1-8   nagłówek (zamrożony, pogrubiony, wyśrodkowany)
Wiersz  9+    dane — naprzemiennie #f2f2f2 / #ffffff
```

Liczbę wierszy nagłówka zmienia stała `HEADER_ROWS`.

## Instalacja

1. Otwórz arkusz → **Rozszerzenia → Apps Script**.
2. Wklej zawartość [`supplier_autoformat.gs`](supplier_autoformat.gs), zapisz.
3. W sekcji `KONFIGURACJA` uzupełnij `TRACKED_TABS` — nazwy i GID-y zakładek.
   GID odczytasz z URL-a po kliknięciu zakładki: `.../edit#gid=123456789`.
4. Uruchom raz funkcję `onOpen` z edytora i zaakceptuj uprawnienia.
5. Odśwież arkusz — w pasku pojawi się menu **Arkusze dostawców**.

Pełna procedura migracji z `.ods`: [`docs/MIGRATION.md`](docs/MIGRATION.md).
Instrukcja dla użytkowników: [`docs/QUICK_REFERENCE.md`](docs/QUICK_REFERENCE.md).

## Uwagi implementacyjne

**`try/catch` w `onEdit`.** Backend Apps Scriptu potrafi sporadycznie zwrócić
błąd `INTERNAL` przy zapisie formatowania. Bez przechwycenia wyjątku Google
wysyła właścicielowi arkusza maila o niepowodzeniu wykonania — mimo że kod jest
poprawny, a kolejna edycja przechodzi bez problemu. Wyjątek trafia do
`console.warn`, użytkownik nic nie widzi.

**`setBackgrounds()` zamiast pętli.** Odświeżanie kolorów przy kilkuset
wierszach wykonane pętlą `setBackground()` przekracza limit czasu wykonania.
Wersja hurtowa buduje dwuwymiarową tablicę kolorów i wysyła ją jednym
wywołaniem API.

**Obsługa wklejania.** `onEdit` sprawdza `getNumRows()` — wklejenie 30 wierszy
naraz koloruje wszystkie, a nie tylko pierwszy.

**Skok do ostatniego wiersza.** Domyślnie działa tylko na aktywnej zakładce
(`SCROLL_ACTIVE_TAB_ONLY = true`). Ustawianie kursora we wszystkich zakładkach
naraz wymaga przełączania aktywnego arkusza, co przy otwarciu pliku widocznie
migocze.

## Ograniczenia

- Kolorowanie opiera się na pozycji wiersza, nie na jego zawartości — wstawienie
  wiersza w środku przesuwa wzór; naprawia to menu → *Odśwież kolory*.
- Simple triggers nie działają przy edycjach wykonanych przez API lub inny
  skrypt; wtedy potrzebny jest wyzwalacz instalowalny.
- Rozwiązanie zakłada dostęp do internetu — brak trybu offline dla wprowadzania
  danych zespołowych.

## Licencja

MIT

---

**EN:** Google Apps Script that keeps long supplier-order spreadsheets readable:
alternating row colours applied on edit, and the view jumping to the last filled
row on open. Built after migrating four LibreOffice `.ods` files into a single
multi-tab Google Sheet for a small manufacturing company.
