# Zaawansowane struktury danych – analiza efektywności operacji

Projekt realizowany w ramach przedmiotu **Projekt informatyczny: Zaawansowane zagadnienia algorytmiki i programowania (L1)**.

## Opis projektu

Celem projektu jest implementacja oraz analiza efektywności wybranych struktur danych w języku TypeScript:

- AVL Tree – samobalansujące binarne drzewo wyszukiwania.
- Splay Tree – samodostosowujące się binarne drzewo wyszukiwania.
- Hash Table – tablica mieszająca wykorzystująca metodę łańcuchową do obsługi kolizji.

Projekt obejmuje:

- Operacje wstawiania, wyszukiwania i usuwania elementów.
- Automatyczne testy poprawności implementacji i przypadków brzegowych.
- Generowanie powtarzalnych danych testowych.
- Wstępne i rozszerzone pomiary czasu wykonania operacji.
- Analizę wpływu rozmiaru i kolejności danych wejściowych na wydajność struktur.
- Analizę różnych scenariuszy wyszukiwania nieskutecznego.
- Pomiary zużycia pamięci.
- Analizę statystyczną wyników pomiarów.
- Eksport wyników do plików JSON i CSV.
- Interaktywną wizualizację działania drzew AVL i Splay Tree.
- Analizę wpływu lokalności odwołań na wydajność drzew AVL i Splay Tree.
- Analizę kosztów reorganizacji struktur danych na podstawie liczby rotacji, kolizji, operacji rehashowania oraz odwiedzin węzłów łańcuchów.

## Wymagania

- Node.js (wersja wykorzystana podczas pomiarów: 20.19.4)
- npm

## Instalacja

Po pobraniu repozytorium należy otworzyć terminal w katalogu głównym projektu i zainstalować zależności:

```bash
npm ci
```

## Uruchamianie testów

Aby uruchomić wszystkie testy automatyczne:

```bash
npm test
```

Aby uruchomić testy w trybie obserwacji zmian:

```bash
npm run test:watch
```

Aby sprawdzić poprawność typów TypeScript:

```bash
npm run typecheck
```

Aby skompilować projekt:

```bash
npm run build
```

Na zakończenie czwartego etapu projektu wszystkie 506 testów automatycznych, znajdujących się w 27 plikach testowych, zakończyło się pomyślnie.

## Wstępne pomiary wydajności

Aby uruchomić pomiary:

```bash
npm run benchmark:preliminary
```

Pomiary obejmują drzewa AVL i Splay Tree oraz cztery rodzaje operacji: wstawianie, wyszukiwanie skuteczne, wyszukiwanie nieskuteczne i usuwanie.

Wykorzystywane są zbiory zawierające 1000 i 10 000 elementów, losowa kolejność danych, 10 powtórzeń pomiarowych oraz jedna próba rozgrzewająca.

Wyniki prezentowane są w milisekundach jako mediany czasów wykonania całych sekwencji operacji.

Moduł pomiarów wstępnych zachowano w celu umożliwienia ponownego przeprowadzenia eksperymentów według metodyki przyjętej w drugim etapie projektu. Ze względu na późniejszą modyfikację implementacji Splay Tree ponownie uzyskane wyniki mogą różnić się od wyników przedstawionych w drugim raporcie.

## Rozszerzone pomiary wydajności

Aby uruchomić rozszerzone pomiary czasu wykonania operacji:

```bash
npm run benchmark:extended
```

Eksperymenty obejmują wszystkie trzy zaimplementowane struktury danych: AVL Tree, Splay Tree oraz Hash Table.

### Parametry eksperymentów

| Parametr                               | Wartość                                                |
| -------------------------------------- | ------------------------------------------------------ |
| Rozmiary zbiorów danych                | 1000, 10 000, 50 000, 100 000                          |
| Kolejność danych                       | Losowa, uporządkowana rosnąco, częściowo uporządkowana |
| Rozkład kluczy                         | `sparseRandom`                                         |
| Scenariusz wyszukiwania nieskutecznego | `mixed`                                                |
| Ziarno generatora pseudolosowego       | 2026                                                   |
| Liczba powtórzeń pomiarowych           | 10                                                     |
| Liczba prób rozgrzewających            | 1                                                      |
| Jednostka pomiaru                      | ms                                                     |

Klucze generowane są w sposób deterministyczny z wykorzystaniem generatora pseudolosowego Mulberry32. Rozkład `sparseRandom` obejmuje unikalne klucze całkowite z zakresu od 1 do 10n, gdzie n oznacza rozmiar zbioru danych.

Dane częściowo uporządkowane tworzone są przez podział uporządkowanego zbioru na bloki po 100 elementów i losową zmianę kolejności bloków.

Dla każdej konfiguracji mierzone są czasy wykonania czterech rodzajów operacji:

- Wstawianie (`insert`).
- Wyszukiwanie skuteczne (`search`).
- Wyszukiwanie nieskuteczne (`search`).
- Usuwanie (`delete`).

Łącznie eksperyment obejmuje 36 konfiguracji pomiarowych.

## Scenariusze wyszukiwania nieskutecznego

