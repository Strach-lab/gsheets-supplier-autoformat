/**
 * Supplier Sheets Auto-Formatter
 * ------------------------------
 * Google Apps Script dla arkusza zamówień u dostawców płyt meblowych.
 *
 * Architektura: JEDEN plik Google Sheets, kilka zakładek (po jednej na dostawcę).
 *
 * Funkcje:
 *  - naprzemienne kolorowanie wierszy danych przy każdej edycji (onEdit),
 *  - przewijanie do ostatniego wypełnionego wiersza przy otwarciu pliku (onOpen),
 *  - polskie menu z narzędziami ręcznymi.
 *
 * Wymagania: brak. Simple triggers (onOpen/onEdit) działają bez instalacji
 * dodatkowych wyzwalaczy i bez osobnej autoryzacji poza pierwszym uruchomieniem menu.
 *
 * Licencja: MIT
 */

// ============================================================================
// KONFIGURACJA
// ============================================================================

/** Liczba wierszy nagłówka (zamrożonych). Dane zaczynają się od HEADER_ROWS + 1. */
const HEADER_ROWS = 8;

/** Kolory naprzemiennych wierszy danych. */
const COLOR_EVEN = '#f2f2f2'; // jasnoszary
const COLOR_ODD  = '#ffffff'; // biały

/**
 * Zakładki, w których po otwarciu pliku widok ma skoczyć do ostatniego wiersza.
 * GID znajdziesz w URL-u po kliknięciu zakładki: .../edit#gid=XXXXXXXXX
 *
 * Ustaw wartości na własne GID-y przed użyciem.
 */
const TRACKED_TABS = [
  { name: 'DOSTAWCA_1', gid: 000000001 },
  { name: 'DOSTAWCA_2', gid: 000000002 },
  { name: 'DOSTAWCA_3', gid: 000000003 },
  { name: 'DOSTAWCA_4', gid: 000000004 }
];

/**
 * Jeśli true, przy otwarciu skacze do ostatniego wiersza tylko w aktywnej
 * zakładce. Jeśli false — ustawia pozycję w każdej zakładce z TRACKED_TABS
 * (wolniejsze, ale kursor jest gotowy po przełączeniu karty).
 */
const SCROLL_ACTIVE_TAB_ONLY = true;

// ============================================================================
// SIMPLE TRIGGERS
// ============================================================================

/**
 * Uruchamiane automatycznie przy edycji dowolnej komórki.
 * Try/catch celowo wycisza błędy — przejściowe awarie backendu Google
 * (np. "INTERNAL") potrafią wysyłać właścicielowi maile o niepowodzeniu
 * skryptu, mimo że nic nie jest zepsute po stronie kodu.
 */
function onEdit(e) {
  try {
    if (!e || !e.range) return;

    const sheet = e.range.getSheet();
    const row = e.range.getRow();

    if (row <= HEADER_ROWS) return;

    // Edycja wielu wierszy naraz (wklejanie) — pokoloruj cały zakres.
    const numRows = e.range.getNumRows();
    for (let i = 0; i < numRows; i++) {
      applyRowColor(sheet, row + i);
    }
  } catch (err) {
    console.warn('onEdit: ' + err);
  }
}

/**
 * Uruchamiane przy otwarciu pliku: buduje menu i ustawia widok
 * na ostatnim wypełnionym wierszu.
 */
function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Arkusze dostawców')
    .addItem('Skocz do ostatniego wiersza', 'jumpToLastRow')
    .addSeparator()
    .addItem('Odśwież kolory (ta zakładka)', 'resetColorsActiveSheet')
    .addItem('Odśwież kolory (wszystkie zakładki)', 'resetColorsAllSheets')
    .addItem('Sformatuj bieżący wiersz', 'formatCurrentRow')
    .addSeparator()
    .addItem('Wyczyść kolory (ta zakładka)', 'clearColorsActiveSheet')
    .addItem('O skrypcie', 'showAbout')
    .addToUi();

  scrollToLastRowOnOpen();
}

// ============================================================================
// PRZEWIJANIE DO OSTATNIEGO WIERSZA
// ============================================================================

function scrollToLastRowOnOpen() {
  try {
    const ss = SpreadsheetApp.getActiveSpreadsheet();

    if (SCROLL_ACTIVE_TAB_ONLY) {
      setCursorAtLastRow(ss.getActiveSheet());
      return;
    }

    const active = ss.getActiveSheet();
    TRACKED_TABS.forEach(function (tab) {
      const sheet = getSheetByGid(ss, tab.gid);
      if (sheet) setCursorAtLastRow(sheet);
    });
    ss.setActiveSheet(active); // wróć na zakładkę, którą użytkownik miał otwartą
  } catch (err) {
    console.warn('scrollToLastRowOnOpen: ' + err);
  }
}

