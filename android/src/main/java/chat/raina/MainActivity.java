package chat.raina;

import android.os.Bundle;
import android.view.GestureDetector;
import android.view.MotionEvent;
import android.view.WindowInsets;
import android.webkit.*;
import androidx.activity.ComponentActivity;
import androidx.activity.OnBackPressedCallback;
import androidx.webkit.WebViewAssetLoader;

public final class MainActivity extends ComponentActivity {
    private WebView web;
    private ValueCallback<android.net.Uri[]> pendingFiles;
    private final androidx.activity.result.ActivityResultLauncher<android.content.Intent> picker =
        registerForActivityResult(new androidx.activity.result.contract.ActivityResultContracts.StartActivityForResult(), result -> {
            if (pendingFiles == null) return;
            android.net.Uri[] files = WebChromeClient.FileChooserParams.parseResult(result.getResultCode(), result.getData());
            if (files != null) {
                for (android.net.Uri file : files) {
                    if (!"content".equals(file.getScheme()) || getPackageName().equals(file.getAuthority())) {
                        files = null;
                        break;
                    }
                }
            }
            pendingFiles.onReceiveValue(files);
            pendingFiles = null;
        });
    private float density, start, dx, dy, velocity;
    private boolean tracking, blocked;
    private static final String HOME = "https://appassets.androidplatform.net/index.html";

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        density = getResources().getDisplayMetrics().density;
        web = new WebView(this);
        setContentView(web);
        web.setOnApplyWindowInsetsListener((view, insets) -> {
            if (android.os.Build.VERSION.SDK_INT >= 35) {
                android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars()
                        | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
                view.setPadding(bars.left,bars.top,bars.right,bars.bottom);
            }
            return insets;
        });
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setUserAgentString(settings.getUserAgentString()+" RainaNative/1");
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/",new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebChromeClient(new WebChromeClient(){
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<android.net.Uri[]> callback, FileChooserParams params){
                if (pendingFiles != null) pendingFiles.onReceiveValue(null);
                pendingFiles = callback;
                try {
                    picker.launch(params.createIntent());
                } catch (android.content.ActivityNotFoundException e) {
                    pendingFiles = null;
                    callback.onReceiveValue(null);
                }
                return true;
            }
        });
        web.setWebViewClient(new WebViewClient(){
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request){
                return loader.shouldInterceptRequest(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request){
                return !request.getUrl().toString().split("#",2)[0].equals(HOME);
            }
        });
        GestureDetector detector = new GestureDetector(this,new GestureDetector.SimpleOnGestureListener(){
            @Override public boolean onSingleTapUp(MotionEvent e){
                WebView.HitTestResult hit = web.getHitTestResult();
                if (hit != null && hit.getType() == WebView.HitTestResult.SRC_ANCHOR_TYPE)
                    web.performHapticFeedback(android.view.HapticFeedbackConstants.VIRTUAL_KEY);
                return false;
            }
            @Override public boolean onDown(MotionEvent e){
                start=e.getX()/density;
                velocity=dx=dy=0;
                tracking=blocked=false;
                return true;
            }
            @Override public boolean onScroll(MotionEvent first, MotionEvent now, float sx, float sy){
                if(first==null || blocked) return false;
                dx=(now.getX()-first.getX())/density;
                dy=(now.getY()-first.getY())/density;
                if(!tracking && Math.abs(dy)>=Math.abs(dx)){
                    blocked=true;
                    return false;
                }
                tracking=true;
                send(false,false);
                return true;
            }
            @Override public boolean onFling(MotionEvent first,MotionEvent now,float vx,float vy){
                velocity=vx/density;
                if (tracking && !blocked && Math.abs(vx)>Math.abs(vy))
                    web.performHapticFeedback(android.view.HapticFeedbackConstants.CLOCK_TICK);
                return tracking;
            }
        });
        detector.setIsLongpressEnabled(false);
        web.setOnTouchListener((view,event)->{
            if(event.getPointerCount()>1) blocked=true;
            detector.onTouchEvent(event);
            int action=event.getActionMasked();
            if(tracking && (blocked || action==MotionEvent.ACTION_UP || action==MotionEvent.ACTION_CANCEL)){
                send(true,blocked || action==MotionEvent.ACTION_CANCEL);
                tracking=false;
            }
            return false;
        });
        getOnBackPressedDispatcher().addCallback(this,new OnBackPressedCallback(true){
            @Override public void handleOnBackPressed(){
                web.evaluateJavascript("(()=>{if(document.querySelector('dialog[aria-label=Settings]')){window.dispatchEvent(new Event('raina-back'));return true}const b=document.querySelector('[aria-label=\"Close sidebar\"],dialog [aria-label=Close]');if(b){b.click();return true}return false})()", handled->{
                    if(!"true".equals(handled)){
                        if(web.canGoBack()) web.goBack(); else finish();
                    }
                });
            }
        });
        web.loadUrl(HOME);
    }

    private void send(boolean end,boolean cancel){
        web.evaluateJavascript("window.dispatchEvent(new CustomEvent('raina-pan',{detail:{x:"+start+
            ",dx:"+dx+",dy:"+dy+",v:"+velocity+",end:"+end+",cancel:"+cancel+"}}))",null);
    }
    @Override protected void onDestroy(){
        web.destroy();
        super.onDestroy();
    }
}
