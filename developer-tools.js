// Developer Tools Module
// API keys, usage stats, SDKs (OASIS Quest SDK), and developer resources

function loadDeveloperTools() {
    const container = document.getElementById('developer-tools-content');
    if (!container) return;
    // Don't overwrite if content already present (e.g. inline HTML in portal.html)
    if (container.querySelector('.developer-sdks-grid')) return;

    container.innerHTML = `
        <div class="developer-section">
            <div class="developer-section-header">
                <div>
                    <h3 class="developer-section-title">SDKs</h3>
                    <p class="developer-section-subtitle">Connect your app or game to OASIS avatar and quests</p>
                </div>
            </div>
            <div class="developer-sdks-grid">
                <div class="developer-sdk-card">
                    <div class="developer-sdk-name">Quest SDK</div>
                    <div class="developer-sdk-version">@oasis/quest-sdk</div>
                    <p style="font-size: 0.875rem; color: var(--text-secondary); margin-bottom: 1rem; text-align: left;">
                        Connect your open-source game to the OASIS avatar and cross-game quest system. One identity, karma and quests that persist across games.
                    </p>
                    <div class="developer-code-block" style="margin-bottom: 1rem;">
                        <div class="developer-code-header">Install</div>
                        <pre style="margin: 0; padding: 1rem; font-size: 0.8rem; overflow-x: auto;"><code>npm install @oasis/quest-sdk</code></pre>
                    </div>
                    <div class="developer-code-block" style="margin-bottom: 1rem;">
                        <div class="developer-code-header">Quick example</div>
                        <pre style="margin: 0; padding: 1rem; font-size: 0.75rem; overflow-x: auto; white-space: pre-wrap;"><code>const config = OASISQuestSDK.getConfig();
if (config) {
  const result = await OASISQuestSDK.completeObjective(config, 'isocity', 'population_100');
  if (result.completed) console.log('Quest completed!');
}</code></pre>
                    </div>
                    <div class="developer-sdk-actions">
                        <a href="https://github.com/NextGenSoftware-OASIS/OASIS_CLEAN/tree/main/QuestSDK" target="_blank" rel="noopener" class="portal-btn portal-button-primary" style="display: inline-block; text-decoration: none;">GitHub</a>
                        <a href="#" onclick="switchTab('games'); return false;" class="portal-btn" style="display: inline-block; text-decoration: none; background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.2);">Games tab</a>
                    </div>
                </div>
            </div>
        </div>

        <div class="developer-section">
            <div class="developer-section-header">
                <div>
                    <h3 class="developer-section-title">API &amp; Resources</h3>
                    <p class="developer-section-subtitle">API keys, endpoints, and more developer tools coming soon</p>
                </div>
            </div>
            <div class="developer-empty-state">
                <p style="color: var(--text-secondary);">Manage API keys, view usage stats, and access full docs here. Check back for updates.</p>
            </div>
        </div>
    `;
}

if (typeof window !== 'undefined') {
    window.loadDeveloperTools = loadDeveloperTools;
}