Aby uruchomić dodatkowe eksperymenty dotyczące wyszukiwania nieskutecznego:

```bash
npm run benchmark:search-scenarios
```

Badanie obejmuje cztery scenariusze generowania kluczy nieobecnych w strukturze:

- `belowMin` – klucze mniejsze od najmniejszego istniejącego klucza.
- `withinRange` – klucze nieobecne w strukturze, znajdujące się pomiędzy najmniejszym a największym istniejącym kluczem.
- `aboveMax` – klucze większe od największego istniejącego klucza.
- `mixed` – połączenie trzech powyższych scenariuszy w zbliżonych proporcjach.

Eksperymenty przeprowadzane są dla wszystkich trzech struktur danych, czterech rozmiarów zbiorów oraz losowej kolejności wstawiania kluczy.

Łącznie badanie obejmuje 48 konfiguracji pomiarowych.

## Pomiary zużycia pamięci

Aby uruchomić pomiary zużycia pamięci:

```bash
npm run benchmark:memory
```

Pomiary wykonywane są z wykorzystaniem `process.memoryUsage().heapUsed` oraz mechanizmu jawnego wywoływania garbage collectora, dostępnego dzięki opcji `--expose-gc`.

Każde powtórzenie pomiarowe wykonywane jest w odrębnym procesie Node.js, co ogranicza wpływ wcześniejszych pomiarów na uzyskiwane wyniki.

W celu ograniczenia wpływu narzutu środowiska wykonawczego na pomiary mniejszych struktur tworzonych jest wiele niezależnych instancji zawierających identyczne dane.

Liczba instancji zależy od rozmiaru zbioru:

| Rozmiar zbioru | Liczba instancji | Łączna liczba elementów |
| -------------: | ---------------: | ----------------------: |
|           1000 |              100 |                 100 000 |
|         10 000 |               10 |                 100 000 |
|         50 000 |                2 |                 100 000 |
|        100 000 |                1 |                 100 000 |

Wynik pojedynczego pomiaru obliczany jest jako różnica wykorzystania pamięci sterty przed utworzeniem struktur i po ich utworzeniu, podzielona przez liczbę instancji.

Wyniki wyrażane są w bajtach i stanowią oszacowanie zużycia pamięci przez pojedynczą wypełnioną strukturę danych, a nie dokładny pomiar rozmiaru jej obiektów.

Łącznie eksperyment obejmuje 36 konfiguracji pomiarowych.

## Eksperyment lokalności odwołań

Aby uruchomić eksperyment:

```bash
npm run benchmark:locality
```

Celem eksperymentu jest analiza wpływu wielokrotnego wyszukiwania tych samych kluczy na wydajność drzew AVL i Splay Tree.

| Parametr                     | Wartość                 |
| ---------------------------- | ----------------------- |
| Rozmiary zbiorów danych      | 10 000, 50 000, 100 000 |
| Kolejność wstawiania         | Losowa                  |
| Rozkład kluczy               | `sparseRandom`          |
| Liczba wyszukiwań w rundzie  | 1000                    |
| Liczba rund                  | 10                      |
| Liczba powtórzeń pomiarowych | 10                      |
| Liczba prób rozgrzewających  | 1                       |
| Ziarno generatora            | 2026                    |
| Jednostka pomiaru            | ms                      |

Porównywane są dwa scenariusze: wielokrotne wyszukiwanie tej samej grupy kluczy oraz wyszukiwanie różnych grup kluczy w kolejnych rundach.

Eksperyment obejmuje 6 konfiguracji struktur i rozmiarów danych, a dla każdej z nich wykonywane są oba scenariusze wyszukiwania.

## Pomiary metryk strukturalnych

Aby uruchomić eksperyment:

```bash
npm run benchmark:metrics
```

Celem eksperymentu jest analiza kosztów utrzymywania i reorganizacji badanych struktur danych.

Rejestrowane są następujące metryki:

- `rotations` – liczba pojedynczych rotacji w drzewach AVL i Splay Tree.
- `collisions` – liczba wstawień nowych kluczy do niepustych kubełków tablicy mieszającej.
- `rehashes` – liczba operacji rehashowania.
- `rehashedNodes` – łączna liczba elementów przenoszonych podczas rehashowania.
- `chainVisits` – liczba odwiedzin węzłów łańcuchów tablicy mieszającej podczas wyszukiwania kluczy w ramach badanych operacji.

Pomiary wykonywane są dla tych samych rozmiarów zbiorów, kolejności danych, rozkładu kluczy oraz ziarna generatora, które wykorzystano w rozszerzonych pomiarach wydajności.

Do zbierania metryk wykorzystano odrębne klasy rozszerzające podstawowe implementacje struktur danych. Liczniki nie są wykorzystywane podczas pomiarów czasu wykonania operacji, dzięki czemu nie zwiększają narzutu tych pomiarów.

Eksperyment obejmuje 36 konfiguracji oraz 144 zestawy metryk odpowiadające czterem rodzajom badanych operacji.

## Analiza statystyczna

Dla serii pomiarów obliczane są następujące statystyki:

