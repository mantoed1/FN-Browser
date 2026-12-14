using System;
using System.Drawing;
using System.IO;
using System.Windows.Forms;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

namespace FNBrowser.Host;

public sealed class MainForm : Form
{
    private readonly WebView2 _webView;

    public MainForm()
    {
        Text = "FN Browser";
        Width = 1280;
        Height = 800;
        MinimumSize = new Size(900, 600);
        StartPosition = FormStartPosition.CenterScreen;
        BackColor = Color.FromArgb(241, 245, 249);

        _webView = new WebView2
        {
            Dock = DockStyle.Fill
        };
        Controls.Add(_webView);

        Load += async (_, _) => await InitializeWebViewAsync();
    }

    private async System.Threading.Tasks.Task InitializeWebViewAsync()
    {
        var userDataFolder = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),
            "FNBrowser",
            "UserData"
        );

        // Argumen optimasi Celeron & RAM 4GB sesuai PRD
        var options = new CoreWebView2EnvironmentOptions(
            "--process-per-site --renderer-process-limit=2 --enable-gpu-rasterization --disable-features=AV1Decoder"
        );

        var env = await CoreWebView2Environment.CreateAsync(null, userDataFolder, options);
        await _webView.EnsureCoreWebView2Async(env);

        _webView.CoreWebView2.Settings.AreDefaultContextMenusEnabled = true;
        _webView.CoreWebView2.Settings.AreDevToolsEnabled = false;
        _webView.CoreWebView2.Settings.IsStatusBarEnabled = false;

        // Preload MediaCapabilities override untuk memaksa H.264/VP9 hardware decoding
        await _webView.CoreWebView2.AddScriptToExecuteOnDocumentCreatedAsync(
            """
            (() => {
              if (navigator.mediaCapabilities && navigator.mediaCapabilities.decodingInfo) {
                const orig = navigator.mediaCapabilities.decodingInfo.bind(navigator.mediaCapabilities);
                navigator.mediaCapabilities.decodingInfo = async (cfg) => {
                  const contentType = cfg?.video?.contentType || '';
                  if (contentType.includes('av01') || contentType.includes('av1')) {
                    return { supported: false, smooth: false, powerEfficient: false };
                  }
                  return orig(cfg);
                };
              }
            })();
            """
        );

        var wwwrootPath = Path.Combine(AppContext.BaseDirectory, "wwwroot");
        if (Directory.Exists(wwwrootPath))
        {
            _webView.CoreWebView2.SetVirtualHostNameToFolderMapping(
                "app.fnbrowser.local",
                wwwrootPath,
                CoreWebView2HostResourceAccessKind.Allow
            );
            _webView.Source = new Uri("https://app.fnbrowser.local/index.html");
        }
        else
        {
            _webView.NavigateToString(
                "<html><body style='font-family:sans-serif;padding:32px'><h2>FN Browser</h2><p>Folder aset <code>wwwroot</code> tidak ditemukan.</p></body></html>"
            );
        }
    }
}
