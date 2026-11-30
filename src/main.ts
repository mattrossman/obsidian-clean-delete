import { Modal, Notice, Plugin, TFile } from "obsidian";
import { cleanLinks } from "./cleaner";
import {
  CleanDeleteSettings,
  DEFAULT_SETTINGS,
} from "./settings";
import { CleanDeleteSettingTab } from "./settingsTab";

export default class CleanDeletePlugin extends Plugin {
  private readonly pendingCleanup = new AbortController();
  settings!: CleanDeleteSettings;

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new CleanDeleteSettingTab(this.app, this));
    this.register(() => this.pendingCleanup.abort());

    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (file instanceof TFile && file.extension === "md") {
          void this.handleDelete(file);
        }
      }),
    );
  }

  private async handleDelete(deleted: TFile) {
    const { vault, metadataCache } = this.app;
    const { path: deletedPath, basename } = deleted;
    const linkedNotes: TFile[] = [];
    for (const [path, targets] of Object.entries(metadataCache.resolvedLinks)) {
      if (!(deletedPath in targets)) continue;
      const note = vault.getAbstractFileByPath(path);
      if (note instanceof TFile) linkedNotes.push(note);
    }
    if (linkedNotes.length === 0) return;

    // shortcut: rewrites past this window can still prompt, use an explicit batch signal if needed
    await new Promise((resolve) => window.setTimeout(resolve, 500));
    if (this.pendingCleanup.signal.aborted) return;

    const { behaviour, showConfirmation, affectedFilesThreshold, dryRun } =
      this.settings;

    const cleanBrokenLinks = (note: TFile, content: string) =>
      cleanLinks(
        content,
        basename,
        behaviour,
        (linkpath) => !metadataCache.getFirstLinkpathDest(linkpath, note.path),
      );

    const affectedNotes: TFile[] = [];
    for (const note of linkedNotes) {
      if (vault.getAbstractFileByPath(note.path) !== note) continue;
      try {
        const content = await vault.read(note);
        if (cleanBrokenLinks(note, content) !== content) affectedNotes.push(note);
      } catch (err) {
        console.warn(`[Clean Delete] Could not read ${note.path}:`, err);
      }
    }
    if (affectedNotes.length === 0 || this.pendingCleanup.signal.aborted) return;

    if (showConfirmation && affectedNotes.length >= affectedFilesThreshold) {
      const confirmed = await this.confirmClean(
        basename,
        affectedNotes.map((note) => note.path),
      );
      if (!confirmed) return;
    }

    let cleaned = 0;

    for (const note of affectedNotes) {
      if (this.pendingCleanup.signal.aborted) break;
      const { path } = note;
      if (vault.getAbstractFileByPath(path) !== note) continue;

      try {
        const content = await vault.read(note);
        const updated = cleanBrokenLinks(note, content);
        if (updated === content) continue;

        if (dryRun) {
          console.log(`[Clean Delete] Would modify: ${path}`);
        } else if (typeof vault.process === "function") {
          let changed = false;
          await vault.process(note, (current) => {
            if (this.pendingCleanup.signal.aborted) return current;
            const next = cleanBrokenLinks(note, current);
            changed = next !== current;
            return next;
          });
          if (!changed) continue;
        } else {
          await vault.modify(note, updated);
        }
        cleaned++;
      } catch (err) {
        console.warn(`[Clean Delete] Could not modify ${path}:`, err);
      }
    }

    if (cleaned > 0) {
      const suffix = dryRun ? " (dry run)" : "";
      new Notice(
        `Clean Delete: cleaned ${cleaned} file${cleaned === 1 ? "" : "s"}${suffix}`,
      );
    }
  }

  private confirmClean(basename: string, paths: string[]): Promise<boolean> {
    return new Promise((resolve) => {
      const modal = new ConfirmModal(this.app, basename, paths, resolve);
      modal.open();
    });
  }

  async loadSettings() {
    this.settings = Object.assign(
      {},
      DEFAULT_SETTINGS,
      await this.loadData(),
    ) as CleanDeleteSettings;
  }

  async saveSettings() {
    await this.saveData(this.settings);
  }
}

class ConfirmModal extends Modal {
  constructor(
    app: ConfirmModal["app"],
    private basename: string,
    private paths: string[],
    private resolve: (confirmed: boolean) => void,
  ) {
    super(app);
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.createEl("h2", { text: "Clean Delete" });
    contentEl.createEl("p", {
      text: `Deleted "${this.basename}" affected ${this.paths.length} file${this.paths.length === 1 ? "" : "s"}. Clean up broken links?`,
    });

    const list = contentEl.createEl("ul");
    for (const p of this.paths.slice(0, 10)) {
      list.createEl("li", { text: p });
    }
    if (this.paths.length > 10) {
      list.createEl("li", {
        text: `…and ${this.paths.length - 10} more`,
      });
    }

    const btnRow = contentEl.createDiv({ cls: "modal-button-container" });
    btnRow
      .createEl("button", { text: "Cancel" })
      .addEventListener("click", () => {
        this.resolve(false);
        this.close();
      });
    const ok = btnRow.createEl("button", {
      text: "Clean",
      cls: "mod-cta",
    });
    ok.addEventListener("click", () => {
      this.resolve(true);
      this.close();
    });
  }

  onClose() {
    this.resolve(false);
    this.contentEl.empty();
  }
}
