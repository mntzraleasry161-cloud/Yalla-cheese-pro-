package com.muntatherahmed.yallachess;

import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;

import androidx.webkit.WebViewAssetLoader;
import androidx.webkit.WebViewCompat;
import androidx.webkit.WebViewFeature;

import java.util.Collections;

public class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String ORIGIN = "https://" + HOST;
    private static final String GAME = ORIGIN + "/assets/www/index.html";
    private static final String SUPABASE_HOST = "webojrhlplnouigjbfsf.supabase.co";
    private static final String REDIRECT = "yallachess://auth";
    private static final int FILE_REQUEST = 1;

    // Runs before the game's own code; the game files stay unchanged.
    private static final String SHIM =
        "(function(){var f=window.fetch;window.fetch=function(i,o){"
        + "if(typeof i==='string'&&i.indexOf('/auth/v1/user/identities/authorize')>-1){"
        + "var u=new URL(i);u.searchParams.set('redirect_to','" + REDIRECT + "');i=u.toString();}"
        + "return f.call(this,i,o);};"
        + "if(!navigator.share&&window.AndroidShare){navigator.share=function(d){"
        + "AndroidShare.share([d.title,d.text,d.url].filter(Boolean).join('\\n'));"
        + "return Promise.resolve();};}})();";

    private WebView web;
    private ValueCallback<Uri[]> fileCallback;

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout root = new FrameLayout(this);
        root.setBackgroundColor(Color.parseColor("#0a1a2e"));
        web = new WebView(this);
        root.addView(web);
        setContentView(root);

        // Keep the game clear of system bars and the keyboard on Android 15+.
        if (Build.VERSION.SDK_INT >= 35) {
            root.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets b = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                v.setPadding(b.left, b.top, b.right, b.bottom);
                return WindowInsets.CONSUMED;
            });
        }

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setTextZoom(100);

        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        web.addJavascriptInterface(new Share(), "AndroidShare");
        if (WebViewFeature.isFeatureSupported(WebViewFeature.DOCUMENT_START_SCRIPT)) {
            WebViewCompat.addDocumentStartJavaScript(web, SHIM, Collections.singleton(ORIGIN));
        }

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri url = r.getUrl();
                if (!r.isForMainFrame() || HOST.equals(url.getHost())) return false;
                String path = url.getPath() == null ? "" : url.getPath();
                if (SUPABASE_HOST.equals(url.getHost()) && path.endsWith("/auth/v1/authorize")) {
                    startAuth(withRedirect(url));
                } else if ("accounts.google.com".equals(url.getHost())) {
                    startAuth(url);
                } else {
                    openExternal(url);
                }
                return true;
            }

            @Override
            public boolean onRenderProcessGone(WebView v, RenderProcessGoneDetail d) {
                recreate();
                return true;
            }
        });

        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = cb;
                try {
                    startActivityForResult(p.createIntent(), FILE_REQUEST);
                } catch (ActivityNotFoundException e) {
                    fileCallback = null;
                    return false;
                }
                return true;
            }
        });

        if (!handleAuth(getIntent())) web.loadUrl(GAME);
    }

    private static Uri withRedirect(Uri url) {
        Uri.Builder b = url.buildUpon().clearQuery();
        for (String name : url.getQueryParameterNames()) {
            if (!name.equals("redirect_to")) b.appendQueryParameter(name, url.getQueryParameter(name));
        }
        return b.appendQueryParameter("redirect_to", REDIRECT).build();
    }

    // Google blocks sign-in inside WebView, so it happens in the browser.
    private void startAuth(Uri url) {
        getPreferences(MODE_PRIVATE).edit().putBoolean("auth_pending", true).apply();
        openExternal(url);
    }

    private boolean handleAuth(Intent intent) {
        Uri data = intent == null ? null : intent.getData();
        if (data == null || !"yallachess".equals(data.getScheme())) return false;
        // Ignore links that do not answer a sign-in started here.
        if (!getPreferences(MODE_PRIVATE).getBoolean("auth_pending", false)) return false;
        getPreferences(MODE_PRIVATE).edit().remove("auth_pending").apply();
        String url = GAME + "?r=" + System.currentTimeMillis();
        if (data.getEncodedQuery() != null) url += "&" + data.getEncodedQuery();
        if (data.getEncodedFragment() != null) url += "#" + data.getEncodedFragment();
        web.loadUrl(url);
        return true;
    }

    private void openExternal(Uri url) {
        try {
            startActivity(new Intent(Intent.ACTION_VIEW, url));
        } catch (ActivityNotFoundException ignored) {
        }
    }

    private class Share {
        @JavascriptInterface
        public void share(String text) {
            Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
            runOnUiThread(() -> startActivity(Intent.createChooser(i, null)));
        }
    }

    @Override
    protected void onNewIntent(Intent intent) {
        super.onNewIntent(intent);
        setIntent(intent);
        handleAuth(intent);
    }

    @Override
    protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request != FILE_REQUEST || fileCallback == null) return;
        fileCallback.onReceiveValue(WebChromeClient.FileChooserParams.parseResult(result, data));
        fileCallback = null;
    }

    @Override
    protected void onPause() {
        web.onPause();
        web.pauseTimers();
        super.onPause();
    }

    @Override
    protected void onResume() {
        super.onResume();
        web.resumeTimers();
        web.onResume();
    }

    @Override
    protected void onDestroy() {
        web.destroy();
        super.onDestroy();
    }
}
