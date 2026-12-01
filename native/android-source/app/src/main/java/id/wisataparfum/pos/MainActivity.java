package id.wisataparfum.pos;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.print.PrintManager;
import android.view.WindowInsets;
import android.webkit.WebResourceRequest;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;
import java.net.URI;
import java.util.Collections;

public class MainActivity extends Activity {
    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        String origin = URI.create(BuildConfig.POS_URL).resolve("/").toString().replaceFirst("/$", "");
        WebView web = new WebView(this);
        setContentView(web);
        if (android.os.Build.VERSION.SDK_INT >= 35) {
            web.setOnApplyWindowInsetsListener((view, insets) -> {
                android.graphics.Insets safe = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout());
                view.setPadding(safe.left, safe.top, safe.right, safe.bottom);
                return insets;
            });
        }
        web.getSettings().setJavaScriptEnabled(true);
        web.getSettings().setDomStorageEnabled(true);
        web.getSettings().setAllowFileAccess(false);
        web.getSettings().setAllowContentAccess(false);
        web.setWebViewClient(new WebViewClient() {
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri url = request.getUrl();
                if (origin.equals(url.getScheme() + "://" + url.getEncodedAuthority())) return false;
                if (request.isForMainFrame() && "https".equals(url.getScheme()) &&
                    ("wa.me".equals(url.getHost()) || "web.whatsapp.com".equals(url.getHost()))) {
                    Intent intent = new Intent(Intent.ACTION_VIEW, url);
                    try { startActivity(intent); } catch (android.content.ActivityNotFoundException ignored) {}
                }
                return true;
            }
        });
        if (WebViewFeature.isFeatureSupported(WebViewFeature.WEB_MESSAGE_LISTENER) &&
            WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addWebMessageListener(web, "KasirPrinter", Collections.singleton(origin),
                (view, message, source, mainFrame, reply) -> {
                    if (!mainFrame || !"print".equals(message.getData())) return;
                    PrintManager manager = getSystemService(PrintManager.class);
                    if (manager != null) manager.print("Wisata Parfum POS", view.createPrintDocumentAdapter("Wisata Parfum POS"), null);
                });
            WebViewCompat.addDocumentStartJavaScript(web,
                "if (self === top) window.print = () => KasirPrinter.postMessage('print')",
                Collections.singleton(origin));
        }
        web.loadUrl(BuildConfig.POS_URL);
    }

}
