# Release and publishing

The app is a static site served by GitHub Pages at https://rmcveyhsawaknow.github.io/adaptive-educator/.

## How a release happens

1. Feature pull requests merge into `develop`. CI runs the type check, tests and build on each one.
2. Take a release branch from `develop`, so that later merges do not change what is being tested. On it, set each course that `npm run check:reviews` lists as `reviewed` to `published`, and run `npm run content:lint` and, after a build, `npm run check:hosts`. Both look only at published courses, so they can find something new here. A course that the lint stops goes back to `draft`.
3. Open a pull request from the release branch to `main`. CI runs again. The owner merges it. Then merge `main` back into `develop`.
4. Merging into `main` starts **Test and release GitHub Pages**. It tests and builds, replaces the generated `gh-pages` branch with the build, asks GitHub for a Pages build and then checks that the public `revision.txt` matches the released commit.

Pull requests and `develop` never publish.

## One-time setup by the owner

After the first run has created the `gh-pages` branch: Settings, Pages, Deploy from a branch, `gh-pages`, `/ (root)`. Then run the workflow again from the Actions tab. Until Pages is enabled the workflow publishes the branch and prints a warning instead of failing.

## After the first release

GitHub reads issue forms only from `main`, so they appear with the first release. Then:

1. Open [the form chooser](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/new/choose) and check every form, above all the request for a course or study field (#541) and the contributor form (#706).
2. Remove the note that the form is not open yet from `docs/wiki/Request-a-course-or-study-field.md` and `docs/wiki/Contribute.md`.
3. Run **Publish the wiki** and **Update the community board** once by hand from the Actions tab, and check the next day that their daily runs have started.

## Retry or undo

- To retry, run the workflow manually on `main`.
- To undo a release, revert the change through a pull request. Do not edit `gh-pages` by hand, because the next release replaces it.
