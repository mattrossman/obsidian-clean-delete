# Clean Delete

Automatically removes broken links in notes when a file is deleted.

## Dev

Symlink your vault's plugin directory to this repo so Obsidian reads build output directly:

```sh
ln -s /path/to/obsidian-clean-delete \
  /path/to/vault/.obsidian/plugins/clean-delete
```

`main.js` builds to the repo root alongside `manifest.json` — both are needed by Obsidian in the same directory. Enable the plugin in Settings → Community Plugins, then:

```sh
pnpm install
pnpm dev    # watch mode — rebuilds on change; reload plugin in Obsidian to pick up changes
pnpm build  # production build
pnpm test   # run unit tests
```

Tip: install the [Hot Reload](https://github.com/pjeby/hot-reload) community plugin to reload automatically on rebuild.
