# Migracja z LibreOffice (.ods) do Google Sheets

Procedura przeniesienia arkuszy zamówień dostawców do jednego pliku Google
z zakładkami. Czas: ok. 45 minut dla czterech arkuszy.

## Założenie architektoniczne

Pierwotny plan zakładał cztery osobne pliki Google Sheets. Ostatecznie
zdecydowano o **jednym pliku z czterema zakładkami**:

- jeden skrypt zamiast czterech kopii do utrzymania,
- jeden zestaw uprawnień do zarządzania,
- łatwiejsze zestawienia międzydostawcze (formuły w obrębie pliku),
- użytkownik ma jeden link w zakładkach przeglądarki.

Koszt: wszystkie zakładki dzielą uprawnienia — nie da się dać komuś dostępu do
jednego dostawcy bez pozostałych. Przy takiej potrzebie wróć do osobnych plików
lub zbuduj widok przez `IMPORTRANGE`.

## Krok 1 — konwersja plików

Dla każdego pliku `.ods`:

1. Google Drive → **Nowy → Prześlij plik**.
2. Kliknij prawym na przesłany plik → **Otwórz za pomocą → Arkusze Google**.
3. **Plik → Zapisz jako Arkusze Google**.

Powstają cztery tymczasowe arkusze Google.

## Krok 2 — scalenie w jeden plik

1. Utwórz nowy arkusz, nazwij np. `Zamówienia — dostawcy`.
2. W każdym tymczasowym arkuszu: prawym na zakładkę → **Kopiuj do → Istniejący
   arkusz kalkulacyjny** → wybierz plik docelowy.
3. Zmień nazwy skopiowanych zakładek na nazwy dostawców.
4. Usuń domyślną pustą zakładkę `Arkusz1`.
5. Tymczasowe arkusze przenieś do kosza, pliki `.ods` zarchiwizuj jako backup.

## Krok 3 — formatowanie nagłówków

W każdej zakładce:

1. Zaznacz wiersze 1-8 → **pogrubienie**, **Format → Wyrównaj → Do środka**,
   tło `#cccccc`.
2. Kliknij wiersz 9 → **Widok → Zablokuj → Do wiersza 8**.

## Krok 4 — instalacja skryptu

1. **Rozszerzenia → Apps Script**, wklej `supplier_autoformat.gs`, zapisz.
2. Odczytaj GID każdej zakładki: kliknij ją i skopiuj z URL-a fragment
   `#gid=...`.
3. Uzupełnij `TRACKED_TABS` w sekcji `KONFIGURACJA`.
4. Uruchom `onOpen` z edytora → **Sprawdź uprawnienia** → wybierz konto →
   **Zaawansowane → Przejdź do projektu** → **Zezwól**.
5. Odśwież arkusz — menu **Arkusze dostawców** powinno się pojawić.

## Krok 5 — pierwsze kolorowanie

Menu **Arkusze dostawców → Odśwież kolory (wszystkie zakładki)**.

## Krok 6 — uprawnienia

**Udostępnij** → dodaj adresy e-mail:

- *Edytujący* — osoby wprowadzające zamówienia,
- *Przeglądający* — reszta,
- właścicielem pozostaje konto działu IT.

Nie używaj opcji „każdy z linkiem może edytować" — dane kontrahentów podlegają
RODO, a link bez ograniczeń wyklucza rozliczalność dostępu.

## Lista kontrolna po migracji

- [ ] Wszystkie zakładki w jednym pliku, poprawnie nazwane
- [ ] Nagłówki 1-8 zamrożone, pogrubione, wyśrodkowane
- [ ] Dane zaczynają się od wiersza 9
- [ ] Naprzemienne kolory widoczne we wszystkich zakładkach
- [ ] Menu **Arkusze dostawców** działa
- [ ] Po ponownym otwarciu pliku widok skacze na ostatni wiersz
- [ ] Test: wpis w nowym wierszu koloruje się automatycznie
- [ ] Test: wklejenie kilku wierszy koloruje cały zakres
- [ ] Uprawnienia nadane imiennie, właściciel = konto IT
- [ ] Pliki `.ods` zarchiwizowane na NAS

## Rozwiązywanie problemów

**Menu się nie pojawia** — skrypt nie został zapisany albo `onOpen` nie
przeszło autoryzacji. Uruchom `onOpen` ręcznie z edytora Apps Script.

**Kolory rozjechane po wstawieniu wiersza** — menu → *Odśwież kolory*.
Kolorowanie zależy od pozycji wiersza, więc wstawka w środku przesuwa wzór.

**Przekroczono czas wykonania skryptu** — dotyczy arkuszy powyżej ok. 2000
wierszy. Zarchiwizuj zamknięte zamówienia do osobnej zakładki.

**Mail „Błąd wykonania skryptu — INTERNAL"** — przejściowa awaria po stronie
Google. Aktualna wersja `onEdit` przechwytuje ten wyjątek i nie generuje
powiadomień. Jeśli mail nadal przychodzi, w arkuszu została stara wersja kodu.

**Widok nie skacze na koniec** — sprawdź GID-y w `TRACKED_TABS`; po skopiowaniu
zakładki do innego pliku GID się zmienia.

## Kopie zapasowe

Google trzyma historię wersji, ale nie zastępuje ona backupu poza platformą.
Zalecane: cykliczny eksport pliku do `.xlsx` na NAS (Google Takeout lub
`rclone` w cronie).
