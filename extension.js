const vscode = require('vscode');

function activate(context) {
    const provider = new GraphicViewProvider(context.extensionUri);

    context.subscriptions.push(
        vscode.window.registerWebviewViewProvider('graphic-art-view', provider)
    );
}

class GraphicViewProvider {
    constructor(extensionUri) {
        this._extensionUri = extensionUri;
    }

    resolveWebviewView(webviewView) {
        webviewView.webview.options = {
            enableScripts: true
        };

        webviewView.webview.html = this._getHtmlForWebview();
    }
    _getHtmlForWebview() {
    return `
        <!DOCTYPE html>
        <html lang="en">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <style>
                html, body {
                    margin: 0;
                    padding: 0;
                    width: 100%;
                    height: 100vh;
                    overflow: hidden;
                    background-color: var(--vscode-sideBar-background, #1e1e1e);
                    font-family: var(--vscode-font-family, sans-serif);
                }

                /* VIEWPORT FRAME: The rigid sidebar window boundaries */
                .wallpaper-viewport {
                    width: 100%;
                    height: 100%;
                    overflow: hidden;
                    position: relative;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                }

                /* THE FULL IMAGE CANVAS: Extends past boundaries when zoomed or rotated */
                #wallpaper-canvas {
                    position: absolute;
                    /* Base sizing: starts large enough to prevent edge gaps on 90deg rotations */
                    width: 200vmax;
                    height: 200vmax;
                    background-position: center center;
                    background-repeat: no-repeat;
                    background-size: contain; /* Keeps the uncropped aspect ratio of the raw asset intact */
                    
                    /* Smooth panning and manipulation physics */
                    transition: background-image 0.3s ease-in-out, transform 0.2s cubic-bezier(0.25, 1, 0.5, 1);
                    transform-origin: center center;
                    pointer-events: none; /* Prevents dragging issues */
                }

                /* Floating Settings Trigger Button */
                .settings-toggle {
                    position: fixed;
                    bottom: 12px;
                    right: 12px;
                    width: 28px;
                    height: 28px;
                    background: rgba(0, 0, 0, 0.6);
                    backdrop-filter: blur(4px);
                    border: 1px solid rgba(255, 255, 255, 0.2);
                    border-radius: 50%;
                    cursor: pointer;
                    display: flex;
                    align-items: center;
                    justify-content: center;
                    z-index: 1000;
                    color: #ffffff;
                    box-shadow: 0 2px 8px rgba(0,0,0,0.4);
                    transition: transform 0.2s ease;
                }

                .settings-toggle:hover {
                    transform: scale(1.1);
                }

                /* Dropdown Configuration Overlay Panel */
                .control-overlay {
                    position: fixed;
                    top: 0;
                    left: 0;
                    width: 100%;
                    background: rgba(30, 30, 30, 0.94);
                    backdrop-filter: blur(10px);
                    border-bottom: 1px solid var(--vscode-widget-border, #3c3c3c);
                    padding: 12px;
                    box-sizing: border-box;
                    z-index: 999;
                    display: flex;
                    flex-direction: column;
                    gap: 10px;
                    transform: translateY(-100%);
                    transition: transform 0.25s cubic-bezier(0.1, 0.9, 0.2, 1);
                }

                .control-overlay.visible {
                    transform: translateY(0);
                }

                .control-row {
                    display: flex;
                    flex-direction: column;
                    gap: 4px;
                }

                label {
                    font-size: 10px;
                    text-transform: uppercase;
                    letter-spacing: 0.8px;
                    font-weight: bold;
                    color: #aaaaaa;
                }

                .input-group {
                    display: flex;
                    gap: 6px;
                }

                input[type="text"] {
                    flex: 1;
                    background: var(--vscode-input-background, #252526);
                    color: var(--vscode-input-foreground, #cccccc);
                    border: 1px solid var(--vscode-input-border, #3c3c3c);
                    padding: 6px 10px;
                    border-radius: 2px;
                    font-size: 12px;
                    outline: none;
                }

                .btn {
                    background: var(--vscode-button-background, #0e639c);
                    color: var(--vscode-button-foreground, #ffffff);
                    border: none;
                    padding: 6px 12px;
                    border-radius: 2px;
                    cursor: pointer;
                    font-size: 12px;
                }

                .btn-secondary {
                    background: var(--vscode-button-secondaryBackground, #3a3d41);
                    color: var(--vscode-button-secondaryForeground, #ffffff);
                }

                .manipulation-cluster {
                    display: flex;
                    gap: 6px;
                    flex-wrap: wrap;
                }

                .manipulation-cluster .btn {
                    flex: 1;
                    min-width: 45px;
                    font-size: 11px;
                    padding: 5px 4px;
                }

                .placeholder-text {
                    position: absolute;
                    z-index: 10;
                    color: var(--vscode-descriptionForeground, #888888);
                    text-align: center;
                    padding: 20px;
                    font-size: 13px;
                    pointer-events: none;
                }
            </style>
        </head>
        <body>

            <div class="settings-toggle" id="toggle-ui" title="Wallpaper Settings">
                <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor">
                    <path d="M9.1 1.72L8.93 3a5.59 5.59 0 0 0-1.86 0L6.9 1.72A1.14 1.14 0 0 0 5.78.8h-.7a1.14 1.14 0 0 0-1.12.92L3.8 3a5.55 5.55 0 0 0-.93.54L1.72 2.62a1.14 1.14 0 0 0-1.6 0l-.5.5a1.14 1.14 0 0 0 0 1.6l.92 1.15a5.55 5.55 0 0 0-.54.93L.8 7.1a1.14 1.14 0 0 0-.92 1.12v.7a1.14 1.14 0 0 0 .92 1.12l1.28.17a5.59 5.59 0 0 0 .54.93L1.7 12.23a1.14 1.14 0 0 0 0 1.6l.5.5a1.14 1.14 0 0 0 1.6 0l1.15-.92a5.55 5.55 0 0 0 .93.54l.17 1.28a1.14 1.14 0 0 0 1.12.92h.7a1.14 1.14 0 0 0 1.12-.92l.17-1.28a5.59 5.59 0 0 0 1.86 0l.17 1.28a1.14 1.14 0 0 0 1.12.92h.7a1.14 1.14 0 0 0 1.12-.92l.17-1.28a5.55 5.55 0 0 0 .93-.54l1.15.92a1.14 1.14 0 0 0 1.6 0l.5-.5a1.14 1.14 0 0 0 0-1.6l-.92-1.15a5.55 5.55 0 0 0 .54-.93l1.28-.17a1.14 1.14 0 0 0 .92-1.12v-.7a1.14 1.14 0 0 0-.92-1.12l-1.28-.17a5.59 5.59 0 0 0-.54-.93l.92-1.15a1.14 1.14 0 0 0 0-1.6l-.5-.5a1.14 1.14 0 0 0-1.6 0l-1.15.92a5.55 5.55 0 0 0-.93-.54l-.17-1.28A1.14 1.14 0 0 0 10.22.8h-.7a1.14 1.14 0 0 0-1.12.92zM8 10a2 2 0 1 1 0-4 2 2 0 0 1 0 4z"/>
                </svg>
            </div>

            <div class="control-overlay" id="overlay-panel">
                <div class="control-row">
                    <label for="url-input">Wallpaper Image URL</label>
                    <div class="input-group">
                        <input type="text" id="url-input" placeholder="Paste image link here..." />
                        <button id="save-btn" class="btn">Apply</button>
                    </div>
                </div>

                <div class="control-row" id="transform-controls" style="display: none;">
                    <label>Position Full Image Behind Frame</label>
                    <div class="manipulation-cluster">
                        <button id="zoom-in" class="btn btn-secondary">Zoom +</button>
                        <button id="zoom-out" class="btn btn-secondary">Zoom -</button>
                        <button id="rotate-cw" class="btn btn-secondary">Rotate ↻</button>
                        <button id="reset-transforms" class="btn btn-secondary" style="background: #a12626;">Reset</button>
                    </div>
                </div>
            </div>

            <div class="wallpaper-viewport">
                <div class="placeholder-text" id="placeholder">
                    No Wallpaper Active.<br><small>Click the gear icon in the bottom right corner to add one.</small>
                </div>
                
                <div id="wallpaper-canvas"></div>
            </div>

            <script>
                const vscode = acquireVsCodeApi();
                
                const toggleBtn = document.getElementById('toggle-ui');
                const overlayPanel = document.getElementById('overlay-panel');
                const urlInput = document.getElementById('url-input');
                const saveBtn = document.getElementById('save-btn');
                const transformControls = document.getElementById('transform-controls');
                
                const canvas = document.getElementById('wallpaper-canvas');
                const placeholder = document.getElementById('placeholder');

                // Initial baseline configurations
                let currentScale = 1.0;
                let currentRotation = 0;

                toggleBtn.addEventListener('click', () => {
                    overlayPanel.classList.toggle('visible');
                    if (overlayPanel.classList.contains('visible')) {
                        urlInput.focus();
                    }
                });

                const previousState = vscode.getState();
                if (previousState && previousState.imageUrl) {
                    urlInput.value = previousState.imageUrl;
                    currentScale = previousState.scale || 1.0;
                    currentRotation = previousState.rotation || 0;
                    updateWallpaper(previousState.imageUrl);
                }

                saveBtn.addEventListener('click', () => {
                    const url = urlInput.value.trim();
                    if (url) {
                        saveAndApplyState(url);
                        updateWallpaper(url);
                        overlayPanel.classList.remove('visible');
                    }
                });

                // Transformation adjustments
                document.getElementById('zoom-in').addEventListener('click', () => {
                    currentScale += 0.2;
                    applyTransforms();
                });

                document.getElementById('zoom-out').addEventListener('click', () => {
                    currentScale = Math.max(currentScale - 0.2, 0.2);
                    applyTransforms();
                });

                document.getElementById('rotate-cw').addEventListener('click', () => {
                    currentRotation = (currentRotation + 90) % 360;
                    applyTransforms();
                });

                document.getElementById('reset-transforms').addEventListener('click', () => {
                    currentScale = 1.0;
                    currentRotation = 0;
                    applyTransforms();
                });

                function applyTransforms() {
                    canvas.style.transform = \`scale(\${currentScale}) rotate(\${currentRotation}deg)\`;
                    saveAndApplyState(urlInput.value.trim());
                }

                function saveAndApplyState(url) {
                    vscode.setState({ 
                        imageUrl: url,
                        scale: currentScale,
                        rotation: currentRotation
                    });
                }

                function updateWallpaper(url) {
                    placeholder.style.display = 'none';
                    transformControls.style.display = 'flex';
                    canvas.style.backgroundImage = 'url("' + url + '")';
                    canvas.style.transform = \`scale(\${currentScale}) rotate(\${currentRotation}deg)\`;
                }
            </script>
        </body>
        </html>
    `;
}

}

function deactivate() { }

module.exports = {
    activate,
    deactivate
};