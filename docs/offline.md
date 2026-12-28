# Offline use

After one visit the app opens without a connection. Courses the learner saves under Settings, Use it offline, work too. It was built for issue #68.

## What is kept on the device

| Files | When |
| --- | --- |
| The app: pages, scripts, styles, fonts, icons, the course list, subjects and skills | In the background on the first visit, about 1.5 MB before compression |
| Models of tools, museum wings, journeys and the facts about each state | Once seen, and with the first saved course |
| Study models, such as the petrol engine | Once seen. A saved course brings the light copy and the pictures for 2D mode of each model it shows. The detailed copies are kept only when they were opened |
| A course, with its pictures and sound | Once seen, file by file, or all of it when the learner saves it. Sound is kept only when the course is saved |

These files are in the browser's cache storage. Learner data is somewhere else, in IndexedDB, and nothing described here reads or changes it.

`scripts/offline.ts` runs at the end of a build. It writes `offline.json`, a list of every file with its hash, and bundles `src/offline/worker.ts` as `sw.js`. A new file in the build is included by itself. Courses go by the name of their folder, and models of tools by `assets/models/`. A study model belongs to each course whose files name it. When a saved course is removed, a model stays as long as another saved course shows it.

## Updates

1. A new release changes `sw.js`. The browser sees that when the app opens, and downloads the changed files beside the old ones.
2. The learner keeps using the old version until they press Update now, or close every tab. If they open a lesson that is not on the device and has changed on the site, the app asks them to update instead of mixing two versions.
3. Saved courses were downloaded again in step 1 where they had changed. If the connection dropped then, the update does not start, the old version stays complete, and the next try goes on from there. If the device is full, the update goes on, and the learner sees which course has missing files.
4. Files of the old version are removed when no other tab is open. Reloading the last tab does not remove them yet, opening the app again does.

A file is kept only if its hash is the one in the list. When a visit falls in the middle of a release, the update does not start, and the browser tries again later.

Other tabs are not reloaded, because someone may be in the middle of a question. They say that the app was updated. Until they are reloaded, they run the old scripts with the new course files.

If another app on the same address, or the browser, removes the kept files, the next visit with a connection brings back the app itself. Saved courses then have to be saved again.

## Portable edition

`npm run build:portable` makes `dist-portable/`, a folder that opens from a disk or USB drive by its `index.html`, without a server. The release puts it on the site as `adaptive-educator-portable.zip`, as long as it is under 95 MB, because GitHub refuses larger files, and Use it offline links to it when it is there.

A page opened from a disk may not load script modules or read other files. So this edition has one plain script, and `files.js` holds the content, pictures and models. Sound is played from the folder. Study models come with their light copy only, which has every part, view and step. It has no service worker and no updates: a new edition replaces the folder.

Progress is saved by the browser on that computer, not on the drive. A progress file carries it to another one. Browsers may show every page opened from a disk the same storage, so other pages on that computer could read it.

## Trying it

The development server has no service worker. Use a build. `DRAFTS=1` puts draft courses in it:

```sh
DRAFTS=1 npm run build && npm run preview
```

`browser/offline.spec.ts` stops the server and plays a saved lesson, and publishes a second version. `browser/portable.spec.ts` opens the portable edition from a folder. The other browser tests block the service worker.

## Limits

- Browsers may clear these files when the device runs low on space. Saving a course asks the browser not to, and it can refuse. Safari also clears sites that were not opened for about a week, unless the app is on the home screen. That includes progress, so a progress file is the safe copy.
- Saving on the device needs https or localhost. On plain http, such as some school servers, the app works with a connection only. The portable edition is an alternative there.
- Several apps can share one address, as they do on GitHub Pages. The cache is named after the app's folder, and other caches are left alone.
