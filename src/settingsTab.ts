import { PluginSettingTab, Setting } from "obsidian";
import type CleanDeletePlugin from "./main";
import { CleanBehaviour, DEFAULT_SETTINGS } from "./settings";

export class CleanDeleteSettingTab extends PluginSettingTab {
  declare plugin: CleanDeletePlugin;

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    new Setting(containerEl)
      .setName("Behaviour")
      .setDesc("What to do with links when a referenced file is deleted.")
      .addDropdown((dd) => {
        const options: Record<CleanBehaviour, string> = {
          "keep-text": "Remove link, keep text",
          "remove-entirely": "Remove entirely",
          "remove-line": "Remove whole line",
        };
        Object.entries(options).forEach(([value, label]) =>
          dd.addOption(value, label),
        );
        dd.setValue(this.plugin.settings.behaviour);
        dd.onChange(async (value) => {
          this.plugin.settings.behaviour = value as CleanBehaviour;
          await this.plugin.saveSettings();
        });
      });

    new Setting(containerEl)
      .setName("Show confirmation")
      .setDesc(
        "Prompt before cleaning when more than a set number of files are affected.",
      )
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.showConfirmation);
        toggle.onChange(async (value) => {
          this.plugin.settings.showConfirmation = value;
          thresholdSetting.settingEl.toggle(value);
          await this.plugin.saveSettings();
        });
      });

    const thresholdSetting = new Setting(containerEl)
      .setName("Affected files threshold")
      .setDesc("Prompt when this many or more files would be modified.")
      .addText((text) => {
        text.inputEl.type = "number";
        text.inputEl.min = "1";
        text.setValue(String(this.plugin.settings.affectedFilesThreshold));
        text.onChange(async (value) => {
          const n = parseInt(value, 10);
          if (!isNaN(n) && n >= 1) {
            this.plugin.settings.affectedFilesThreshold = n;
            await this.plugin.saveSettings();
          }
        });
      });

    // Keep threshold visible only when confirmation is enabled
    thresholdSetting.settingEl.toggle(this.plugin.settings.showConfirmation);

    new Setting(containerEl)
      .setName("Dry run mode")
      .setDesc("Log what would change without actually modifying any files.")
      .addToggle((toggle) => {
        toggle.setValue(this.plugin.settings.dryRun);
        toggle.onChange(async (value) => {
          this.plugin.settings.dryRun = value;
          await this.plugin.saveSettings();
        });
      });

    // Reset to defaults
    new Setting(containerEl).addButton((btn) => {
      btn
        .setButtonText("Reset to defaults")
        .setWarning()
        .onClick(async () => {
          Object.assign(this.plugin.settings, DEFAULT_SETTINGS);
          await this.plugin.saveSettings();
          this.display();
        });
    });
  }
}
