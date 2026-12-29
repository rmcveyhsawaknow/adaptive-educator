# Adaptive Educator

An adaptive learning experience for all ages that runs in your browser. It starts with common public education from grade school through high school, measures what you already know, and builds a learning plan around you. As you learn, it ranks your strengths and guides you toward a trade, a technical field or advanced study.

Schools used to offer shop class, welding and other trades. Most no longer do. This project brings that exposure back alongside the fundamentals.

**Status:** in development. The app, the learning engine and most planned courses are written. The first public release is still to come.

## How it works

- **Start with what you know.** A short adaptive assessment places you in each subject.
- **A plan that adapts.** You always get the fundamentals. Where you are strong, you are challenged further.
- **Learn in the right place.** Every course has lessons, a lab and an assessment inside a 3D environment that fits it: a classroom or your own study nook for book work, a workshop with real tools for trades, a science lab, a museum or the historic place itself.
- **Find your path.** Your strengths and interests point to pathways, each with a taster to try.
- **Private and portable.** No account and no server. Progress stays on your device. See the [privacy baseline](docs/privacy.md).

## Ask for a course

Missing a course, a trade or a whole field of study? [Request it](https://github.com/rmcveyhsawaknow/adaptive-educator/issues/new?template=course-request.yml). Three short answers are enough, and there is room for ideas, sources, standards and requirements.

## Follow the work

- [Wiki: intent and roadmap](https://github.com/rmcveyhsawaknow/adaptive-educator/wiki)
- [Master plan](docs/plan.md)
- [Milestones](https://github.com/rmcveyhsawaknow/adaptive-educator/milestones) and [issues](https://github.com/rmcveyhsawaknow/adaptive-educator/issues)
- [Contributing and branch model](CONTRIBUTING.md)
- [Agent teams](docs/agents.md)

## Run

Install [Node.js 24](https://nodejs.org/en/download), then:

```sh
npm ci
npm run dev
```

## Check and build

```sh
npm run check
npm test
npx playwright install chromium   # once
npm run e2e
npm run build
npm run preview
```

The build in `dist/` is a static site with relative URLs, so it can be served from any path. See [release and publishing](docs/release.md).

## License

Free for anyone to use, share and adapt. Code is under the [MIT License](LICENSE). Learning content is under [CC BY 4.0](LICENSE-CONTENT.md). See the [licensing policy](docs/licensing.md) and [third-party notices](THIRD-PARTY-NOTICES.md).