- Liczba pomiarów.
- Średnia arytmetyczna.
- Mediana.
- Odchylenie standardowe.
- Wartość minimalna i maksymalna.
- Pierwszy i trzeci kwartyl (Q1 i Q3).
- Rozstęp międzykwartylowy (IQR).

Próby rozgrzewające nie są uwzględniane w statystykach końcowych.

Podstawową miarą wykorzystywaną do porównywania wyników jest mediana, ze względu na jej mniejszą wrażliwość na wartości odstające.

## Wyniki eksperymentów

Wyniki rozszerzonych eksperymentów zapisywane są w katalogu `results/`.

```text
results/
├── extended/
│   ├── extended-results.json
│   ├── extended-runs.csv
│   └── extended-summary.csv
├── search-scenarios/
│   ├── extended-results.json
│   ├── extended-runs.csv
│   └── extended-summary.csv
├── memory/
│   ├── memory-results.json
│   ├── memory-runs.csv
│   └── memory-summary.csv
├── locality/
│   ├── locality-results.json
│   ├── locality-runs.csv
│   └── locality-summary.csv
└── metrics/
    ├── metrics-results.json
    └── metrics-summary.csv
```

Poszczególne rodzaje plików zawierają:

- `*-results.json` – kompletne wyniki eksperymentów wraz z konfiguracją, statystykami i wynikami poszczególnych powtórzeń.
- `*-runs.csv` – wyniki poszczególnych powtórzeń pomiarowych.
- `*-summary.csv` – zagregowane statystyki dla poszczególnych konfiguracji.

Pliki CSV umożliwiają dalszą analizę wyników oraz przygotowanie tabel i wykresów porównawczych.

Ponowne uruchomienie eksperymentu powoduje nadpisanie odpowiednich plików wynikowych.
W przypadku eksperymentu metryk strukturalnych pliki JSON i CSV zawierają konfiguracje eksperymentów oraz wartości liczników dla poszczególnych operacji. Metryki te mają charakter deterministyczny, dlatego nie wymagają oddzielnych plików z wynikami powtórzeń pomiarowych.

## Wizualizacja drzew

### Wizualizacja konsolowa

Aby uruchomić przykładowe operacje na drzewach w terminalu:

```bash
npm run visualize:trees
```

### Interaktywny wizualizator React

Aplikacja wizualizacyjna znajduje się w katalogu `visualizer`.

Aby ją uruchomić:

```bash
cd visualizer
npm ci
npm run dev
```

Następnie należy otworzyć w przeglądarce adres podany przez Vite w terminalu.

Wizualizator umożliwia:

- Wybór drzewa AVL lub Splay Tree.
- Wstawianie, wyszukiwanie i usuwanie kluczy.
- Uruchamianie przykładowych sekwencji operacji.
- Przeglądanie historii zmian struktury drzewa.
- Nawigację pomiędzy kolejnymi stanami za pomocą przycisków `Previous` i `Next`.

## Środowisko pomiarowe

Wstępne pomiary opisane w drugim raporcie przeprowadzono na komputerze MacBook Pro 15″ (2018), wyposażonym w:

- Procesor Intel Core i7 (6 rdzeni, 2,2 GHz).
- 16 GB pamięci RAM.
- System operacyjny macOS Sequoia 15.7.9.

Wykorzystano środowisko Node.js 20.19.4. Rozszerzone pomiary opisane w trzecim raporcie przeprowadzono na tym samym komputerze, w systemie macOS Sequoia 15.8.3, z wykorzystaniem Node.js 20.19.4 oraz npm 10.8.2.

Dodatkowe eksperymenty przeprowadzone w czwartym etapie projektu wykonano w tym samym środowisku co rozszerzone pomiary opisane w trzecim raporcie (macOS Sequoia 15.8.3, Node.js 20.19.4, npm 10.8.2).

## Etapy realizacji projektu

### Etap 1 – Podstawy teoretyczne i projekt eksperymentu

Analiza teoretyczna wybranych struktur danych, określenie ich złożoności obliczeniowej, sformułowanie pytań badawczych oraz opracowanie planu eksperymentów.

### Etap 2 – Implementacja podstawowa

Implementacja drzew AVL i Splay Tree, przygotowanie testów automatycznych, wizualizacja działania struktur oraz przeprowadzenie wstępnych pomiarów wydajności.

### Etap 3 – Rozszerzenie implementacji i eksperymentów

Implementacja tablicy mieszającej, rozszerzenie zestawu testów, dostosowanie implementacji Splay Tree do obsługi dużych zbiorów danych, przeprowadzenie rozszerzonych pomiarów czasu wykonania operacji i zużycia pamięci oraz przygotowanie wyników do dalszej analizy.

### Etap 4 – Analiza porównawcza i wnioski

Przeprowadzenie dodatkowych eksperymentów dotyczących lokalności odwołań oraz kosztów utrzymywania i reorganizacji struktur danych. Porównanie efektywności wszystkich badanych struktur, zestawienie wyników eksperymentalnych z analizą teoretyczną, udzielenie odpowiedzi na pytania badawcze oraz sformułowanie wniosków końcowych.