/** Ręczny odpowiednik — z menu, gdy trigger nie zadziałał. */
function jumpToLastRow() {
  setCursorAtLastRow(SpreadsheetApp.getActiveSheet());
}

function setCursorAtLastRow(sheet) {
  if (!sheet) return;
  const lastRow = Math.max(sheet.getLastRow(), HEADER_ROWS + 1);
  sheet.setActiveSelection(sheet.getRange(lastRow, 1));
}

function getSheetByGid(spreadsheet, gid) {
  const sheets = spreadsheet.getSheets();
  for (let i = 0; i < sheets.length; i++) {
    if (sheets[i].getSheetId() === gid) return sheets[i];
  }
  return null;
}

// ============================================================================
// KOLOROWANIE
// ============================================================================

function applyRowColor(sheet, row) {
  const lastCol = sheet.getLastColumn();
  if (lastCol === 0 || row <= HEADER_ROWS) return;

  const isEven = (row - HEADER_ROWS - 1) % 2 === 0;
  sheet.getRange(row, 1, 1, lastCol)
       .setBackground(isEven ? COLOR_EVEN : COLOR_ODD);
}

/**
 * Kolorowanie hurtowe jednym wywołaniem API — dużo szybsze niż
 * setBackground() w pętli przy setkach wierszy.
 */
function resetColors(sheet) {
  const lastCol = sheet.getLastColumn();
  if (lastCol === 0) return 0;

  const lastRow = Math.max(sheet.getLastRow(), HEADER_ROWS + 50);
  const numRows = lastRow - HEADER_ROWS;
  if (numRows <= 0) return 0;

  const colors = [];
  for (let i = 0; i < numRows; i++) {
    const color = (i % 2 === 0) ? COLOR_EVEN : COLOR_ODD;
    colors.push(new Array(lastCol).fill(color));
  }

  sheet.getRange(HEADER_ROWS + 1, 1, numRows, lastCol).setBackgrounds(colors);
  return numRows;
}

function resetColorsActiveSheet() {
  const sheet = SpreadsheetApp.getActiveSheet();
  const rows = resetColors(sheet);
  toast(rows > 0
    ? 'Pokolorowano ' + rows + ' wierszy w zakładce "' + sheet.getName() + '"'
    : 'Brak danych do sformatowania');
}

function resetColorsAllSheets() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let count = 0;
  ss.getSheets().forEach(function (sheet) {
    if (resetColors(sheet) > 0) count++;
  });
  toast('Sformatowano zakładek: ' + count);
}

function formatCurrentRow() {
  const sheet = SpreadsheetApp.getActiveSheet();
  const row = sheet.getActiveCell().getRow();

  if (row <= HEADER_ROWS) {
    SpreadsheetApp.getUi().alert(
      'Nie można formatować nagłówka — zaznacz wiersz ' + (HEADER_ROWS + 1) + ' lub niższy.'
    );
    return;
  }

  applyRowColor(sheet, row);
  toast('Sformatowano wiersz ' + row);
}

function clearColorsActiveSheet() {
  const ui = SpreadsheetApp.getUi();
  const answer = ui.alert(
    'Wyczyścić kolory?',
    'Usunie tła wszystkich wierszy danych w tej zakładce.',
    ui.ButtonSet.YES_NO
  );
  if (answer !== ui.Button.YES) return;

  const sheet = SpreadsheetApp.getActiveSheet();
  const lastRow = sheet.getLastRow();
  const lastCol = sheet.getLastColumn();

  if (lastCol === 0 || lastRow <= HEADER_ROWS) {
    ui.alert('Brak wierszy danych.');
    return;
  }

  sheet.getRange(HEADER_ROWS + 1, 1, lastRow - HEADER_ROWS, lastCol)
       .setBackground(null);
  toast('Kolory wyczyszczone');
}

// ============================================================================
// POMOCNICZE
// ============================================================================

function toast(message) {
  SpreadsheetApp.getActiveSpreadsheet().toast(message, 'Arkusze dostawców', 3);
}

function showAbout() {
  SpreadsheetApp.getUi().alert(
    'Supplier Sheets Auto-Formatter',
    'Automatyczne kolorowanie wierszy oraz skok do ostatniego wiersza ' +
    'przy otwarciu pliku.\n\n' +
    'Nagłówek: wiersze 1-' + HEADER_ROWS + '\n' +
    'Dane: od wiersza ' + (HEADER_ROWS + 1) + '\n\n' +
    'Konfiguracja: sekcja KONFIGURACJA na górze skryptu.',
    SpreadsheetApp.getUi().ButtonSet.OK
  );
}
