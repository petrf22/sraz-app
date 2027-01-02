---
description: Vydat novou verzi Srazu — zvýšit verzi v backendu i frontendu, PR, počkat na CI a otagovat
argument-hint: [X.Y.Z|major|minor|patch]
arguments: [bump]
---

## Aktuální stav

Verze backendu: !`grep "^version" sraz-be/build.gradle`

Verze frontendu: !`grep -m1 '"version"' sraz-fe/package.json`

Poslední tagy: !`git tag --list "v*" --sort=-v:refname --format="%(refname:short)"`

Větev a čistota stromu: !`git status -sb`

## Postup

Příkazy používají `X.Y.Z` jako zástupný text za spočítanou verzi (krok 2). Příkaz nic nenasazuje.
Spouštěj je z kořene repozitáře.

1. **Předpoklady.** `git fetch origin main --tags`. Větev musí být `main`, `git status --short`
   prázdný a `HEAD` shodný s `origin/main`. Jinak se zastav a vypiš, co brání.

2. **Zjisti cílovou verzi.** Argument `$bump`:
   - tvar `X.Y.Z` → použij přímo,
   - `major`/`minor`/`patch` → SemVer bump z aktuální verze,
   - prázdné → `patch`.

   Když se verze backendu a frontendu liší nebo tag `vX.Y.Z` už existuje, zastav se a zeptej se.

3. **Zapiš verzi:**
   ```bash
   sed -i "s/^version = '.*'/version = 'X.Y.Z'/" sraz-be/build.gradle
   npm --prefix sraz-fe version X.Y.Z --no-git-tag-version --allow-same-version
   ```
   Z `package.json` ji čte patička webu, z `build.gradle` `/actuator/info` a `ops/deploy.sh`.

4. **Zkontroluj `git diff`.** Změněné smí být jen `sraz-be/build.gradle`, `sraz-fe/package.json`
   a `sraz-fe/package-lock.json`, a to jen řádky s verzí. Cokoli navíc je podezřelé – zastav se.

5. **Commit na krátkodobé větvi a PR:**
   ```bash
   git checkout -b release/X.Y.Z
   git add sraz-be/build.gradle sraz-fe/package.json sraz-fe/package-lock.json
   git commit -m 'Vydání X.Y.Z'
   git push -u origin release/X.Y.Z
   gh pr create --title 'Vydání X.Y.Z' --body '<stručně, co je nového od minulého tagu>'
   ```

6. **Počkej na CI** jedním příkazem na pozadí (`run_in_background: true`), ne opakovaným
   dotazováním: `gh pr checks <číslo> --watch --fail-fast --interval 60`. Hned po založení PR
   může hlásit „no checks reported" – pak ho po chvíli spusť znovu. Backend i Frontend musí být
   zelené, jinak se zastav.

7. **Zastavení – potvrzení mergnutí.** Před `gh pr merge` se vždy zeptej uživatele.

8. **Tag až na commitu, který přistál na `main`:**
   ```bash
   git fetch origin main
   git log -3 --format='%H %s' origin/main       # ověř, že obsahuje vydání X.Y.Z
   git show origin/main:sraz-be/build.gradle | grep '^version'
   git tag -a vX.Y.Z origin/main -m 'Verze X.Y.Z'
   git push origin vX.Y.Z
   ```
   Když mezitím na `main` přibylo něco dalšího, otaguj přímo commit, kterým přistálo vydání.

9. **Dorovnej lokální `main` a ukliď větev:**
   ```bash
   git checkout main
   git merge --ff-only origin/main
   git branch -D release/X.Y.Z   # na originu ji po mergi maže GitHub
   ```
   `-D` spusť až po ověření v kroku 8, že je vydání na `origin/main`.

10. **Shrnutí:** verze, odkaz na PR, tag a připomínka, že nasazení je samostatný krok na serveru:
    `./ops/deploy.sh X.Y.Z` (viz `docs/nasazeni.md`).
