import { Modal, Notice, Plugin, TFile } from "obsidian";
import { cleanLinks } from "./cleaner";
import {
  CleanDeleteSettings,
  DEFAULT_SETTINGS,
} from "./settings";
import { CleanDeleteSettingTab } from "./settingsTab";

export default class CleanDeletePlugin extends Plugin {
  settings!: CleanDeleteSettings;

  async onload() {
    await this.loadSettings();
    this.addSettingTab(new CleanDeleteSettingTab(this.app, this));

    this.registerEvent(
      this.app.vault.on("delete", (file) => {
        if (file instanceof TFile && file.extension === "md") {
          void this.handleDelete(file);
        }
      }),
    );
  }

  private async handleDelete(deleted: TFile) {
    const affectedPaths = Object.entries(this.app.metadataCache.resolvedLinks)
      .filter(([, targets]) => deleted.path in targets)
      .map(([src]) => src);
    if (affectedPaths.length === 0) return;

    const { behaviour, showConfirmation, affectedFilesThreshold, dryRun } =
      this.settings;

    if (showConfirmation && affectedPaths.length >= affectedFilesThreshold) {
      const confirmed = await this.confirmClean(
        deleted.basename,
        affectedPaths,
      );
      if (!confirmed) return;
    }

    let cleaned = 0;

    for (const path of affectedPaths) {
      const note = this.app.vault.getFileByPath(path);
      if (!(note instanceof TFile)) continue;

      try {
        const content = await this.app.vault.read(note);
        const updated = cleanLinks(content, deleted.basename, behaviour);
        if (updated === content) continue;

        if (dryRun) {
          console.log(`[Clean Delete] Would modify: ${path}`);
        } else {
          await this.app.vault.modify(note, updated);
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
