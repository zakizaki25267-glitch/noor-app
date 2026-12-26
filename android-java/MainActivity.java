package com.noor.app;

import android.app.UiModeManager;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.res.Configuration;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import androidx.core.content.ContextCompat;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    private boolean isTv() {
        UiModeManager m = (UiModeManager) getSystemService(UI_MODE_SERVICE);
        return m.getCurrentModeType() == Configuration.UI_MODE_TYPE_TELEVISION;
    }

    private void fullScreen() {
        if (!isTv()) return;
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.hide(WindowInsetsCompat.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }

    public class Bg {
        @JavascriptInterface
        public void start() {
            ContextCompat.startForegroundService(MainActivity.this, new Intent(MainActivity.this, AudioService.class));
        }

        @JavascriptInterface
        public void stop() {
            stopService(new Intent(MainActivity.this, AudioService.class));
        }
    }

    public class Adhan {
        @JavascriptInterface
        public void schedule(String times) {
            AdhanService.schedule(getApplicationContext(), times);
        }

        @JavascriptInterface
        public void test() {
            AdhanService.test(getApplicationContext());
        }

        @JavascriptInterface
        public void stop() {
            stopService(new Intent(MainActivity.this, AdhanService.class));
        }
    }

    @Override
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        getBridge().getWebView().addJavascriptInterface(new Bg(), "NoorBg");
        getBridge().getWebView().addJavascriptInterface(new Adhan(), "NoorAdhan");
        if (isTv()) setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_LANDSCAPE);
        fullScreen();
    }

    @Override
    public void onWindowFocusChanged(boolean focus) {
        super.onWindowFocusChanged(focus);
        if (focus) fullScreen();
    }
}
