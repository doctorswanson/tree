# tree

A career tracker for cybersecurity and computer science, drawn as a skill graph. Log certs, projects and practice you've actually done, and the graph fills in.

## What it does

- **Arbor:** a radial graph of 13 skill areas, 62 branches and 182 nodes. Log a node to raise its rank.
- **Codex:** a reference library tied to the same nodes.
- **Profile:** level, earned credentials and a title worked out from what you've logged.

Everything is calculated from your log. Every node can be logged at any time; dimmed nodes are a hint about where to go next, not a lock.

## Run it

Needs Node.js (the deploy workflow uses version 20).

```
npm ci
npm run dev
```

| Command | Does |
|---|---|
| `npm test` | Runs the tests |
| `npm run build` | Type-checks and builds to `dist/` |
| `npm run preview` | Serves the build |

Each push to `main` runs the GitHub Pages workflow. Forks need to change `base` in `vite.config.ts` and the passcode hash in `src/components/layout/PasscodeGate.tsx`.

## Your data

Your log stays in your browser's local storage. There is no account or server. Export it as JSON to back it up or move it. Fonts load from Google Fonts.

The passcode screen only deters casual visitors. It is not a security control.

## Built with

React, TypeScript, Vite, Tailwind CSS, React Flow (`@xyflow/react`) and Lucide icons. Design and rules are in [`tree-vision-spec.md`](tree-vision-spec.md).

## License

[MIT](LICENSE). Dependencies keep their own licenses.

Certification names are trademarks of their owners. This project isn't affiliated with or endorsed by them.
