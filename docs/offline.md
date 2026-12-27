# Offline use

After one visit the app opens without a connection. Courses the learner saves under Settings, Use it offline, work too. It was built for issue #68.

## What is kept on the device

| Files | When |
| --- | --- |
| The app: pages, scripts, styles, fonts, icons, the course list, subjects and skills | In the background on the first visit, about 1.5 MB before compression |
| Models and museum wings | Once seen, and with the first saved course |
| A course, with its pictures and sound | Once seen, file by file, or all of it when the learner saves it |

These files are in the browser's cache storage. Learner data is somewhere else, in IndexedDB, and nothing described here reads or changes it.

`scripts/offline.ts` runs at the end of a build. It writes `offline.json`, a list of every file with its hash, and bundles `src/offline/worker.ts` as `sw.js`. A new file in the build is included by itself. Courses go by the name of their folder, and models by `assets/models/`.

## Updates

1. A new release changes `sw.js`. The browser sees that when the app opens, and downloads the changed files beside the old ones.
2. The learner keeps using the old version until they press Update now, or close every tab. The files of two versions never mix, because the address of each kept file has its hash.
3. After the change, files of the old version are removed. Saved courses were downloaded again in step 1 where they had changed.

A file is kept only if its hash is the one in the list. When a visit falls in the middle of a release, the update does not start, and the browser tries again later.

Other tabs are not reloaded, because someone may be in the middle of a question. They say that the app was updated.

## Trying it

The development server has no service worker. Use a build. `DRAFTS=1` puts draft courses in it:

```sh
DRAFTS=1 npm run build && npm run preview
```

`browser/offline.spec.ts` stops the server and plays a saved lesson, and publishes a second version. The other browser tests block the service worker.

## Limits

- Browsers may clear these files when the device runs low on space. Saving a course asks the browser not to, and it can refuse. Safari also clears sites that were not opened for about a week, unless the app is on the home screen. That includes progress, so a progress file is the safe copy.
- It needs https or localhost. On plain http, such as some school servers, the app works with a connection only.
- Several apps can share one address, as they do on GitHub Pages. The cache is named after the app's folder, and other caches are left alone.
