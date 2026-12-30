# Release and publishing

The app is a static site served by GitHub Pages at https://rmcveyhsawaknow.github.io/adaptive-educator/.

## How a release happens

1. Feature pull requests merge into `develop`. CI runs the type check, tests and build on each one.
2. On a feature branch, set each course that `npm run check:reviews` lists as `reviewed` to `published`. Then run `npm run content:lint` and, after a build, `npm run check:hosts`. Both look only at published courses, so they can find something new here. A course that the lint stops goes back to `draft`. Merge the branch into `develop`.
3. Open a pull request from `develop` to `main`. CI runs again, and once more after each merge into `develop`. The same runs build the [preview](#test-a-release-before-it-goes-live). The owner tests it and merges the pull request when every check is green.
4. Merging into `main` starts **Test and release GitHub Pages**. It tests and builds, replaces the generated `gh-pages` branch with the build, asks GitHub for a Pages build and then checks that the public `revision.txt` matches the released commit.
5. **Update the community board** then closes the issues of the courses that are now public, so the board shows them as Done.

Only `main` changes the live site.

## Test a release before it goes live

While a release pull request is open, the next release is at https://rmcveyhsawaknow.github.io/adaptive-educator/preview/. It works on a computer and on a phone, and nothing has to be installed.

1. Open the release pull request on GitHub and look at the check **Release preview** near the bottom. Green means that the preview shows the newest commit. While it is running, the preview is still the one before.
2. Open the preview. The bar at the top says that it is a preview and names the commit, the same as the newest one in the pull request. If it names an older one, wait ten minutes and reload, because browsers keep a page that long.
3. Try what the pull request lists as new. Your progress on the live site is not touched. To test with it, save a progress file on the live site under Settings, My data, and open the file in the preview.
4. If something is wrong, do not merge. Use **Report a problem** in the preview, which says that it was found there. The repair goes into `develop`, and the preview follows by itself.
5. If all is well, merge the pull request. The live site follows in about ten minutes, and the preview goes away until the next release pull request.

The preview is public like the live site, but search engines are asked to leave it out. It differs from the release in three ways: the bar at the top, progress of its own, and no offline use. For offline use, run `npm run build && npm run preview` on a computer.

`.github/workflows/preview.yml` builds it with `npm run build:preview`, and `scripts/publish-preview.ts` puts it in the folder `preview/` of `gh-pages` without changing any file of the live site. It stops when both together come near the 1 GB that GitHub Pages allows.

## One-time setup by the owner

After the first run has created the `gh-pages` branch: Settings, Pages, Deploy from a branch, `gh-pages`, `/ (root)`. Then run the workflow again from the Actions tab. Until Pages is on, the workflow publishes the branch and then either prints a warning or waits ten minutes for the public site and fails. Both are harmless.

## After the first release

GitHub reads issue forms only from `main`, so they appear with the first release. Then:

1. Open [the form chooser](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/new/choose) and check every form, above all the request for a course or study field (#541) and the contributor form (#706).
2. Run **Publish the wiki** and **Update the community board** once by hand from the Actions tab, and check the next day that their daily runs have started.

## Retry or undo

- To retry, run the workflow manually on `main`.
- To undo a release, revert the change through a pull request. Do not edit `gh-pages` by hand, because the next release replaces it.
